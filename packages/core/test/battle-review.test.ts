import {afterEach,expect,it} from 'vitest';
import {Game,emptyBonus} from '../src';
import {BattleReview} from '../src/battleReview';
import {persist,track,resume,clearSave} from '../../debug-view/src/save';
const exp={id:'reviewtest01',bonus:[emptyBonus()],tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,soloBalance:2 as const,scrollBelt:1 as const};
afterEach(()=>clearSave(true));
it('reports actual damage, strongest enemy, hardest wave, paid repair and falls without unbounded history',()=>{
 const r=new BattleReview();r.damage(1,'hound',90);r.damage(2,'catapult',80);r.damage(2,'catapult',30);r.damage(2,null,20);r.damage(3,'hound',0);
 r.repair(70,80,false);r.repair(100,90,true);r.repair(100,0,false);r.fall();
 expect(r.snapshot()).toEqual({wallDamage:220,worstWave:2,worstWaveDamage:130,topEnemy:{id:'catapult',damage:110},repairCount:2,autoRepairs:1,repairGold:170,repairHp:170,falls:1});
 for(let i=4;i<10000;i++)r.damage(i,'hound',1);
 expect(r.snapshot().worstWave).toBe(2);expect((r as any).enemies.size).toBe(2);
});
it('uses post-armor actual HP loss, correct source, normal paid repair cost, auto repair and hero death',()=>{
 const g=new Game(21,'sokol',undefined,{expedition:exp});g.nextWaveIn=1e6;g.gold=10000;const w=g.w,b=g.bastionId;
 const enemy=g.spawnEnemyAt('catapult',15,15);w.dmg[enemy]=w.speed[enemy]=0;
 g.wave=3;const hp=w.hp[b];g.damage(b,hp*.5,enemy);const lost=hp-w.hp[b];
 expect(g.battleReview().wallDamage).toBeCloseTo(lost,3);
 expect(g.battleReview().topEnemy?.id).toBe('catapult');expect(g.battleReview().worstWave).toBe(3);
 const cost=g.bastionPrice('repair')!;expect(g.upgradeBastion('repair',true)).toBe(true);
 expect(g.battleReview().repairGold).toBe(cost);
 w.hp[b]=w.maxHp[b]*.4;const auto=g.bastionPrice('repair')!;g.push({t:'autoRepair',on:true});g.step();
 expect(g.battleReview().repairGold).toBe(cost+auto);expect(g.battleReview().autoRepairs).toBe(1);
 g.damage(g.heroId,1e9,enemy);expect(g.battleReview().falls).toBe(1);
 const before=w.hp[b];g.damage(b,1e9,enemy);expect(g.battleReview().wallDamage).toBeCloseTo(lost+before,3);
});
it('replays command history with identical report and hash, without new save fields',async()=>{
 const meta={seed:52,hero:'mirra',difficulty:'hard',endless:false,waves:10,expedition:exp};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'callWave'});g.push({t:'autoRepair',on:true});g.run(900);persist(true);
 const restored=await resume(()=>{},true);expect(restored?.battleReview()).toEqual(g.battleReview());expect(restored?.stateHash()).toBe(g.stateHash());
});
it('records a real fatal source, wave and player, then replaces it with unknown on subsequent unattributed death',()=>{
 const g=new Game(8,'druid',undefined,{expedition:exp}),w=g.w,h=g.heroId;
 g.wave=5;const enemy=g.spawnEnemyAt('storm_regent',15,15);
 g.damage(h,1e9,enemy);expect(g.battleReview().lastFall).toEqual({wave:5,player:0,enemy:'storm_regent'});
 expect(g.events.find(e=>e.t==='heroDied')).toMatchObject({enemy:'storm_regent'});
 w.alive[h]=1;w.hp[h]=w.maxHp[h];g.wave=10;g.damage(h,1e9,-1);
 expect(g.battleReview().lastFall).toEqual({wave:10,player:0,enemy:null});expect(g.battleReview().falls).toBe(2);
});
it('records the correct teammate on a fatal hit',()=>{
 const g=new Game(8,'warrior',undefined,{coop:['warrior','druid'],expedition:{...exp,bonus:[emptyBonus(),emptyBonus()]}}),w=g.w;
 g.wave=9;const enemy=g.spawnEnemyAt('catapult',15,15);g.damage(g.heroIds()[1],1e9,enemy);
 expect(g.battleReview().lastFall).toEqual({wave:9,player:1,enemy:'catapult'});
});
