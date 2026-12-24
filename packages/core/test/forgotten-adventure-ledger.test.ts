import {it,expect} from 'vitest';
import fs from 'node:fs';
import {flReadDeadForest} from '../src/forgottenDeadForestCombat';
import {createDfStealth,dfStealthWalkable,dfStealthDetected,DF_STEALTH_KEEPER,DF_STEALTH_SHRINE,DF_STEALTH_ROUTES,type DfStealthAction,type DfStealthRoute} from '../src/forgottenDeadForestStealth';
import {FL_ADVENTURE_LEDGER_KEY as key,parseAdventureLedger,readAdventureLedger,recordStealthWin,type AdventureWrite} from '../src/forgottenAdventureLedger';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8')),host=flReadDeadForest(fixture.active.regions.deadforest)!;host.hero={...DF_STEALTH_KEEPER};
const actions:DfStealthAction[]=[{kind:'move',dx:1,dy:0},{kind:'move',dx:-1,dy:0},{kind:'move',dx:0,dy:1},{kind:'move',dx:0,dy:-1},{kind:'wait'}];
function solve(route:DfStealthRoute,caught=false){const q=[{p:DF_STEALTH_KEEPER,t:0,marked:false,path:[] as DfStealthAction[]}],seen=new Set(['21,17:0:false']),gates=new Set(['crypt','ent'] as const);
 for(let i=0;i<q.length;i++){const z=q[i];for(const a of actions){const p=a.kind==='wait'?z.p:{x:z.p.x+a.dx,y:z.p.y+a.dy};if(!dfStealthWalkable(gates,route,p))continue;const path=[...z.path,a];if(dfStealthDetected(p,z.t)){if(caught)return path;continue;}const marked=z.marked||p.x===DF_STEALTH_SHRINE.x&&p.y===DF_STEALTH_SHRINE.y;if(marked&&p.x===DF_STEALTH_KEEPER.x&&p.y===DF_STEALTH_KEEPER.y&&!caught)return path;const k=p.x+','+p.y+':'+((z.t+1)%4)+':'+marked;if(!seen.has(k)){seen.add(k);q.push({p,t:z.t+1,marked,path});}}}throw Error('No route');}
it('actual deterministic terminal callback awards each route once, best only, no host or world key mutation',()=>{
 const before=structuredClone(host),data=new Map([['lb_forgotten_world_v2','primary'],['lb_forgotten_world_v2_backup','backup']]);let writes=0;
 const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{writes++;data.set(k,v);}};
 const results:AdventureWrite[]=[];const run=(route:DfStealthRoute,path:DfStealthAction[])=>{const r=createDfStealth(host,route,win=>results.push(recordStealthWin(store,win,true)))!;for(const a of path)expect(r.step(a)).toBe(true);expect(r.step({kind:'wait'})).toBe(false);return r;};
 expect(readAdventureLedger(store)).toMatchObject({ok:true,ledger:{v:1,stealth:{}}});
 const aborted=createDfStealth(host,'west',win=>results.push(recordStealthWin(store,win,true)))!;aborted.step({kind:'wait'});expect(writes).toBe(0);
 expect(run('west',solve('west',true)).snapshot().status).toBe('caught');expect(writes).toBe(0);
 const west=solve('west');expect(run('west',[{kind:'wait'},{kind:'wait'},{kind:'wait'},{kind:'wait'},...west]).snapshot().status).toBe('won');expect(writes).toBe(1);
 expect(run('west',west).snapshot().status).toBe('won');expect(writes).toBe(2);run('west',west);expect(writes).toBe(2);
 run('west',[{kind:'wait'},{kind:'wait'},{kind:'wait'},{kind:'wait'},...west]);expect(writes).toBe(2);
 for(const route of DF_STEALTH_ROUTES.slice(1))run(route,solve(route));
 expect(writes).toBe(4);expect(results).toEqual(['saved','saved','unchanged','unchanged','saved','saved']);
 expect(readAdventureLedger(store)).toMatchObject({ok:true,ledger:{v:1,stealth:{west:56,center:52,east:156}}});
 expect(data.get('lb_forgotten_world_v2')).toBe('primary');expect(data.get('lb_forgotten_world_v2_backup')).toBe('backup');expect(host).toEqual(before);
});
it('strict missing/old invalid schema, malformed values, unavailable and conflict never overwrite',()=>{
 for(const raw of ['','{}','{"v":2,"stealth":{}}','{"v":1,"stealth":{"west":0}}','{"v":1,"stealth":{"west":1.5}}','{"v":1,"stealth":{"west":1000001}}','{"v":1,"stealth":{"other":12}}','{"v":1,"stealth":[]}', '{"v":1,"stealth":{},"other":true}'])expect(parseAdventureLedger(raw)).toEqual({ok:false,reason:'invalid'});
 expect(parseAdventureLedger(null)).toMatchObject({ok:true,ledger:{v:1,stealth:{}}});
 let raw='{"v":2,"stealth":{"west":10}}',writes=0;
 const store={getItem:()=>raw,setItem:(_k:string,v:string)=>{writes++;raw=v;}};
 expect(recordStealthWin(store,{route:'west',turns:52},true)).toBe('invalid');expect(writes).toBe(0);
 expect(recordStealthWin(store,{route:'west',turns:52},false)).toBe('unavailable');expect(writes).toBe(0);
 expect(recordStealthWin({getItem:()=>null,setItem:()=>{throw Error('quota');}},{route:'west',turns:52},true)).toBe('unavailable');
 let reads=0;expect(recordStealthWin({getItem:()=>++reads===1?null:'{"v":1,"stealth":{"center":64}}',setItem:()=>{throw Error('unexpected write');}},{route:'west',turns:52},true)).toBe('conflict');
 expect(recordStealthWin({getItem:()=>null,setItem:()=>{}},{route:'west',turns:52},true)).toBe('unverified');
 expect(recordStealthWin(store,{route:'west',turns:Infinity},true)).toBe('invalid');expect(writes).toBe(0);
});
