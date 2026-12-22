import {afterEach,expect,it} from 'vitest';
import {Game,emptyBonus,type Command,type ContractId} from '../src';
import {track,persist,resume,clearSave} from '../../debug-view/src/save';
import {Lockstep,type Start,type NetPeer,type Transport} from '../../debug-view/src/lockstep';
const exp=(contract:ContractId='fortifier',n=1)=>({id:'autobuilder913',bonus:Array.from({length:n},emptyBonus),contract,tactics:1 as const,balance:2 as const,curve:1 as const,support:1 as const,roles:1 as const,gear:1 as const,aim:1 as const,...(n>1?{party:1 as const,bond:1 as const,groupCurve:1 as const}:{})});
const make=(n=1,contract:ContractId='fortifier')=>new Game(913,'warrior',undefined,{difficulty:'normal',...(n>1?{coop:['warrior','mage','niva'].slice(0,n)}:{}),expedition:exp(contract,n)});
const setup=(g:Game,p=0)=>{g.view(p);g.nextWaveIn=1e8;g.w.x[g.heroId]=6;g.w.y[g.heroId]=0;g.gold=100000;g.refreshGrid();for(const id of [...['boots','dagger','tunic'],...(g.playerCount===1?['iron_helm','leather_armor','hood']:[])])expect(g.buy(id,true)).toBe(true);};
function cmd(g:Game,c:Command){g.push(c);g.step();}
afterEach(()=>clearSave(true));
it('requires explicit activation, waits for six solo gear items and wave 4, buys real towers at normal price, preserves repairs, releases reserve',()=>{
 const g=make();setup(g);g.wave=3;cmd(g,{t:'autoBuilder',on:true});
 expect(g.autoBuilderOwner).toBe(0);expect(g.towersAlive()).toBe(0);expect(g.autoBuilderReserve()).toBe(0);
 g.wave=4;g.hero.items.pop();g.step();expect(g.towersAlive()).toBe(0);expect(g.autoBuilderReserve()).toBe(0);
 expect(g.buy('hood',true)).toBe(true);
 const price=g.towerPrice()!,repair=g.bastionPrice('repair')!;g.gold=price+repair-1;
 g.step();expect(g.towersAlive()).toBe(0);expect(g.gearReserve(0)).toBe(price+repair);
 expect(g.expeditionGearQuote('balanced',0).choice).toBe(null);
 g.gold=price+repair;g.step();expect(g.towersAlive()).toBe(1);expect(g.gold).toBe(repair);
 expect(g.towerKind.get(g.towerIds[0])).toBe('ice');expect(g.events.find(e=>e.t==='autoBuilt')).toMatchObject({kind:'ice',cost:price});
 const next=g.towerPrice()!;expect(g.autoBuilderReserve()).toBe(next);
 g.gold=next+repair;g.run(Math.ceil(1/g.dt)+1);
 expect(g.towerKind.get(g.towerIds[1])).toBe('fire');expect(g.gold).toBe(repair);
 const upgrade=g.towerUpPrice()!;g.gold=upgrade+repair;
 g.run(Math.ceil(1/g.dt)+1);expect(g.towerLevel).toBe(1);expect(g.gold).toBe(repair);expect(g.builderComplete).toBe(true);
 expect(g.autoBuilderOwner).toBe(null);expect(g.autoBuilderReserve()).toBe(0);expect(g.gearReserve(0)).toBe(0);
});
it('shared volunteer is exclusive, cannot be cancelled by a teammate; no remote buying; manual purchases update plan',()=>{
 const g=make(2);setup(g,0);setup(g,1);g.wave=3;
 g.view(0);g.w.x[g.heroId]=30;g.w.y[g.heroId]=20;g.refreshGrid();
 cmd(g,{t:'autoBuilder',on:true,p:0});expect(g.autoBuilderOwner).toBe(null);
 cmd(g,{t:'autoBuilder',on:true,p:1});expect(g.autoBuilderOwner).toBe(1);
 g.view(0);expect(g.autoBuilderReserve()).toBe(0);
 g.view(1);const firstGold=g.gold;expect(g.towersAlive()).toBe(1);
 cmd(g,{t:'autoBuilder',on:false,p:0});expect(g.autoBuilderOwner).toBe(1);
 g.view(1);g.w.x[g.heroId]=30;g.w.y[g.heroId]=20;g.refreshGrid();g.run(30);expect(g.gold).toBe(firstGold);expect(g.towersAlive()).toBe(1);
 g.view(0);g.w.x[g.heroId]=6;g.w.y[g.heroId]=0;g.refreshGrid();cmd(g,{t:'tower',kind:'poison',plaza:true,p:0});
 expect(g.builderPlan()?.kind).toBe('upgrade');
 cmd(g,{t:'towerUp',plaza:true,p:0});expect(g.builderComplete).toBe(true);expect(g.autoBuilderOwner).toBe(null);
});
it('full duplicate tower slots block fund, dead builder cannot spend, other contracts and legacy saves unaffected',()=>{
 const g=make();setup(g);g.wave=4;
 for(let i=0;i<4;i++)cmd(g,{t:'tower',kind:'arrow',plaza:true});
 expect(g.builderPlan()).toBe(null);cmd(g,{t:'autoBuilder',on:true});expect(g.autoBuilderReserve()).toBe(0);
 g.damage(g.towerIds[0],1e9,-1);g.damage(g.heroId,1e9,-1);const money=g.gold;g.step();expect(g.gold).toBe(money);
 const a=make(1,'arsenal'),b=make(1,'arsenal');setup(a);setup(b);a.wave=b.wave=3;cmd(a,{t:'autoBuilder',on:true});b.step();
 expect(a.autoBuilderOwner).toBe(null);expect(a.stateHash()).toBe(b.stateHash());
});
it('command save replays active volunteer and old runs remain off',async()=>{
 const meta={seed:913,hero:'warrior',difficulty:'normal',endless:false,waves:10,expedition:exp()};
 const g=new Game(meta.seed,meta.hero,undefined,meta);track(g,meta);g.push({t:'autoBuilder',on:true});g.push({t:'autoGear',config:{style:'balanced',reserve:1}});g.push({t:'callWave'});g.run(120);persist(true);
 expect(g.autoBuilderOwner).toBe(0);const r=await resume(()=>{},true);expect(r?.autoBuilderOwner).toBe(0);expect(r?.stateHash()).toBe(g.stateHash());expect(r?.builderStatus()).toEqual(g.builderStatus());
});
it('two actual co-op locksteps serialize simultaneous volunteer requests and synchronized spending',()=>{
 const ids=['a','b'],games=[make(2),make(2)],states=ids.map(()=>({} as Record<string,unknown>));
 const start:Start={rules:34,gid:'autobuilder-lock',seed:913,diff:'normal',endless:false,players:ids,heroes:['warrior','mage'],expedition:games[0].expedition};
 const peers=(me:number):NetPeer[]=>ids.map((id,i)=>({id,me:i===me,state:states[i]}));
 for(const g of games){setup(g,0);setup(g,1);g.wave=3;}
 const ls=games.map((g,i)=>new Lockstep(g,start,i,{kind:'local',me:ids[i],connected:()=>true,diag:()=>'',set:patch=>Object.assign(states[i],structuredClone(patch)),onPeers:()=>{},peers:()=>peers(i)} as Transport));
 for(const l of ls)l.send({t:'autoBuilder',on:true});
 for(let n=0;n<180;n++){for(const l of ls)l.publish();for(let i=0;i<2;i++)ls[i].receive(peers(i));for(let i=0;i<2;i++)if(games[i].tick<ls[i].limit()){ls[i].feed();games[i].step();games[i].view(i);ls[i].stepped();}}
 expect(games.every(g=>g.builderComplete)).toBe(true);expect(games.every(g=>g.autoBuilderOwner===null)).toBe(true);expect(games[0].stateHash()).toBe(games[1].stateHash());expect(ls.every(l=>!l.desync)).toBe(true);
});
it('manual next objective re-quotes on each command, never repeats a stale type, keeps a repair fund, and costs nothing after completion',()=>{
 const g=make(2);setup(g,0);setup(g,1);g.wave=1;g.view(0);
 const repairs=g.bastionPrice('repair')!,price=g.towerPrice()!;
 g.gold=price+repairs-1;cmd(g,{t:'builderNext',p:0});expect(g.towersAlive()).toBe(0);expect(g.gold).toBe(price+repairs-1);
 g.gold=10000;g.push({t:'builderNext',p:0});g.push({t:'builderNext',p:1});g.step();
 expect(g.towersAlive()).toBe(2);expect(new Set(g.towerIds.map(id=>g.towerKind.get(id))).size).toBe(2);
 cmd(g,{t:'builderNext',p:1});expect(g.builderComplete).toBe(true);const gold=g.gold;
 cmd(g,{t:'builderNext',p:1});expect(g.gold).toBe(gold);expect(g.towerLevel).toBe(1);
});
