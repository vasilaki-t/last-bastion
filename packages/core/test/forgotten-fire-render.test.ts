import assert from 'node:assert/strict';
import {it} from 'vitest';
import {FIRE_LANDS_ART} from '../../debug-view/src/forgottenFireLandsArt';
import {FIRE_LANDS_MAP as M} from '../src/forgottenFireLandsMap';
import {flFireMissionGoal,flFireMissionPlan,flFireApplyMission,flFireMissionGates,type FireMissionState} from '../src/forgottenFireLandsMissions';
import {fireGoalLabel,fireHudModel,fireLegendaryDisplay} from '../../debug-view/src/forgottenFireHud';
import {FIRE_MOB_ART,fireRegionTileDecor,fireTerrainSprite,fireObjectSprite,fireSiteSprite,paintFireDeck} from '../../debug-view/src/forgottenFireRenderData';
it('actual Fire HUD, immutable mission projection, exact map and distinct art',()=>{
const en=(_r:string,e:string)=>e,ru=(r:string,_e:string)=>r;
for(const f of [en,ru]){for(const o of M.objects)assert(fireGoalLabel({kind:'object',id:o.id},f)?.includes(f(o.name,o.en)));for(const o of M.sites)assert(fireGoalLabel({kind:'site',id:o.id},f)?.includes(f(o.name,o.en)));for(const m of M.spawns)assert(fireGoalLabel({kind:'mob',id:m.id},f));}
let bridges=0,links=0;
for(let y=0;y<M.height;y++)for(let x=0;x<M.width;x++){const p={x,y},d=fireRegionTileDecor(p,new Set());assert.deepEqual(d.bridge,M.bridgeLinks(p));assert.equal(!!fireTerrainSprite(p),M.trunk(p));if(d.bridge.length){bridges++;links+=d.bridge.length;const calls:number[][]=[];paintFireDeck({fillStyle:'',fillRect:(...a:number[])=>calls.push(a)},{x:0,y:0,w:20,h:20},d.bridge,true);assert.equal(calls.length,1+d.bridge.length);for(const [x,y,w,h] of calls)assert(x>=0&&y>=0&&x+w<=20&&y+h<=20);}}
assert.equal(bridges,48);assert.equal(links,141);assert.equal(new Set(M.spawns.map(m=>FIRE_MOB_ART[m.species].art)).size,8);for(const m of M.spawns)assert(FIRE_LANDS_ART[FIRE_MOB_ART[m.species].art]?.startsWith('data:image/webp;base64,'));
assert.equal(fireObjectSprite('fire:secretChest',new Set()),null);assert(fireObjectSprite('fire:secretChest',new Set(['vault'])));assert.equal(fireObjectSprite('fire:wood1',new Set(),true),null);for(const o of M.objects){const art=fireObjectSprite(o.id,new Set(['vault','demon']));assert(art&&FIRE_LANDS_ART[art.art],o.id);}const forge=fireSiteSprite('fire:infernalForge');assert(forge&&FIRE_LANDS_ART[forge.art]);assert.equal(fireSiteSprite('fire:westBridge'),null);
const s:FireMissionState={hero:{...M.home},stage:0,claimed:[],kills:Object.fromEntries(M.spawns.map(m=>[m.species,0])),mobs:M.spawns.map(m=>({id:m.id,hp:100}))};const reward={gold:0,xp:0,crystals:0,souls:0};
function model(side=false,completed=false){const before=JSON.stringify(s),v=fireHudModel(s,{active:true,completed,side},en);assert.equal(JSON.stringify(s),before);return v;}
function act(key:string){const id='fire:'+key as `fire:${string}`,o=[...M.objects,...M.sites].find(x=>x.id===id)!;const g=flFireMissionGates(s);s.hero=[o.p,...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:o.p.x+x,y:o.p.y+y}))].find(p=>M.walkable(p,g))!;assert(flFireApplyMission(s,reward,id),key);}
assert(!fireHudModel(s,{active:false,completed:false,side:false},en).enabled);assert.equal(model().detail,'Speak to: Forge keeper');
act('keeper');act('ashCamp');act('lostSmith');assert.equal(model().detail,'Report to: Forge keeper');act('keeper');assert.equal(model().detail,'Inspect: Magma crossing · Sparks 0/3');assert.equal(model(true).goal?.id,'fire:vaultRuins');
act('magmaCrossing');act('ember3');assert(model().detail.endsWith('Sparks 1/3'));act('ember1');act('ember2');assert.equal(model().detail,'Report to: Forge keeper · Sparks 3/3');act('keeper');
act('infernalForge');act('forgeSeal');act('summitGate');assert.equal(model().detail,'Defeat: Forge guardian');s.kills.forgeGuardian=1;(s.mobs as {id:string;hp:number}[]).find(m=>m.id==='fire:guardian')!.hp=0;act('keeper');act('bossGate');assert.equal(model().detail,'Defeat: Demon Lord');s.kills.demonLord=1;(s.mobs as {id:string;hp:number}[]).find(m=>m.id==='fire:demonLord')!.hp=0;assert.equal(model().detail,'Report to: Forge keeper');
const keeper=M.objects.find(o=>o.id==='fire:keeper')!;s.hero=keeper.p;assert.equal(flFireMissionPlan(s,'fire:keeper')?.legendaryMilestone,true);assert(!flFireApplyMission(s,reward,'fire:keeper'));assert.equal(s.stage,4);assert(!fireLegendaryDisplay([],false,en).owned);assert(!fireLegendaryDisplay(['emberMantle'],false,en).owned);const card=fireLegendaryDisplay(['emberMantle'],true,en);assert(card.owned);assert.equal(card.bonus,'Armor +3 · Regeneration +2');
s.stage=5;assert(!model(false,false).enabled);assert(model(false,true).detail.includes('Legendary reward'));assert(M.ready===false);console.log('PASS 48 bridge cells/141 arms, 8 species, actual RU/EN goals and 3 distinct sparks, optional vault, no premature legendary claim, immutable HUD');

});
