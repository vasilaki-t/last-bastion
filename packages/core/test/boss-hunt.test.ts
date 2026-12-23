import {expect,it} from 'vitest';
import {content,HUNT_BOSS_IDS,huntBossRoster,huntReplacement} from '@lb/content';
import {Game,emptyBonus,readExpedition,EXPEDITION_ROUTES} from '../src';
const base={id:'bosshunt001',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const,regionalBalance:1 as const};
const next={...base,bossHunt:1 as const};
it('new boss variants are real unique definitions without modifying ordinary content',()=>{
 const before=JSON.stringify(content.enemies),defs=huntBossRoster(content.enemies);
 expect(Object.keys(defs)).toEqual(HUNT_BOSS_IDS);
 for(const id of HUNT_BOSS_IDS){expect(defs[id].boss).toBeTruthy();expect(defs[id].weight).toBe(0);expect(defs[id].abilities!.length).toBeGreaterThan(1);expect(content.enemies[id]).toBeUndefined();}
 expect(huntReplacement('guardian',defs)).toBe('iron_colossus');expect(JSON.stringify(content.enemies)).toBe(before);
});
it('all six routes spawn precisely four new final bosses, one active on approach; old modes unaffected',()=>{
 for(const {id:route} of EXPEDITION_ROUTES){
 const g=new Game(42,'mage',undefined,{difficulty:'normal',expedition:{...next,route}});
 expect(g.expedition?.bossHunt).toBe(1);expect(g.enemyTypes.length).toBe(Object.keys(content.enemies).length+5);
 g.wave=9;(g as any).startWave();
 const boss=(g as any).queue.find((s:any)=>g.c.enemies[g.enemyTypes[s.type]].boss);
 expect(HUNT_BOSS_IDS).toContain(g.enemyTypes[boss.type]);
 (g as any).queue=[];g.wave=10;(g as any).startFinal();
 const markers=g.finalBossMarkers();expect(markers.length).toBe(4);expect(markers.every(m=>(HUNT_BOSS_IDS as readonly string[]).includes(g.enemyTypes[g.w.type[m.id]]))).toBe(true);
 expect(g.waitingBosses.size).toBe(4);
 }
 for(const flags of [{frontierOrders:1},{friendChallenge:1,id:'ch1warriornormalmeadow42',route:'meadow'},{hellCurve:1},{regionalBalance:undefined}])expect(readExpedition({...next,...flags},1)?.bossHunt).toBeUndefined();
 expect(readExpedition({...next,bonus:[emptyBonus(),emptyBonus()]},2)?.bossHunt).toBeUndefined();
 const old=new Game(42,'mage',undefined,{expedition:base});expect(old.enemyTypes.length).toBe(Object.keys(content.enemies).length);
});
it('the judge telegraphs a dodgeable strike; hunt records and discoveries are separate',async()=>{
 const g=new Game(4,'warrior',undefined,{difficulty:'normal',expedition:next}),w=g.w,h=g.heroId;
 g.nextWaveIn=1e9;w.x[h]=32;w.y[h]=20;w.maxHp[h]=w.hp[h]=10000;
 const boss=g.spawnEnemyAt('ember_judge',38,20);w.speed[boss]=0;w.range[boss]=.01;g.refreshGrid();
 let mark;for(let i=0;i<600&&!mark;i++){g.step();mark=g.telegraphs().find(a=>a.r===3.4);}
 expect(mark).toMatchObject({y:20,r:3.4});const point=mark!;
 g.events.length=0;for(let i=0;i<Math.ceil(1.6/g.dt)+2;i++){w.x[h]=point.x;w.y[h]=point.y+8;g.step();}
 expect(g.events.some(e=>e.t==='enemyAbility'&&e.id===boss&&e.ability==='marked_strike')).toBe(true);
 expect(g.events.some(e=>e.t==='damage'&&e.source===boss&&e.target===h)).toBe(false);
 const {rankDifficultyName,expeditionBalanceRankId,appendRun}=await import('../../debug-view/src/history');
 const difficulty=expeditionBalanceRankId('normal',true,true,true,true,true,false,false,false,true,true,true,false,false,false,true,false,true);
 expect(difficulty).toBe('exp20-normal');expect(rankDifficultyName(difficulty)).toContain('v20');
 const row={id:'titans',hero:'warrior',difficulty,mode:'expedition' as const,chapter:1,wave:10,level:20,kills:100,won:true,at:1,seconds:100};
 expect(appendRun([],row)).toHaveLength(1);
 expect(appendRun([],{...row,mode:'expedition-coop'})).toHaveLength(0);
 const {awardCodex,emptyExpedition,parseExpedition}=await import('../../debug-view/src/expeditionProfile');
 const profile=awardCodex(emptyExpedition(),HUNT_BOSS_IDS);expect(parseExpedition(JSON.stringify(profile))?.codex).toEqual(HUNT_BOSS_IDS);
});
