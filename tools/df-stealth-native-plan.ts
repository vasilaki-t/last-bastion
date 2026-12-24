// Recreated native QA plan generator. Run via esbuild --bundle --platform=node --format=esm, then node output.mjs fixture.json plans.json.
import fs from 'node:fs';
import {flReadDeadForest} from '../packages/core/src/forgottenDeadForestCombat';
import {createDfStealth,dfStealthWalkable,dfStealthDetected,DF_STEALTH_KEEPER,DF_STEALTH_SHRINE,DF_STEALTH_ROUTES,type DfStealthAction,type DfStealthRoute} from '../packages/core/src/forgottenDeadForestStealth';
const [fixture,out]=process.argv.slice(2);if(!fixture||!out)throw Error('Expected fixture and output paths');
const raw=JSON.parse(fs.readFileSync(fixture,'utf8')),host=flReadDeadForest(raw.active.regions.deadforest)!;host.hero={...DF_STEALTH_KEEPER};
const actions:DfStealthAction[]=[{kind:'move',dx:1,dy:0},{kind:'move',dx:-1,dy:0},{kind:'move',dx:0,dy:1},{kind:'move',dx:0,dy:-1},{kind:'wait'}];
const gates=new Set(['crypt','ent'] as const);
function solve(route:DfStealthRoute,catchWanted=false){
 const q=[{p:DF_STEALTH_KEEPER,turn:0,marked:false,path:[] as DfStealthAction[]}],seen=new Set(['21,17:0:false']);
 for(let i=0;i<q.length;i++){const z=q[i];for(const a of actions){const p=a.kind==='wait'?z.p:{x:z.p.x+a.dx,y:z.p.y+a.dy};if(!dfStealthWalkable(gates,route,p))continue;const caught=dfStealthDetected(p,z.turn),path=[...z.path,a];if(caught){if(catchWanted)return path;continue;}const marked=z.marked||p.x===DF_STEALTH_SHRINE.x&&p.y===DF_STEALTH_SHRINE.y;
 if(marked&&p.x===DF_STEALTH_KEEPER.x&&p.y===DF_STEALTH_KEEPER.y&&!catchWanted)return path;const key=p.x+','+p.y+':'+((z.turn+1)%4)+':'+marked;if(seen.has(key))continue;seen.add(key);q.push({p,turn:z.turn+1,marked,path});}}
 throw Error('No route '+route);
}
const routes=Object.fromEntries(DF_STEALTH_ROUTES.map(route=>[route,solve(route)])),caught=solve('west',true);
for(const route of DF_STEALTH_ROUTES){const run=createDfStealth(host,route)!;for(const a of routes[route])if(!run.step(a))throw Error('Invalid action');if(run.snapshot().status!=='won')throw Error('Unproven route');}
fs.writeFileSync(out,JSON.stringify({routes,caught}));
console.log(JSON.stringify({routeLengths:Object.fromEntries(DF_STEALTH_ROUTES.map(route=>[route,routes[route].length])),caught:caught.length}));
