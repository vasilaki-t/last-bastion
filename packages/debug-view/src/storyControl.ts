import type {FifthBattle} from './fifthStrike';

export type StoryControl = 'healer'|'intercept'|'guard'|'siege';
type Point={x:number;y:number};
type Ref={id:number;gen:number};
export type StoryAction =
  | {kind:'attack'|'catapult';target:Ref}
  | {kind:'approach'|'rescue'|'road';point:Point};

export function storyControlAction(b:FifthBattle,key:StoryControl):StoryAction|null {
  const g=b.g;
  if(b.result||!g.w.alive[g.heroId]||g.state!=='playing')return null;
  if(key==='healer'){
    const rescue=b.healerRescue;
    if(!rescue)return null;
    return rescue.target?{kind:'attack',target:{...rescue.target}}:
      {kind:rescue.remaining?'approach':'rescue',point:{...rescue.point}};
  }
  if(key==='intercept'){
    const point=b.defenseWarning;
    if(point)return {kind:'road',point:{x:point.x,y:point.y}};
    const target=b.firstDefenseTarget;
    if(!target)return null;
    return {kind:b.defenseSiege?.id===target.id?'catapult':'attack',target:{...target}};
  }
  if(key==='guard'){
    const target=b.openingGuard;
    return target?{kind:'attack',target:{...target}}:null;
  }
  const siege=b.defenseSiege;
  return siege?{kind:'catapult',target:{id:siege.id,gen:g.w.gen[siege.id]}}:null;
}

export function sameStoryAction(a:StoryAction|null,b:StoryAction|null):boolean {
  if(!a||!b||a.kind!==b.kind)return false;
  if('target' in a&&'target' in b)return a.target.id===b.target.id&&a.target.gen===b.target.gen;
  if('point' in a&&'point' in b)return a.point.x===b.point.x&&a.point.y===b.point.y;
  return false;
}
