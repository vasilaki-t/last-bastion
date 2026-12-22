import {expect,it} from 'vitest';
import {Game,emptyBonus,RESCUE_SECONDS,RESCUE_HP,readExpedition} from '../src';
const heroes=['warrior','mage','niva'];
const make=(n=2,party=true)=>{
 const g=new Game(881,'warrior',undefined,{coop:heroes.slice(0,n),expedition:{id:'rescuetest881',bonus:heroes.slice(0,n).map(emptyBonus),tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,...(party?{party:1 as const}:{})}});
 g.nextWaveIn=1e8;const ids=g.heroIds();for(let i=0;i<n;i++){g.w.x[ids[i]]=30+i*1.5;g.w.y[ids[i]]=30;}
 return g;
};
const fall=(g:Game,p=1)=>{const h=g.heroIds()[p];g.damage(h,1e9,-1);expect(g.w.alive[h]).toBe(0);return h;};
it('group-only rescue flag and deterministic 3 second field revival at partial HP',()=>{
 const a=make(),b=make();
 for(const g of [a,b]){const h=fall(g),x=g.w.x[h],y=g.w.y[h];g.view(0);expect(g.canRescue(1)).toBe(true);g.push({t:'rescue',target:1,p:0});g.run(Math.ceil(RESCUE_SECONDS/g.dt));expect(g.w.alive[h]).toBe(0);g.step();expect(g.w.alive[h]).toBe(1);expect(g.w.hp[h]/g.w.maxHp[h]).toBeCloseTo(RESCUE_HP,2);expect(g.w.x[h]).toBeCloseTo(x,0);expect(g.w.y[h]).toBeCloseTo(y,0);}
 a.view(1);b.view(0);expect(a.stateHash()).toBe(b.stateHash());
 expect(readExpedition({...a.expedition,bonus:[emptyBonus()]},1)?.party).toBeUndefined();
});
it('different helper cannot steal channel; move and damage cancel; automatic respawn remains',()=>{
 const g=make(3),w=g.w,h=fall(g);g.push({t:'rescue',target:1,p:0});g.push({t:'rescue',target:1,p:2});g.step();expect(g.fallenParty()[0].helper).toBe(0);
 g.push({t:'move',dx:1,dy:0,p:0});g.step();expect(g.fallenParty()[0].helper).toBeUndefined();expect(g.rescueCooldown()).toBeGreaterThan(0);
 g.push({t:'rescue',target:1,p:0});g.step();expect(g.fallenParty()[0].helper).toBeUndefined();
 g.push({t:'rescue',target:1,p:2});g.step();expect(g.fallenParty()[0].helper).toBe(2);
 g.damage(g.heroIds()[2],10,-1);expect(g.fallenParty()[0].helper).toBeUndefined();
 g.run(1000);expect(w.alive[h]).toBe(1);expect(w.hp[h]/w.maxHp[h]).toBeCloseTo(1,2);
});
it('old expedition never accepts the rescue command',()=>{
 const g=make(2,false);fall(g);g.view(0);expect(g.canRescue(1)).toBe(false);g.push({t:'rescue',target:1,p:0});g.step();expect(g.fallenParty()).toEqual([]);
});
it('rejects self, living targets, out-of-range, too-late rescue and cancels on active cast',()=>{
 const g=make(),h=g.heroIds(),w=g.w;
 expect(g.canRescue(0)).toBe(false);expect(g.canRescue(1)).toBe(false);fall(g);
 w.x[h[1]]=w.x[h[0]]+20;expect(g.canRescue(1)).toBe(false);
 w.x[h[1]]=w.x[h[0]]+1.5;g.view(1);g.respawnIn=2;g.view(0);expect(g.canRescue(1)).toBe(false);
 g.view(1);g.respawnIn=8;g.view(0);g.push({t:'rescue',target:1,p:0});g.step();expect(g.fallenParty()[0].helper).toBe(0);
 g.push({t:'cast',key:'Q',p:0});g.step();expect(g.fallenParty()[0].helper).toBeUndefined();
});
it('field revival never changes the contract death count or grants a free undying completion',()=>{
 const g=new Game(881,'warrior',undefined,{coop:['warrior','mage'],expedition:{id:'rescuetest881',bonus:[emptyBonus(),emptyBonus()],contract:'undying',tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1}});
 g.nextWaveIn=1e8;const ids=g.heroIds();g.w.x[ids[0]]=30;g.w.y[ids[0]]=30;g.w.x[ids[1]]=31;g.w.y[ids[1]]=30;
 const h=fall(g);g.push({t:'rescue',target:1,p:0});g.run(Math.ceil(RESCUE_SECONDS/g.dt)+2);
 expect(g.w.alive[h]).toBe(1);expect(g.expeditionContract()?.deaths).toBe(1);expect(g.expeditionContract()?.failed).toBe(true);
});
import {Lockstep,type Start,type Transport,type NetPeer} from '../../debug-view/src/lockstep';
import {appendRun,expeditionBalanceRankId,localRanking,readHistory,type RunEntry} from '../../debug-view/src/history';

it('two independent lockstep clients execute a real rescue packet with sender binding and the same state hash',()=>{
 const players=['alice','bob'],games=[make(),make()],states=players.map(()=>({} as Record<string,unknown>));
 const start:Start={rules:30,gid:'rescuetest-lockstep',seed:881,diff:'normal',endless:false,players,heroes:heroes.slice(0,2),expedition:games[0].expedition};
 const peers=(me:number):NetPeer[]=>players.map((id,i)=>({id,me:i===me,state:states[i]}));
 const l=games.map((g,i)=>new Lockstep(g,start,i,{kind:'local',me:players[i],connected:()=>true,diag:()=>'',set:patch=>Object.assign(states[i],structuredClone(patch)),onPeers:()=>{},peers:()=>peers(i)} as Transport));
 for(const g of games)fall(g);
 expect(l[0].send({t:'rescue',target:4})).toBe(false);expect(l[1].send({t:'rescue',target:1,p:0})).toBe(true); // cannot spoof helper
 expect(l[0].send({t:'rescue',target:1})).toBe(true);
 for(let n=0;n<100;n++){
  for(const e of l)e.publish();for(let i=0;i<2;i++)l[i].receive(peers(i));
  for(let i=0;i<2;i++)if(games[i].tick<l[i].limit()){l[i].feed();games[i].step();games[i].view(i);l[i].stepped();}
 }
 for(const g of games){const h=g.heroIds()[1];expect(g.w.alive[h]).toBe(1);expect(g.w.hp[h]/g.w.maxHp[h]).toBeLessThan(.6);}
 expect(games[0].stateHash()).toBe(games[1].stateHash());expect(l.every(e=>!e.desync)).toBe(true);
});

it('new rescue-enabled group rankings are separate from old group and solo rankings',()=>{
 const key=expeditionBalanceRankId('easy',true,true,true,true,true,true),old=expeditionBalanceRankId('easy',true,true,true,true,true);
 expect(key).toBe('exp8-easy');expect(old).toBe('exp7-easy');
 const past:RunEntry={id:'old-party',hero:'warrior',difficulty:old,mode:'expedition-coop',chapter:1,wave:10,level:10,kills:42,won:true,at:1,seconds:50};
 const fresh={...past,id:'new-party',difficulty:key,at:2};
 const solo={...fresh,id:'invalid-solo',mode:'expedition' as const};
 const rows=readHistory(JSON.stringify({version:1,runs:appendRun(appendRun([past],fresh),solo)}));
 expect(rows.map(r=>r.id)).toEqual(['new-party','old-party']);
 expect(localRanking(rows,{mode:'expedition-coop',difficulty:old,chapter:1})).toEqual([past]);
 expect(localRanking(rows,{mode:'expedition-coop',difficulty:key,chapter:1})).toEqual([fresh]);
});
