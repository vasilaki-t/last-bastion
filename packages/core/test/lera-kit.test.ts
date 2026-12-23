import {expect,it,afterEach} from 'vitest';
import {expeditionHeroesV8,expeditionHeroesLera,content} from '@lb/content';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
const old:ExpeditionRun={id:'lerakit123',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
const next={...old,leraKit:1 as const};
afterEach(()=>clearSave(true));
it('new kit changes only Lera, real summon and fire damage, no other hero or coop/old replay changes',()=>{
 expect(readExpedition(next,1)?.leraKit).toBe(1);expect(readExpedition({...next,bossHunt:1},1)?.leraKit).toBeUndefined();expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.leraKit).toBeUndefined();
 const a=new Game(47,'lera',undefined,{difficulty:'normal',expedition:old}),b=new Game(47,'lera',undefined,{difficulty:'normal',expedition:next});
 expect(a.hero.def).toEqual(expeditionHeroesV8.lera);expect(b.hero.def).toEqual(expeditionHeroesLera.lera);
 expect(b.ability('Q')!.damage![0]).toBeGreaterThan(a.ability('Q')!.damage![0]);
 expect(b.ability('W')!.effects!.find(e=>e.type==='summon')!.duration).toBeGreaterThan(a.ability('W')!.effects!.find(e=>e.type==='summon')!.duration as number);
 for(const id of Object.keys(content.heroes).filter(id=>id!=='lera'))expect(expeditionHeroesLera[id]).toBe(expeditionHeroesV8[id]);
 const mage=new Game(47,'mage',undefined,{expedition:next});expect(mage.expedition?.leraKit).toBeUndefined();expect(mage.hero.def).toEqual(expeditionHeroesV8.mage);
});
it('old and new Lera command logs resume exactly, rank and current statistics separate',async()=>{
 for(const expedition of [old,next]){const meta={seed:44,hero:'lera',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'learn',key:'W'});g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.leraKit).toBe(expedition.leraKit);clearSave(true);}
 const row:RunEntry={id:'oldlera',hero:'lera',difficulty:'exp26-normal',mode:'expedition',chapter:1,wave:9,level:30,kills:100,won:false,at:1,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'newlera',difficulty:'exp30-normal'},{...row,id:'wronghero',difficulty:'exp30-normal',hero:'mage'}]}));
 expect(rows).toHaveLength(2);expect(expeditionInsights(rows).played).toBe(1);expect(expeditionInsights(rows,'all').played).toBe(2);
});
