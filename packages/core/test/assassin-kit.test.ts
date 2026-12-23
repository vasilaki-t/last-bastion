import {expect,it,afterEach} from 'vitest';
import {expeditionHeroesV8,expeditionHeroesAssassin,content} from '@lb/content';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
import {expeditionInsights} from '../../debug-view/src/journalInsights';
const old:ExpeditionRun={id:'assassinkit123',bonus:[emptyBonus()],route:'meadow',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
const next={...old,assassinKit:1 as const};
afterEach(()=>clearSave(true));
it('new kit changes only Assassin, real shield and clone damage, no other hero or coop/old replay changes',()=>{
 expect(readExpedition(next,1)?.assassinKit).toBe(1);expect(readExpedition({...next,bossHunt:1},1)?.assassinKit).toBeUndefined();expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.assassinKit).toBeUndefined();
 const a=new Game(47,'assassin',undefined,{difficulty:'normal',expedition:old}),b=new Game(47,'assassin',undefined,{difficulty:'normal',expedition:next});
 expect(a.hero.def).toEqual(expeditionHeroesV8.assassin);expect(b.hero.def).toEqual(expeditionHeroesAssassin.assassin);
 expect(b.ability('Q')!.damage![0]).toBeGreaterThan(a.ability('Q')!.damage![0]);
 expect(b.ability('R')!.effects!.find(e=>e.type==='summon')!.duration).toBeGreaterThan(a.ability('R')!.effects!.find(e=>e.type==='summon')!.duration as number);
 for(const id of Object.keys(content.heroes).filter(id=>id!=='assassin'))expect(expeditionHeroesAssassin[id]).toBe(expeditionHeroesV8[id]);
 const mage=new Game(47,'mage',undefined,{expedition:next});expect(mage.expedition?.assassinKit).toBeUndefined();expect(mage.hero.def).toEqual(expeditionHeroesV8.mage);
});
it('old and new Assassin command logs resume exactly, rank and current statistics separate',async()=>{
 for(const expedition of [old,next]){const meta={seed:44,hero:'assassin',difficulty:'normal',endless:false,waves:10,expedition};const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'learn',key:'W'});g.push({t:'callWave'});g.run(100);persist(true);const r=await resume(()=>{},true);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.expedition?.assassinKit).toBe(expedition.assassinKit);clearSave(true);}
 const row:RunEntry={id:'oldassassin',hero:'assassin',difficulty:'exp26-normal',mode:'expedition',chapter:1,wave:9,level:30,kills:100,won:false,at:1,seconds:100};
 const rows=readHistory(JSON.stringify({version:1,runs:[row,{...row,id:'newassassin',difficulty:'exp32-normal'},{...row,id:'wronghero',difficulty:'exp32-normal',hero:'mage'}]}));
 expect(rows).toHaveLength(2);expect(expeditionInsights(rows).played).toBe(1);expect(expeditionInsights(rows,'all').played).toBe(2);
});
