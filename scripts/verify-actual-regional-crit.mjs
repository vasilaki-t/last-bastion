import fs from 'node:fs';import ts from 'typescript';import assert from 'node:assert/strict';const urls=new Map();
function mod(n){if(urls.has(n))return urls.get(n);let c=ts.transpileModule(fs.readFileSync('packages/core/src/'+n+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const d of new Set([...c.matchAll(/(?:from\s+|import\s*)['"]\.\/([^'"]+)['"]/g)].map(x=>x[1])))c=c.replaceAll("'./"+d+"'",JSON.stringify(mod(d))).replaceAll('"./'+d+'"',JSON.stringify(mod(d)));const u='data:text/javascript;base64,'+Buffer.from(c).toString('base64');urls.set(n,u);return u;}
const g=await import(mod('forgottenLands')),geo=await import(mod('forgottenRegionalCombat')),ws=await import(mod('forgottenWorldSave')),cw=await import(mod('forgottenChaosWorld')),rw=await import(mod('forgottenRebirthWorld'));
const names=['DeadForest','CrystalMines','CursedMarsh','FrostMountains','FireLands','ChaosLands'],ids=['deadforest','crystal','marsh','winter','fire','chaos'],pfx=['Df','Cm','Marsh','Frost','Fire','Chaos'],boss=['ancientEnt','stoneTitan','necromancer','frostDragon','demonLord','chaosGod'],adapterNames=['FL_DF_COMBAT_ADAPTER','FL_CM_COMBAT_ADAPTER','FL_MARSH_COMBAT_ADAPTER','FL_FROST_COMBAT_ADAPTER','FL_FIRE_COMBAT_ADAPTER','FL_CHAOS_COMBAT_ADAPTER'];const cfg=[];
for(let i=0;i<names.length;i++){const api=await import(mod('forgotten'+names[i]+'Combat')),mission=await import(mod('forgotten'+names[i]+'Missions')),map=Object.values(await import(mod('forgotten'+names[i]+'Map'))).find(x=>x?.objects);cfg.push({api,mission,map,p:'fl'+pfx[i],id:ids[i],boss:boss[i],adapter:api[adapterNames[i]]});}

const weapons=Object.keys(g.FL_WEAPONS),phases=[0,1,2,3,4],speeds=[0,7,14,100];let cases=0,hitsTotal=0;
for(const c of cfg){
 const create=c.api['flCreate'+names[cfg.indexOf(c)]],step=c.api[c.p+'Step'];
 for(const id of weapons)for(const phase of phases)for(const speed of speeds){
  const s=create(),base=g.newForgottenLands(),h={...ws.flMigrateGreenSave(g.serializeForgottenLands(base)).hero,pet:null};
  const m=s.mobs[0],grid=c.api[c.p+'Grid'](s),p=m.p,d=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>grid.walkable({x:p.x+dx,y:p.y+dy}));assert(d,c.id);
  s.hero={x:p.x+d[0],y:p.y+d[1]};s.mobs=[m];m.hp=1e9;s.tick=phase;h.owned=['sword',...id==='sword'?[]:[id]];h.slots[0]=id;h.stats.critDamage=20;h.stats.regen=100;h.stats.armor=1000;h.stats.attackSpeed=speed;
  const normal=g.FL_WEAPONS[id].power+g.flLevel(h);let hits=0,crit=0;
  for(let i=0;i<1000&&hits<100;i++){const before=m.hp;if(c.id==='marsh')step(s,h,m.id,'0');else step(s,h,m.id,false,'0');const damage=before-m.hp;if(damage>0){hits++;if(damage>normal+.01)crit++;assert.equal(damage,normal+(hits%5===0?15:0),c.id+' '+id+' '+phase+' '+speed);}}
  assert.equal(hits,100);assert.equal(crit,20);cases++;hitsTotal+=hits;
 }
 console.log(c.id,'100 cases, all exactly 20/100 actual crit attacks across weapons/phase/speed');
}
console.log('6 actual regional engines',cases,'cases',hitsTotal,'hits, no phase lock');
