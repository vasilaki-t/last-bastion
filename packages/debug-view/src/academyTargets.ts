import {KIND,FLAG,type Game} from '@lb/core';
import {enemyPriority} from './enemyPriority';
export type AcademyTarget={id:number;gen:number;kind:'boss'|'healer'|'add'};
type Ref={id:number;gen:number};
export function liveAcademyTarget(g:Game,ref:Ref){return g.w.alive[ref.id]===1&&g.w.gen[ref.id]===ref.gen&&g.w.kind[ref.id]===KIND.enemy&&!(g.w.flags[ref.id]&FLAG.neutral);}
/** Real legal live enemies only; no damage, movement or automatic target changes. */
export function academyTargets(g:Game,ref:Ref|null|undefined):{boss:AcademyTarget|null;support:AcademyTarget|null}{
 const w=g.w,h=g.heroId,none={boss:null,support:null};
 if(!g.academy||g.state!=='playing'||!w.alive[h]||!ref||!liveAcademyTarget(g,ref))return none;
 const boss:AcademyTarget={...ref,kind:'boss'},heal=g.raidHealingStatus(ref.id);
 if(heal&&heal.remaining>0){const source=heal.sources.find(s=>liveAcademyTarget(g,s));if(source)return {boss,support:{id:source.id,gen:source.gen,kind:'healer'}};}
 let support:AcademyTarget|null=null,score=Infinity;
 for(let id=0;id<w.n;id++){
  if(id===ref.id||!liveAcademyTarget(g,{id,gen:w.gen[id]})||(w.flags[id]&FLAG.boss))continue;
  const role=enemyPriority(g.c.enemies[g.enemyTypes[w.type[id]]],g.enemyRegenAura(id)),kind=role==='healer'?'healer':'add';
  const cost=w.gap(h,id)-(kind==='healer'?100:0);
  if(cost<score){score=cost;support={id,gen:w.gen[id],kind};}
 }
 return {boss,support};
}
