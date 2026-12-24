"""Native skillbook shows actual projectile range and piercing in both languages."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
w,h=map(int,sys.argv[1:3]);locale=sys.argv[3];ru=locale=='ru-RU'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-gpu','--no-zygote','--single-process'])
 pg=b.new_context(viewport={'width':w,'height':h},locale=locale,is_mobile=w<500,has_touch=w<900).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.add_init_script("localStorage.setItem('lb_tut','1');localStorage.setItem('lb_settings',JSON.stringify({story:false,view:'2d'}))")
 pg.goto(Path(os.environ.get('BASTION_HTML','docs/index.html')).resolve().as_uri());pg.locator('#realmBtn').click();pg.locator('#realmSkillBook summary').click()
 for hero,key,pierce in [('sokol','Q',True),('archer','Q',True),('necromancer','E',True),('mage','Q',False),('alchemist','Q',False)]:
  pg.locator('#realmHero').select_option(hero)
  for rank in ['1','max']:
   pg.locator('[data-book-level="'+rank+'"]').click();card=pg.locator('[data-book-skill='+key+']');txt=card.inner_text()
   assert ('дальность ' if ru else 'range ') in txt,(hero,rank,txt)
   assert (('пронзает врагов' if ru else 'pierces enemies') in txt)==pierce,(hero,rank,txt)
   assert card.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),(hero,rank)
 assert not errs,errs
 print(w,locale,'PASS 5 actual projectile descriptions at first and max ranks, no horizontal overflow',flush=True);b.close()
