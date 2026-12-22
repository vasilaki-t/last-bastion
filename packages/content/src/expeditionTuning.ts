import type { Ability, EffectDef, HeroDef, LevelValue } from './index';
type Edit = (h: HeroDef) => void;
const arrayScale = (ns: number[] | undefined, factor: number) => ns?.map(n => Math.round(n*factor*100)/100);
const scale = (n:LevelValue|undefined, factor:number):LevelValue|undefined =>
  typeof n==='number'?Math.round(n*factor*100)/100:Array.isArray(n)?arrayScale(n,factor):n;
const skill = (h:HeroDef,k:Ability['key'])=>h.abilities.find(a=>a.key===k)!;
const effect = (h:HeroDef,k:Ability['key'],t:EffectDef['type'])=>skill(h,k).effects!.find(e=>e.type===t)!;

/** Per-hero tuning for the ten-wave PvE mode; campaign and Arena retain their own balance. */
const changes:Record<string,Edit> = {
  paladin(h) {
    const q=skill(h,'Q');q.damage=arrayScale(q.damage,.83);q.cooldown=arrayScale(q.cooldown,1.2);
    const guard=effect(h,'Q','shield');guard.amount=scale(guard.amount,.82);
    const w=skill(h,'W');w.damage=arrayScale(w.damage,.72);w.cooldown=arrayScale(w.cooldown,1.3);
    const intervention=effect(h,'R','heal_bastion');intervention.amount=scale(intervention.amount,.8);
  },
  lera(h) {
    const w=effect(h,'W','summon');w.duration=15;w.dmg=scale(w.dmg,.75);
    const r=effect(h,'R','summon');r.dmg=scale(r.dmg,.76);
    const q=skill(h,'Q');q.damage=arrayScale(q.damage,.69);
  },
  mirra(h) {
    const q=skill(h,'Q');q.cooldown=arrayScale(q.cooldown,.72);q.mana=arrayScale(q.mana,.8);q.damage=arrayScale(q.damage,1.25);
    const w=effect(h,'W','zone');w.duration=5;w.radius=5.6;
    const field=skill(h,'W');field.cooldown=arrayScale(field.cooldown,.85);
    const r=skill(h,'R');r.cooldown=arrayScale(r.cooldown,.72);r.damage=arrayScale(r.damage,1.22);
  },
  druid(h) {
    const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.15);
    const w=effect(h,'W','zone');w.radius=4.8;
    const r=effect(h,'R','summon');r.dmg=scale(r.dmg,1.23);r.hp=scale(r.hp,1.10);
  },
  shaman(h) {
    const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.14);
    const w=effect(h,'W','zone');w.heal=scale(w.heal,1.18);
    const e=effect(h,'E','summon');e.dmg=scale(e.dmg,1.18);
  },
  warrior(h) {
    if(h.cleave)h.cleave={radius:h.cleave.radius+.25,share:h.cleave.share+.06};
    const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.14);
    q.effects!.push({type:'shield',duration:3,amount:[110,150,190,230,270,310,350,390,430,470]});
  },
  lancer(h) {
    const w=skill(h,'W');w.damage=arrayScale(w.damage,1.18);
    effect(h,'W','damage_area').radius=4.4;
    effect(h,'W','slow_area').radius=4.4;
    const r=skill(h,'R');r.cooldown=arrayScale(r.cooldown,.87);
  },
  assassin(h) {
    if(h.cleave)h.cleave={radius:2.4,share:.48};
    h.baseHp+=50;
    const q=skill(h,'Q');q.cooldown=arrayScale(q.cooldown,.82);
    const r=effect(h,'R','summon');r.duration=14;r.hpShare=.63;
    const u=skill(h,'R');u.cooldown=arrayScale(u.cooldown,.82);
    skill(h,'Q').effects!.push({type:'shield',duration:3,amount:[70,95,120,145,170,195,220,245,270,295]});
  },
};
export function tunedExpeditionHeroes(base:Record<string,HeroDef>) {
  return Object.fromEntries(Object.entries(base).map(([id,hero])=>{
    const edit=Object.hasOwn(changes,id)?changes[id]:undefined;
    if(!edit) return [id,hero];
    const copy = JSON.parse(JSON.stringify(hero)) as HeroDef;
    edit(copy);
    return [id,copy];
  }));
}


/** New expeditions only: fragile ranged roles gain sustain instead of
 * raising their base DPS (the final boss HP scales with attack DPS).
 * Keep the original exported roster byte-for-byte for old command logs. */
export function tunedExpeditionHeroesV2(base:Record<string,HeroDef>) {
  const result={...base};
  for(const id of ['sokol','niva']){
    const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;
    h.baseHp+=id==='sokol'?70:45;h.baseArmor+=1;
    const q=skill(h,'Q'),w=skill(h,'W'),e=skill(h,'E'),r=skill(h,'R');
    if(id==='sokol'){
      q.damage=arrayScale(q.damage,1.18);q.cooldown=arrayScale(q.cooldown,.85);q.mana=arrayScale(q.mana,.9);
      w.cooldown=arrayScale(w.cooldown,.8);
      w.effects!.push({type:'shield',duration:4,amount:Array.from({length:10},(_,i)=>100+i*26)},{type:'heal_self',amount:Array.from({length:10},(_,i)=>65+i*12)});
      e.passiveMods=Array.from({length:10},(_,i)=>({hpRegen:.8*(i+1),lifesteal:.008*(i+1)}));
      r.damage=arrayScale(r.damage,1.1);effect(h,'R','zone').radius=5.2;
    }else{
      q.damage=arrayScale(q.damage,1.15);q.cooldown=arrayScale(q.cooldown,.85);q.mana=arrayScale(q.mana,.92);
      w.cooldown=arrayScale(w.cooldown,.82);w.mana=arrayScale(w.mana,.85);
      const grove=effect(h,'W','zone');grove.radius=5.5;grove.heal=scale(grove.heal,1.25);
      const heal=effect(h,'W','heal_self');heal.amount=scale(heal.amount,1.35);
      r.damage=arrayScale(r.damage,1.1);r.mana=arrayScale(r.mana,.9);
      e.passiveMods=e.passiveMods?.map((m,i)=>({...m,bastionArmorAura:Math.round((m.bastionArmorAura??0)*1.25*100)/100,spellVamp:.01*(i+1),hpRegen:.5*(i+1)}));
    }
    result[id]=h;
  }
  return result;
}
