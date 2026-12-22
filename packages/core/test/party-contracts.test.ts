import {expect,it} from 'vitest';
import {Game,FLAG,emptyBonus,readExpedition,evaluateContract,contractSeals,PARTY_WAVE_CREDIT,PARTY_BOSS_SHARE,type ContractId} from '../src';
import {emptyExpedition,awardContract,heroBuild,parseExpedition,mergeExpedition} from '../../debug-view/src/expeditionProfile';
const roster=['warrior','mage','niva','lera'];
const make=(contract:ContractId,n=2)=>new Game(192,'warrior',undefined,{coop:roster.slice(0,n),difficulty:'easy',expedition:{id:'partytest192',bonus:roster.slice(0,n).map(emptyBonus),contract,tactics:1,balance:2,curve:1,support:1,roles:1,gear:1,aim:1}});
const target=(g:Game,type='raider',hp=10000)=>{
 const id=g.spawnEnemyAt(type,50,50);g.w.armor[id]=0;g.w.maxHp[id]=g.w.hp[id]=hp;return id;
};
const finish=(g:Game)=>{g.wave=10;g.clearedWave=10;g.state='won';return g.expeditionContract()!;};
it('party-only contracts cannot be accepted in a solo save or rewarded from missing/invalid group facts',()=>{
 for(const id of ['watch','raid'] as const){
  expect(readExpedition({id:'partytest192',bonus:[emptyBonus()],contract:id},1)?.contract).toBeUndefined();
  const f={cleared:10,won:true,lost:false,deaths:0,camps:0,bastionHealth:1};
  for(const party of [undefined,{players:1,waves:[10],jointBosses:2},{players:4,waves:[10,10],jointBosses:2}]){
   const result=evaluateContract(id,1,{...f,party});expect(result.completed).toBe(false);
   expect(awardContract(emptyExpedition(),'warrior',{...result,completed:true}).gain).toBe(0);
  }
 }
});
it('watch tracks effective contributions per player per wave, rejects idle members, neutral farm, overkill and double counting',()=>{
 const g=make('watch',4),h=g.heroIds(),w=g.w;
 for(let wave=1;wave<=5;wave++){
  g.wave=wave;
  const neutral=target(g);w.flags[neutral]|=FLAG.neutral;g.damage(neutral,1000,h[3]);
  const tiny=target(g,'raider',10);g.damage(tiny,100000,h[3]);
  const e=target(g);
  for(let p=0;p<3;p++){g.damage(e,PARTY_WAVE_CREDIT,h[p]);g.damage(e,PARTY_WAVE_CREDIT,h[p]);}
  // Fourth player actually repairs the shared fortress rather than fighting.
  if(wave<5){g.view(3);const b=g.bastionId;w.hp[b]=w.maxHp[b]-1000;(g as any).repairBastion();}
 }
 expect(g.expeditionContract()!.party!.waves).toEqual([5,5,5,4]);
 expect(finish(g).completed).toBe(false);
});
it('a four-member watch grants all participants only their own monotonic medal, and preserving the keep matters',()=>{
 const g=make('watch',4),h=g.heroIds();
 for(let wave=1;wave<=5;wave++){
  g.wave=wave;const e=target(g);for(const id of h)g.damage(e,PARTY_WAVE_CREDIT,id);
 }
 const good=finish(g);expect(good.completed).toBe(true);
 expect(evaluateContract('watch',1,{...good,bastionHealth:.64}).completed).toBe(false);
 for(const id of roster){const a=awardContract(emptyExpedition(),id,good);expect(a.gain).toBe(1);expect(heroBuild(a.profile,id).medals).toEqual({watch:1});expect(awardContract(a.profile,id,good).gain).toBe(0);expect(contractSeals(heroBuild(parseExpedition(JSON.stringify(a.profile))!,id).medals!)).toBe(1);expect(mergeExpedition(a.profile,a.profile)).toEqual(a.profile);}
});
it('raid counts two jointly defeated real bosses, never unrelated damage, final hit alone, or repeat ID reuse',()=>{
 const g=make('raid',3),h=g.heroIds(),w=g.w;g.wave=10;
 const a=target(g,'guardian');g.damage(a,1e9,h[0]);expect(g.expeditionContract()!.party!.jointBosses).toBe(0);
 const b=target(g,'guardian');expect(a).toBe(b);g.damage(b,301,h[0]);g.damage(b,301,h[1]);g.damage(b,1e9,h[0]);expect(g.expeditionContract()!.party!.jointBosses).toBe(0);
 for(const type of ['guardian','frost_titan']){
  const boss=target(g,type);for(const id of h)g.damage(boss,w.maxHp[boss]*PARTY_BOSS_SHARE+1,id);
  expect(g.expeditionContract()!.party!.boss?.shares).toEqual([.03,.03,.03]);
  g.damage(boss,1e9,h[0]);
 }
 expect(g.expeditionContract()!.party!.jointBosses).toBe(2);expect(finish(g).completed).toBe(true);
});
it('party state hash is shared independent of local viewing, and distinct contribution is detected',()=>{
 const a=make('watch'),b=make('watch');a.wave=b.wave=1;
 for(const g of [a,b]){const t=target(g);g.damage(t,250,g.heroIds()[0]);g.damage(t,250,g.heroIds()[1]);}
 a.view(1);b.view(0);expect(a.stateHash()).toBe(b.stateHash());
 expect(a.expeditionContract()).toEqual(b.expeditionContract());
 const c=make('watch');c.wave=1;const t=target(c);c.damage(t,500,c.heroId);
 expect(c.stateHash()).not.toBe(a.stateHash());
 expect(c.expeditionContract()?.party?.waves).toEqual([1,0]);
});
