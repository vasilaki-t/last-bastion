import type { Ability, EffectDef, HeroDef } from './index';
type Edit=(h:HeroDef)=>void;
const ability=(h:HeroDef,k:Ability['key'])=>h.abilities.find(a=>a.key===k)!;
const effect=(h:HeroDef,k:Ability['key'],type:EffectDef['type'])=>ability(h,k).effects!.find(e=>e.type===type)!;
const scale=(v:number[]|undefined,k:number)=>v?.map(n=>Math.round(n*k*100)/100);
const ranks=(base:number,step:number)=>Array.from({length:10},(_,i)=>base+i*step);
const cost=(h:HeroDef,k:Ability['key'],seconds:number,mana:number)=>{
 const a=ability(h,k);a.cooldown=a.cooldown?.map(()=>seconds);a.mana=a.mana?.map(()=>mana);
};
const damage=(h:HeroDef,k:Ability['key'],factor:number)=>{const a=ability(h,k);a.damage=scale(a.damage,factor);};

/** Role-specific support for weaker campaign heroes. Kept independent from Arena and expeditions. */
const changes:Record<string,Edit>={
 ravna(h){
  h.baseHp+=45;h.baseMana+=15;h.cleave={radius:3,share:.58};
  damage(h,'Q',1.35);cost(h,'Q',8,54);effect(h,'Q','damage_area').radius=4.3;effect(h,'Q','slow_area').radius=4.3;ability(h,'Q').botRadius=4.3;
  cost(h,'W',11,55);ability(h,'W').effects!.push({type:'damage_area',radius:3.8,amount:ranks(85,24)},{type:'heal_bastion',amount:ranks(100,33)});
  damage(h,'R',1.22);ability(h,'R').cooldown=scale(ability(h,'R').cooldown,.85);effect(h,'R','zone').radius=5.5;
 },
 mirra(h){
  h.baseHp+=42;h.baseMana+=26;damage(h,'Q',1.28);cost(h,'Q',6.5,60);const q=effect(h,'Q','chain');q.count=[4,4,4,5,5,5,6,6,6,6];q.radius=5.4;
  cost(h,'W',13,68);damage(h,'W',1.15);const w=effect(h,'W','zone');w.duration=4.5;w.radius=5.5;
  damage(h,'R',1.12);ability(h,'R').cooldown=scale(ability(h,'R').cooldown,.83);
 },
 vera(h){
  h.baseHp+=42;h.baseDamage+=4;h.baseArmor+=1;h.cleave={radius:2.8,share:.58};damage(h,'Q',1.35);cost(h,'Q',7,48);effect(h,'Q','dash').width=2.6;ability(h,'Q').effects!.push({type:'shield',duration:3,amount:ranks(70,22)});
  cost(h,'W',10,48);ability(h,'W').effects!.push({type:'damage_area',radius:4,amount:ranks(110,30)},{type:'slow_area',radius:4,amount:.28,duration:2},{type:'buff',duration:4,damageMult:ranks(.20,.02),attackSpeed:.22});
  damage(h,'R',1.23);ability(h,'R').cooldown=scale(ability(h,'R').cooldown,.88);
 },
 sokol(h){
  h.baseHp+=24;damage(h,'Q',1.23);cost(h,'Q',7,46);effect(h,'Q','projectiles').hitRadius=.82;
  cost(h,'W',10,42);effect(h,'W','blink').distance=5.5;
  const e=ability(h,'E');e.ricochetBounces=[2,2,2,2,2,2,3,3,3,3];e.ricochetShare=[.36,.39,.42,.45,.48,.51,.54,.57,.60,.63];
  damage(h,'R',1.18);effect(h,'R','zone').radius=5.5;
 },
 niva(h){
  h.baseMana+=24;h.baseHp+=28;damage(h,'Q',1.22);cost(h,'Q',6.8,53);
  for(const a of ability(h,'Q').effects??[])if(a.radius)a.radius=5;
  cost(h,'W',13,57);const zone=effect(h,'W','zone');zone.radius=5.2;zone.amount=ranks(38,16);zone.perSecond=true;
  damage(h,'R',1.18);ability(h,'R').cooldown=scale(ability(h,'R').cooldown,.87);effect(h,'R','zone').radius=6.3;
 },
};
export const CAMPAIGN_TUNED_IDS=Object.keys(changes);
export function tunedCampaignHeroes(base:Record<string,HeroDef>):Record<string,HeroDef>{
 return Object.fromEntries(Object.entries(base).map(([id,h])=>{
  if(!Object.hasOwn(changes,id))return [id,h];
  const copy=JSON.parse(JSON.stringify(h)) as HeroDef;changes[id](copy);return [id,copy];
 }));
}
