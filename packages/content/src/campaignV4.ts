import type {Ability,DifficultyDef,EffectDef,HeroDef} from './index';
type Edit=(h:HeroDef)=>void;
const ability=(h:HeroDef,k:Ability['key'])=>h.abilities.find(a=>a.key===k)!;
const effect=(h:HeroDef,k:Ability['key'],type:EffectDef['type'])=>ability(h,k).effects!.find(e=>e.type===type)!;
const scale=(v:number[]|undefined,k:number)=>v?.map(n=>Math.round(n*k*100)/100);
const ranks=(base:number,step:number,n=10)=>Array.from({length:n},(_,i)=>base+i*step);
const ramp=(v:number[]|undefined,a:number,b:number)=>v?.map((n,i)=>Math.round(n*(a+(b-a)*i/Math.max(1,v.length-1))*100)/100);
const damage=(h:HeroDef,k:Ability['key'],a:number,b=a)=>{const x=ability(h,k);x.damage=ramp(x.damage,a,b);};
const cooldown=(h:HeroDef,k:Ability['key'],m:number)=>{const x=ability(h,k);x.cooldown=scale(x.cooldown,m);};
// A separate revision, never mutate or replace the active historical v3 dictionary.
const changes:Record<string,Edit> = {
 vera(h){
  h.baseHp+=45;h.growth.str+=.28;h.baseArmor+=2;h.cleave={radius:3.3,share:.68};
  damage(h,'Q',1.12,1.28);effect(h,'Q','dash').width=3.1;cooldown(h,'Q',.9);
  const w=ability(h,'W');for(const e of w.effects??[])if(e.radius)e.radius=5.1;
  effect(h,'W','damage_area').amount=ranks(135,47);effect(h,'W','shield').amount=ranks(205,58);
  w.effects!.push({type:'heal_self',amount:ranks(80,26)});w.botRadius=5.1;cooldown(h,'W',.88);
  const e=ability(h,'E');e.passiveMods=e.passiveMods?.map((m,i)=>({...m,armor:(m.armor??0)+.5*(i+1),attackSpeed:(m.attackSpeed??0)+.008*(i+1)}));
  damage(h,'R',1.12,1.25);effect(h,'R','dash').width=4.2;effect(h,'R','slow_area').radius=5;cooldown(h,'R',.9);
 },
 roma(h){
  h.baseMana+=35;h.cleave={radius:3.6,share:.72};
  const q=effect(h,'Q','hook');q.width=1.45;damage(h,'Q',1.08,1.18);
  ability(h,'Q').mana=ability(h,'Q').mana?.map(()=>58);
  damage(h,'W',1.16,1.42);cooldown(h,'W',.85);
  for(const e of ability(h,'W').effects??[])if(e.radius)e.radius=5.1;
  ability(h,'W').botRadius=5.1;
  ability(h,'W').effects!.push({type:'shield',duration:3,amount:ranks(100,36)});
  const r=effect(h,'R','zone');r.radius=6.7;r.duration=5;damage(h,'R',1.08,1.2);cooldown(h,'R',.88);
 },
 stoneguard(h){
  h.baseMana+=25;h.cleave={radius:3.5,share:.68};
  damage(h,'Q',1.12,1.36);for(const e of ability(h,'Q').effects??[])if(e.radius)e.radius=5;
  ability(h,'Q').botRadius=5;cooldown(h,'Q',.88);
  ability(h,'W').effects!.push({type:'damage_area',radius:4.5,amount:ranks(75,32)},{type:'shield',duration:5,amount:ranks(125,48)});
  cooldown(h,'W',.82);const g=effect(h,'E','summon');g.duration=24;g.dmg=scale(g.dmg as number[],1.22);g.hp=scale(g.hp as number[],1.15);
  const r=effect(h,'R','zone');r.radius=8;r.duration=6;damage(h,'R',1.1,1.26);cooldown(h,'R',.85);
 },
 niva(h){
  h.baseHp+=60;h.baseArmor+=2;h.growth.str+=.3;
  const p=ability(h,'E');p.passiveMods=p.passiveMods?.map((m,i)=>({...m,armor:(m.armor??0)+.7*(i+1),spellVamp:(m.spellVamp??0)+.009*(i+1)}));
  damage(h,'Q',1.08,1.27);cooldown(h,'Q',.93);
  const z=effect(h,'W','zone');z.amount=ranks(53,28);z.radius=6;z.duration=7;
  ability(h,'W').botRadius=6;ability(h,'W').effects!.push({type:'heal_bastion',amount:ranks(175,75)},{type:'shield',duration:4,amount:ranks(90,40)});
  damage(h,'R',1.13,1.28);effect(h,'R','zone').radius=7;cooldown(h,'R',.85);
 },
 shaman(h){
  h.baseHp+=80;h.baseMana+=20;h.baseArmor+=3;h.growth.str+=.33;
  damage(h,'Q',1.12,1.38);const q=effect(h,'Q','chain');q.radius=7;q.count=[5,5,6,6,7,7,8,8,9,10];
  const w=effect(h,'W','zone');w.healAllies=true;w.amount=ranks(35,15);w.perSecond=true;
  ability(h,'W').effects!.push({type:'heal_bastion',amount:ranks(175,75)},{type:'heal_self',amount:ranks(100,48)},{type:'shield',duration:4,amount:ranks(110,40)});ability(h,'W').botUse='aoe';ability(h,'W').botRadius=6;cooldown(h,'W',.85);
  const e=effect(h,'E','summon');e.dmg=scale(e.dmg as number[],1.18);
  damage(h,'R',1.15,1.35);const storm=effect(h,'R','zone');storm.radius=7.2;storm.slow=.32;storm.slowDuration=1;cooldown(h,'R',.85);
 },
 ravna(h){
  h.cleave={radius:3.5,share:.66};damage(h,'Q',1.08,1.22);
  for(const e of ability(h,'Q').effects??[])if(e.radius)e.radius=4.9;
  ability(h,'Q').botRadius=4.9;cooldown(h,'Q',.9);
  effect(h,'W','damage_area').radius=4.6;effect(h,'W','damage_area').amount=ranks(105,36);
  effect(h,'W','heal_bastion').amount=ranks(150,67);ability(h,'W').botUse='target';ability(h,'W').botRadius=4.6;cooldown(h,'W',.85);
  damage(h,'R',1.15,1.28);effect(h,'R','zone').radius=6.5;effect(h,'R','zone').duration=5.5;cooldown(h,'R',.85);
 },
 mirra(h){
  h.baseHp+=55;h.baseArmor+=2;h.growth.str+=.28;
  const p=ability(h,'E');p.passiveMods=p.passiveMods?.map((m,i)=>({...m,spellVamp:(m.spellVamp??0)+.009*(i+1)}));
  damage(h,'Q',1.12,1.27);const q=effect(h,'Q','chain');q.radius=6;q.count=[5,5,5,6,6,6,7,7,7,8];
  damage(h,'W',1.1,1.32);const w=effect(h,'W','zone');w.radius=6.1;w.duration=5.5;ability(h,'W').effects!.push({type:'shield',duration:3.5,amount:ranks(100,40)});cooldown(h,'W',.9);
  damage(h,'R',1.15,1.3);const r=effect(h,'R','delayed');r.delay=.85;for(const e of r.effects??[])if(e.radius)e.radius=6.2;cooldown(h,'R',.87);
 },
 druid(h){
  damage(h,'Q',1.2,1.36);for(const e of ability(h,'Q').effects??[])if(e.radius)e.radius=4.5;cooldown(h,'Q',.84);
  damage(h,'W',1.2,1.45);const w=effect(h,'W','zone');w.radius=5.3;w.duration=6;cooldown(h,'W',.88);
  ability(h,'E').effects!.push({type:'heal_self',amount:ranks(110,50)});cooldown(h,'E',.88);
  const r=effect(h,'R','summon');r.count=[2,2,3,3,3];r.dmg=scale(r.dmg as number[],1.25);r.hp=scale(r.hp as number[],1.2);cooldown(h,'R',.85);
 }
};
export const CAMPAIGN_V4_HERO_IDS=Object.keys(changes);
export function campaignV4Heroes(base:Record<string,HeroDef>):Record<string,HeroDef>{
 return Object.fromEntries(Object.entries(base).map(([id,h])=>{
   if(!Object.hasOwn(changes,id))return [id,h];
   const copy=JSON.parse(JSON.stringify(h)) as HeroDef;changes[id](copy);return [id,copy];
 }));
}

// Fixed progressive pressure; the first 30% is identical to the previous campaign.
export const CAMPAIGN_V4_PEAK:Record<string,readonly [number,number]>={
  easy:[3.42,2.53],normal:[4.20,3.28],hard:[4.95,3.90],hell:[6.15,4.55]
};
export function campaignV4Pressure(base:DifficultyDef,id:string,localWave:number,waves:number):{enemyHp:number;enemyDmg:number}{
 const peak=CAMPAIGN_V4_PEAK[id];if(!peak)return {enemyHp:base.enemyHp,enemyDmg:base.enemyDmg};
 const length=Math.max(0,Math.min(1,(waves-10)/40));
 const p=Math.max(0,Math.min(1,(localWave/Math.max(1,waves)-.30)/.70))*length;
 return {enemyHp:base.enemyHp+(peak[0]-base.enemyHp)*p,enemyDmg:base.enemyDmg+(peak[1]-base.enemyDmg)*p};
}

// V5 is a new fixed SOLO curve only; V4 and its historical scores stay unchanged.
export const CAMPAIGN_V5_PEAK:Record<string,readonly [number,number]>={easy:[2.50,1.85],normal:[3.35,2.55],hard:[3.82,3.00],hell:[5.3,4.0]};
export function campaignV5Pressure(base:DifficultyDef,id:string,localWave:number,waves:number):{enemyHp:number;enemyDmg:number}{
 const peak=CAMPAIGN_V5_PEAK[id];if(!peak)return {enemyHp:base.enemyHp,enemyDmg:base.enemyDmg};
 const length=Math.max(0,Math.min(1,(waves-10)/40));
 const p=Math.max(0,Math.min(1,(localWave/Math.max(1,waves)-.30)/.70))*length;
 return {enemyHp:base.enemyHp+(peak[0]-base.enemyHp)*p,enemyDmg:base.enemyDmg+(peak[1]-base.enemyDmg)*p};
}

// Fixed SOLO V6 calibration: modern nine-item reference, unchanged V5 Easy.
export const CAMPAIGN_V6_PEAK:Record<string,readonly [number,number]>={easy:[2.50,1.85],normal:[4.10,3.15],hard:[4.45,3.55],hell:[6.05,4.50]};
export function campaignV6Pressure(base:DifficultyDef,id:string,localWave:number,waves:number):{enemyHp:number;enemyDmg:number}{
 const peak=CAMPAIGN_V6_PEAK[id];if(!peak)return {enemyHp:base.enemyHp,enemyDmg:base.enemyDmg};
 const length=Math.max(0,Math.min(1,(waves-10)/40));
 const p=Math.max(0,Math.min(1,(localWave/Math.max(1,waves)-.30)/.70))*length;
 return {enemyHp:base.enemyHp+(peak[0]-base.enemyHp)*p,enemyDmg:base.enemyDmg+(peak[1]-base.enemyDmg)*p};
}
