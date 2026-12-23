import type {FifthBattle} from './fifthStrike';

export type StoryControl = 'healer'|'intercept'|'guard'|'siege'|'escort';
type Point={x:number;y:number};
type Ref={id:number;gen:number};
export type StoryAction =
  | {kind:'attack'|'catapult'|'boss'|'support';target:Ref}
  | {kind:'approach'|'rescue'|'road';point:Point}
  | {kind:'ambush';target:Ref;point:Point}
  | {kind:'wagon';leg:number;point:Point};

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
    const point=b.defenseWarning??b.passWarning;
    if(point)return {kind:'road',point:{x:point.x,y:point.y}};
    const target=b.firstDefenseTarget??b.passTarget;
    if(!target)return null;
    const boss=b.boss&&b.alive(b.boss)?b.boss:null;
    return {kind:b.defenseSiege?.id===target.id?'catapult':boss?.id===target.id?'boss':boss?'support':'attack',target:{...target}};
  }
  if(key==='escort'){
    const status=b.escortStatus;
    if(!status||status.state==='fallen')return null;
    const ambush=b.escortAmbushTarget;
    if(ambush)return ambush.distant?{kind:'ambush',target:{...ambush.target},point:{...ambush.point}}:
      {kind:'attack',target:{...ambush.target}};
    if(status.state==='ambush')return null;
    return status.far||status.distance>3?{kind:'wagon',leg:status.leg,point:{...b.wagon}}:null;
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
  if(a.kind==='wagon'&&b.kind==='wagon')return a.leg===b.leg;
  if('target' in a&&'target' in b)return a.target.id===b.target.id&&a.target.gen===b.target.gen;
  if('point' in a&&'point' in b)return a.point.x===b.point.x&&a.point.y===b.point.y;
  return false;
}
