import {expect,it} from 'vitest';
import {FifthBattle,FIFTH_TOTAL,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';

function prepare(){
  const p:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:FIFTH_TOTAL-1,smith:false,healer:false};
  const b=new FifthBattle(p),g=b.g,w=g.w,h=g.heroId;
  for(let i=0;i<1000&&!g.storyCaptainEcho?.mark;i++){
    const p=b.ward??b.site;if(p){w.x[h]=p.x;w.y[h]=p.y;}
    const captain=b.boss&&g.enemyTypes[w.type[b.boss.id]]==='void_herald';
    for(const e of b.waveGuards)if(b.alive(e))g.damage(e.id,1e6,h);
    for(const e of b.wardGuards)if(b.alive(e))g.damage(e.id,1e6,h);
    if(!captain)expect(g.storyCaptainEcho).toBeUndefined();
    b.update();g.events.length=0;
  }
  const echo=g.storyCaptainEcho!,mark=echo?.mark!;
  expect(mark).toBeDefined();
  expect(g.telegraphs().some(t=>t.x===mark.x&&t.y===mark.y&&t.r===mark.r)).toBe(true);
  return {b,g,w,h,echo,mark};
}
it('the Captain’s echo stays at its cast position and leaving it opens a counterattack',()=>{
  const {b,g,w,h,echo,mark}=prepare();
  const hp=w.hp[h];
  w.x[h]=mark.x+mark.r+w.r[h]+1;
  g.tick=mark.until;b.update();
  expect(echo.mark).toBeUndefined();
  expect(w.hp[h]).toBe(hp);
  expect(g.storyCaptainOpening(echo.id)).toBeGreaterThanOrEqual(4);
  const boosted=g.damage(echo.id,10,h);
  g.tick=echo.openingUntil;
  expect(g.damage(echo.id,10,h)*1.25).toBeCloseTo(boosted);
});
it('remaining in the old position takes the attack and gives no opening',()=>{
  const {b,g,w,h,echo,mark}=prepare();
  const hp=w.hp[h];g.invulnT=0;
  g.tick=mark.until;b.update();
  expect(echo.mark).toBeUndefined();
  expect(w.hp[h]).toBeLessThan(hp);
  expect(g.storyCaptainOpening(echo.id)).toBe(0);
  const after=w.hp[h];b.update();
  expect(w.hp[h]).toBe(after);
});
