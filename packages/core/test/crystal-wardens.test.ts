import {expect,it} from 'vitest';
import {content,CRYSTAL_WARDEN_IDS,CRYSTAL_WARDEN_NAMES} from '@lb/content';
import {Game,emptyBonus,readExpedition,type ExpeditionRun} from '../src';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {readHistory,type RunEntry} from '../../debug-view/src/history';
const base:ExpeditionRun={id:'wardentest',bonus:[emptyBonus()],route:'crystal',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,soloBalance:2,scrollBelt:1,regionalBalance:1,heroBalance:4,manaBelt:2};
it('new Crystal Pass expedition has four unique final wardens, each activates separately, old maps and modes stay unchanged',()=>{
 const g=new Game(927845,'paladin',undefined,{difficulty:'normal',expedition:{...base,crystalWardens:1}});g.wave=10;(g as any).startFinal();g.refreshGrid();
 const names=g.finalBossMarkers().map(m=>g.enemyTypes[g.w.type[m.id]]);
 expect(names).toEqual(['mirror_weaver','prism_sentinel','glacier_lancer','amethyst_oracle']);expect(g.waitingBosses.size).toBe(4);
 for(const id of names){expect(g.c.enemies[id].name).toBe(CRYSTAL_WARDEN_NAMES[id as keyof typeof CRYSTAL_WARDEN_NAMES].ru);expect(g.c.enemies[id].abilities?.length).toBeGreaterThan(1);}
 expect(CRYSTAL_WARDEN_IDS.every(id=>!content.enemies[id])).toBe(true);
 const old=new Game(927845,'paladin',undefined,{difficulty:'normal',expedition:base});old.wave=10;(old as any).startFinal();expect(old.finalBossMarkers().map(m=>old.enemyTypes[old.w.type[m.id]])).not.toEqual(names);
 const first=g.finalBossMarkers()[0],h=g.heroId;g.w.x[h]=g.w.x[first.id]+2;g.w.y[h]=g.w.y[first.id];g.refreshGrid();g.step();expect(g.finalAwakened).toBe(1);
 expect(readExpedition({...base,route:'winter',crystalWardens:1},1)?.crystalWardens).toBeUndefined();
 expect(readExpedition({...base,bossHunt:1,crystalWardens:1},1)?.crystalWardens).toBeUndefined();
});
it('exact new expedition replay and distinct history record',async()=>{
 const expedition={...base,crystalWardens:1 as const},meta={seed:927846,hero:'saira',difficulty:'normal',endless:false,expedition};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.run(500);persist(true);
 const r=await resume(()=>{},true);expect(r?.expedition?.crystalWardens).toBe(1);expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
 const row:RunEntry={id:'wardens-record',hero:'saira',difficulty:'exp29-normal',mode:'expedition',chapter:7,wave:10,level:30,kills:100,won:true,at:1,seconds:600};
 expect(readHistory(JSON.stringify({version:1,runs:[row]}))).toEqual([row]);
});
import {botCommands,newBot} from '../../sim/src/bot';
import {nextTrainingCommand} from '../../debug-view/src/trainingGuide';
it('replays an actual ten-wave run and restores the four living wardens, not the old roster',async()=>{
 const expedition:ExpeditionRun={...base,crystalWardens:1},meta={seed:927800,hero:'paladin',difficulty:'easy',endless:false,expedition};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);const bot=newBot(content.strategies.find(s=>s.id==='balanced')!,meta.seed,true,true);
 g.push({t:'autoRepair',on:true});g.push({t:'autoGear',config:{style:'balanced',reserve:1}});
 while(g.state==='playing'&&!g.finalBossTotal&&g.tick<42000){const training=nextTrainingCommand(g);if(training)g.push(training);if(g.boonOffer)g.push({t:'boon',i:0});for(const c of botCommands(g,bot))g.push(c);g.step();g.events.length=0;}
 expect(g.finalBossTotal).toBe(4);persist(true);const r=await resume(()=>{},true);
 expect(r?.finalBossMarkers().map(m=>r.enemyTypes[r.w.type[m.id]])).toEqual(g.finalBossMarkers().map(m=>g.enemyTypes[g.w.type[m.id]]));
 expect(r?.stateHash()).toBe(g.stateHash());clearSave(true);
},20000);
