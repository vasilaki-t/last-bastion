import {it,expect} from 'vitest';
import fs from 'node:fs';
import {DEAD_FOREST_MAP as map} from '../src/forgottenDeadForestMap';
import {flReadDeadForest,flCreateDeadForest} from '../src/forgottenDeadForestCombat';
import {createDfStealth,dfStealthAvailable,dfStealthWalkable,dfStealthDetected,dfStealthGuards,DF_STEALTH_KEEPER,DF_STEALTH_SHRINE,DF_STEALTH_ROUTES,DF_STEALTH_LOOPS,type DfStealthAction,type DfStealthRoute} from '../src/forgottenDeadForestStealth';
const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/natural-chaos-complete-v4-old.json',import.meta.url),'utf8')),host=flReadDeadForest(raw.active.regions.deadforest)!;
host.hero={...DF_STEALTH_KEEPER};
const actions:DfStealthAction[]=[{kind:'move',dx:1,dy:0},{kind:'move',dx:-1,dy:0},{kind:'move',dx:0,dy:1},{kind:'move',dx:0,dy:-1},{kind:'wait'}];
const gates=new Set(['crypt','ent'] as const);
function solve(route:DfStealthRoute,catchWanted=false){
 const q=[{p:DF_STEALTH_KEEPER,turn:0,marked:false,path:[] as DfStealthAction[]}],seen=new Set(['21,17:0:false']);
 for(let i=0;i<q.length;i++){const z=q[i];for(const a of actions){const p=a.kind==='wait'?z.p:{x:z.p.x+a.dx,y:z.p.y+a.dy};if(!dfStealthWalkable(gates,route,p))continue;const caught=dfStealthDetected(p,z.turn),path=[...z.path,a];if(caught){if(catchWanted)return path;continue;}const marked=z.marked||p.x===DF_STEALTH_SHRINE.x&&p.y===DF_STEALTH_SHRINE.y;
 if(marked&&p.x===DF_STEALTH_KEEPER.x&&p.y===DF_STEALTH_KEEPER.y&&!catchWanted)return path;const key=p.x+','+p.y+':'+((z.turn+1)%4)+':'+marked;if(seen.has(key))continue;seen.add(key);q.push({p,turn:z.turn+1,marked,path});}}
 throw Error('No route '+route);
}
it('all three private bridge routes are viable, no host/currency/persistence mutation, exact danger preview',()=>{
 expect(dfStealthAvailable(host)).toBe(true);const before=structuredClone(host),lengths:number[]=[];
 for(const route of DF_STEALTH_ROUTES){const run=createDfStealth(host,route)!;const path=solve(route);lengths.push(path.length);const bridges=new Set<number>();
 expect(run.step({kind:'move',dx:1,dy:1})).toBe(false);expect(run.snapshot().turn).toBe(0);
 for(const a of path){const s=run.snapshot(),p=a.kind==='wait'?s.hero:{x:s.hero.x+a.dx,y:s.hero.y+a.dy};expect(run.walkable(p)).toBe(true);expect(run.danger(p)).toBe(false);expect(run.step(a)).toBe(true);expect(run.snapshot().turn).toBe(s.turn+1);if(map.terrain(p)==='bridge')bridges.add(p.x);}
 expect(run.snapshot()).toMatchObject({status:'won',hero:DF_STEALTH_KEEPER,marked:true});expect(bridges.size).toBeGreaterThan(0);expect(run.step({kind:'wait'})).toBe(false);
 }
 console.log('Silent patrol route lengths',lengths);expect(lengths.every(n=>n>40&&n<180)).toBe(true);expect(host).toEqual(before);
});
it('caught on precisely previewed danger; blocked invalid turns unchanged; retry can win',()=>{
 const run=createDfStealth(host,'west')!;const path=solve('west',true);for(const a of path){const s=run.snapshot(),p=a.kind==='wait'?s.hero:{x:s.hero.x+a.dx,y:s.hero.y+a.dy};const danger=run.danger(p);expect(run.step(a)).toBe(true);expect(run.snapshot().status==='caught').toBe(danger);}
 expect(run.snapshot().status).toBe('caught');expect(run.danger(run.snapshot().hero)).toBe(true);const retry=createDfStealth(host,'west')!;expect(retry.snapshot().turn).toBe(0);
 expect(retry.step({kind:'move',dx:1,dy:0})).toBe(true); // Keeper to next road tile
 const v=retry.snapshot();expect(retry.step({kind:'move',dx:2,dy:0})).toBe(false);expect(retry.snapshot()).toEqual(v);
 for(const route of DF_STEALTH_ROUTES)for(const loop of DF_STEALTH_LOOPS)for(const p of loop)expect(dfStealthWalkable(gates,route,p)).toBe(true);
 for(let n=0;n<4;n++)for(const g of dfStealthGuards(n)){expect(dfStealthDetected(g.next,n)).toBe(true);expect(map.walkable(g.p,gates)).toBe(true);}
 expect(createDfStealth(flCreateDeadForest(),'west')).toBeNull();expect(createDfStealth({...host,raidActive:true},'west')).toBeNull();expect(createDfStealth({...host,hero:{x:1,y:1}},'west')).toBeNull();
});
