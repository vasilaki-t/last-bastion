import {expect,it} from 'vitest';
import {FifthBattle,readFifth,fifthReplayCheckpoint,fifthReplayChoices,fifthReplayWithChoice,fifthReplayFollowups,type FifthCheckpoint} from '../../debug-view/src/fifthStrike';
import {MARCHES,marchChoice,marchAid,marchEnemies} from '../../debug-view/src/fifthMarches';
import {fifthMapBriefing} from '../../debug-view/src/fifthMapBriefing';
import {replayRecordId,improveReplayRecord,readReplayRecords} from '../../debug-view/src/storyReplayRecords';
const root:FifthCheckpoint={version:1,hero:'warrior',seed:42,stage:0,smith:true,healer:true};
const carry=new FifthBattle(root).g.carryOut();
const cp=(stage:number,marches?:FifthCheckpoint['marches']):FifthCheckpoint=>({...root,stage,carry,...(marches?{marches}:{})});
const names=(b:FifthBattle)=>b.waveGuards.map(e=>b.g.enemyTypes[b.g.w.type[e.id]]);
const distance=(b:FifthBattle)=>b.route.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-b.route[i].x,p.y-b.route[i].y),0);
function clear(b:FifthBattle){
 const g=b.g,w=g.w,h=g.heroId;
 for(const e of [...b.waveGuards])if(b.alive(e))g.damage(e.id,1e12,h);
}
function escort(b:FifthBattle){
 const seen=new Map<number,string[]>();
 for(let i=0;i<4000&&!b.result;i++){
  b.g.w.x[b.g.heroId]=b.wagon.x;b.g.w.y[b.g.heroId]=b.wagon.y;
  if(!seen.has(b.wave)&&b.waveGuards.length)seen.set(b.wave,names(b));
  clear(b);b.update();
 }
 expect(b.result).toBe('won');return seen;
}
it.each(MARCHES)('stage $stage, alternate route is longer, adds a real enemy and changes the next encounter',def=>{
 const normal=cp(def.stage),alt=cp(def.stage,{[def.stage]:'flank'}),a=new FifthBattle(normal),b=new FifthBattle(alt);
 expect(distance(b)).toBeGreaterThan(distance(a));expect(b.route[0]).not.toEqual(a.route[0]);
 const preview=fifthMapBriefing(def.stage,false,alt);
 expect(preview).toContain('data-stage-escort points="'+b.route.map(p=>p.x+','+p.y).join(' ')+'"');
 const n=escort(a),f=escort(b);
 expect(f.get(def.extra.wave)).toEqual([...n.get(def.extra.wave)!,def.extra.enemy]);
 const next=b.nextCheckpoint()!;expect(next.stage).toBe(def.aid.stage);expect(marchChoice(def.stage,next.marches)).toBe('flank');
 expect(readFifth(JSON.stringify(next))?.marches).toEqual(alt.marches);expect(marchAid(next.stage,next.marches)).toEqual(def.aid);
 const std=new FifthBattle({...next,marches:undefined}),changed=new FifthBattle(next);
 for(const battle of [std,changed])for(let i=0;i<4000&&battle.wave<def.aid.wave;i++){
  clear(battle);const p=battle.markers()[0];if(p){battle.g.w.x[battle.g.heroId]=p.x;battle.g.w.y[battle.g.heroId]=p.y;}battle.update();
 }
 expect(std.wave).toBe(def.aid.wave);expect(changed.wave).toBe(def.aid.wave);
 const orig=names(std),expected=[...orig];const idx=expected.indexOf(def.aid.from);expect(idx).toBeGreaterThanOrEqual(0);expected[idx]=def.aid.to;
 expect(names(changed)).toEqual(expected);
});
it('supports four route/tactics combos for the ferryman, branch replay is independent and prior campaign choices stay intact',()=>{
 const current=cp(20,{5:'flank',8:'main',15:'flank',19:'flank'}),raw=JSON.stringify(current),replay=fifthReplayCheckpoint(current,8)!;
 expect(replay.marches).toEqual({5:'flank'});
 expect(fifthReplayChoices(replay)).toEqual(['provisions','scouts','flank-provisions','flank-scouts']);
 const alt=fifthReplayWithChoice(replay,'flank-scouts');expect(alt.marches).toEqual({5:'flank',8:'flank'});expect(alt.tactic).toBe('scouts');
 expect(fifthReplayFollowups(alt)[0]).toBe('flank-scouts');
 const id=replayRecordId(alt);expect(id).toBe('warrior:8:flank-scouts');
 expect(readReplayRecords(JSON.stringify({version:1,scores:improveReplayRecord({},id,{falls:0,ms:12000})}))[id]).toEqual({falls:0,ms:12000});
 expect(JSON.stringify(current)).toBe(raw);
 expect(readFifth(JSON.stringify(cp(5,{19:'flank'})))).toBeNull();
 expect(readFifth(JSON.stringify(cp(5,{})))).not.toBeNull();
 expect(marchEnemies(9,3,{8:'flank'},['plate','catapult','healer'])).toEqual(['plate','crossbow','healer']);
});
