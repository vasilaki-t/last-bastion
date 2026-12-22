import {expect,it} from 'vitest';
import {expeditionHeroesV3} from '@lb/content';
import {Game,FLAG,emptyBonus,readExpedition,PARTY_BARRIER_RADIUS,PARTY_BARRIER_CAP,PARTY_BARRIER_SHARE,PARTY_BARRIER_DURATION,partyBarrierAbility} from '../src';
import {Lockstep,type Start,type Transport,type NetPeer} from '../../debug-view/src/lockstep';
import {appendRun,readHistory,expeditionBalanceRankId,localRanking,type RunEntry} from '../../debug-view/src/history';
const party=['paladin','warrior','frostwitch','mage'];
const make=(heroes=party,bond=true,route:'meadow'|'swamp'='meadow')=>{
 const g=new Game(882,heroes[0],undefined,{coop:heroes,difficulty:'easy',expedition:{id:'bondtest882',bonus:heroes.map(emptyBonus),contract:heroes.length>1?'watch':undefined,route,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1,party:1,...(bond?{bond:1 as const}:{})}});
 g.nextWaveIn=1e8;const ids=g.heroIds();for(let i=0;i<ids.length;i++){g.w.x[ids[i]]=i*1.4;g.w.y[ids[i]]=-20;}
 g.view(0);return g;
};
const grant=(g:Game,amount=1000,duration=9)=>{(g as any).sharePartyBarrier(amount,duration);};
const source=(g:Game,neutral=false)=>{const e=g.spawnEnemyAt('raider',60,60);if(neutral)g.w.flags[e]|=FLAG.neutral;return e;};
it('actual learned shield protects the lowest-percent-HP living ally within six metres, without changing personal shield',()=>{
 const g=make(),old=make(party,false),w=g.w,ids=g.heroIds();
 for(const x of [g,old]){const h=x.heroIds();x.w.hp[h[1]]=x.w.maxHp[h[1]]*.35;x.w.hp[h[2]]=x.w.maxHp[h[2]]*.6;x.w.hp[h[3]]=x.w.maxHp[h[3]]*.1;x.w.x[h[3]]=PARTY_BARRIER_RADIUS+15;
  x.push({t:'learn',key:'Q',p:0});x.push({t:'cast',key:'Q',p:0});x.step();x.view(0);}
 const b=g.partyBarrier(1)!;expect(b.source).toBe(0);expect(b.amount).toBeCloseTo(Math.min(g.shield*PARTY_BARRIER_SHARE,w.maxHp[ids[1]]*PARTY_BARRIER_CAP));expect(b.seconds).toBeLessThanOrEqual(PARTY_BARRIER_DURATION);
 expect(g.partyBarrier(0)).toBeUndefined();expect(g.partyBarrier(2)).toBeUndefined();expect(g.partyBarrier(3)).toBeUndefined();expect(g.shield).toBe(old.shield);expect(old.partyBarrier(1)).toBeUndefined();
});
it('equal/weaker shield cannot stack or extend; another caster can shield a separate ally',()=>{
 const g=make(),ids=g.heroIds(),w=g.w;
 w.hp[ids[1]]=w.maxHp[ids[1]]*.2;w.hp[ids[3]]=w.maxHp[ids[3]]*.6;
 grant(g,200,4);const first=g.partyBarrier(1)!;expect(first.amount).toBeCloseTo(70);
 g.view(2);grant(g,200,4);expect(g.partyBarrier(1)).toEqual(first);expect(g.partyBarrier(3)?.source).toBe(2);
 g.view(0);grant(g,100,4);expect(g.partyBarrier(1)).toEqual(first);
 grant(g,10000,100);expect(g.partyBarrier(1)?.amount).toBeCloseTo(w.maxHp[ids[1]]*PARTY_BARRIER_CAP);expect(g.partyBarrier(1)?.seconds).toBeCloseTo(4);
});
it('only consumed wave-enemy barrier damage contributes to Watch, after the personal shield',()=>{
 const g=make(party.slice(0,2)),ids=g.heroIds(),w=g.w;g.wave=1;g.view(0);grant(g);
 const before=g.partyBarrier(1)!.amount;expect(g.expeditionContract()!.party!.waveCredit).toEqual([0,0]);
 const n=source(g,true),live=source(g);
 g.view(1);w.armor[ids[1]]=0;g.shield=30;g.shieldT=5;
 const hp=w.hp[ids[1]];g.damage(ids[1],30,live);expect(w.hp[ids[1]]).toBe(hp);expect(g.partyBarrier(1)?.amount).toBeCloseTo(before);
 g.damage(ids[1],20,n);expect(g.partyBarrier(1)?.amount).toBeCloseTo(before-20);expect(g.expeditionContract()!.party!.waveCredit).toEqual([0,0]);
 g.damage(ids[1],10,-1);expect(g.expeditionContract()!.party!.waveCredit).toEqual([0,0]);
 g.damage(ids[1],60,live);expect(w.hp[ids[1]]).toBe(hp);expect(g.expeditionContract()!.party!.waveCredit).toEqual([150,0]);expect(g.partyProtected(0)).toBe(60);expect(g.partyProtected(1)).toBe(0);
 g.damage(ids[1],1e6,live);expect(w.alive[ids[1]]).toBe(0);expect(g.partyBarrier(1)).toBeUndefined();
});
it('a barrier expires, allows moving away after cast, and cannot target a dead ally or enable solo',()=>{
 const g=make(party.slice(0,2)),w=g.w,ids=g.heroIds();grant(g);expect(g.partyBarrier(1)).toBeDefined();
 w.x[ids[1]]=50;g.run(Math.ceil(4/g.dt)+2);expect(g.partyBarrier(1)).toBeUndefined();
 g.view(0);w.x[ids[1]]=w.x[ids[0]]+1;w.y[ids[1]]=w.y[ids[0]];g.damage(ids[1],1e9,-1);grant(g);expect(g.partyBarrier(1)).toBeUndefined();
 const solo=make(['paladin']);expect(solo.partyBond).toBe(false);expect(readExpedition({...g.expedition,bonus:[emptyBonus()]},1)?.bond).toBeUndefined();
 expect(partyBarrierAbility(expeditionHeroesV3.paladin.abilities.find(a=>a.key==='Q'))).toBe(true);
 expect(partyBarrierAbility(expeditionHeroesV3.archer.abilities.find(a=>a.key==='Q'))).toBe(false);
 expect(partyBarrierAbility({...expeditionHeroesV3.paladin.abilities.find(a=>a.key==='Q')!,key:'ITEM' as never})).toBe(false);
});
it('shielding is a tracked deterministic lockstep cast; state hash detects missing barrier',()=>{
 const heroes=party.slice(0,2),players=['alice','bob'],games=[make(heroes),make(heroes)],states=players.map(()=>({} as Record<string,unknown>));
 const start:Start={rules:31,gid:'barrier-lockstep',seed:882,diff:'easy',endless:false,players,heroes,expedition:games[0].expedition};
 const peers=(me:number):NetPeer[]=>players.map((id,i)=>({id,me:i===me,state:states[i]}));
 const ls=games.map((g,i)=>new Lockstep(g,start,i,{kind:'local',me:players[i],connected:()=>true,diag:()=>'',set:patch=>Object.assign(states[i],structuredClone(patch)),onPeers:()=>{},peers:()=>peers(i)} as Transport));
 expect(ls[0].send({t:'learn',key:'Q'})).toBe(true);expect(ls[0].send({t:'cast',key:'Q'})).toBe(true);
 for(let n=0;n<38;n++){for(const l of ls)l.publish();for(let i=0;i<2;i++)ls[i].receive(peers(i));for(let i=0;i<2;i++)if(games[i].tick<ls[i].limit()){ls[i].feed();games[i].step();games[i].view(i);ls[i].stepped();}}
 expect(games[0].partyBarrier(1)).toBeDefined();expect(games[0].partyBarrier(1)).toEqual(games[1].partyBarrier(1));expect(games[0].stateHash()).toBe(games[1].stateHash());expect(ls.every(e=>!e.desync)).toBe(true);
 (games[1] as any).partyBarriers.delete(1);expect(games[0].stateHash()).not.toBe(games[1].stateHash());
});
it('group rank v9 separates shield-assisted runs from exp8, and solo cannot use it',()=>{
 const old=expeditionBalanceRankId('easy',true,true,true,true,true,true),fresh=expeditionBalanceRankId('easy',true,true,true,true,true,true,true);
 expect(old).toBe('exp8-easy');expect(fresh).toBe('exp9-easy');
 const row:RunEntry={id:'old-run',hero:'paladin',difficulty:old,mode:'expedition-coop',chapter:1,wave:10,level:10,kills:91,won:true,at:1,seconds:80};
 const newest={...row,id:'new-run',difficulty:fresh,at:2,protected:319};
 const rows=readHistory(JSON.stringify({version:1,runs:appendRun(appendRun([row],newest),{...newest,id:'invalid',mode:'expedition'})}));
 expect(rows.map(r=>r.id)).toEqual(['new-run','old-run']);expect(localRanking(rows,{mode:'expedition-coop',difficulty:old,chapter:1})).toEqual([row]);expect(localRanking(rows,{mode:'expedition-coop',difficulty:fresh,chapter:1})).toEqual([newest]);
});
it('a third player shields a teammate executing field rescue; only unabsorbed damage interrupts the rescue',()=>{
 for(const breakthrough of [false,true]){
  const g=make(party.slice(0,3)),ids=g.heroIds(),w=g.w;g.view(0);g.damage(ids[2],1e9,-1);grant(g);
  const initial=g.partyBarrier(1)!;expect(initial.source).toBe(0);
  g.push({t:'rescue',target:2,p:1});g.step();expect(g.fallenParty()[0].helper).toBe(1);
  g.view(1);w.armor[ids[1]]=0;const e=source(g);g.damage(ids[1],breakthrough?initial.amount+10:initial.amount*.5,e);
  if(breakthrough){expect(g.fallenParty()[0].helper).toBeUndefined();expect(g.partyBarrier(1)).toBeUndefined();}
  else{expect(g.fallenParty()[0].helper).toBe(1);g.run(65);expect(w.alive[ids[2]]).toBe(1);}
 }
});
