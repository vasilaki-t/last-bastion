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

/** Role-focused third roster, selected only by the explicit roles revision.
 * Preserve archetypes: summons/repair remain useful, while melee and supports
 * have a reliable defensive tool and a credible path through the final raid. */
export function tunedExpeditionHeroesV3(base:Record<string,HeroDef>) {
 const edit=(id:string,f:Edit)=>{const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;f(h);result[id]=h;};
 const result={...base}, ar=(a:number,b:number,n=10)=>Array.from({length:n},(_,i)=>a+b*i);
 const dmg=(h:HeroDef,k:Ability['key'],f:number)=>{const a=skill(h,k);a.damage=arrayScale(a.damage,f);};
 const cd=(h:HeroDef,k:Ability['key'],f:number)=>{const a=skill(h,k);a.cooldown=arrayScale(a.cooldown,f);};
 const summon=(h:HeroDef,k:Ability['key'],hp:number,d:number,life?:number)=>{const a=effect(h,k,'summon');a.hp=scale(a.hp,hp);a.dmg=scale(a.dmg,d);if(life)a.duration=life;};
 const heal=(h:HeroDef,k:Ability['key'],a:number,b:number)=>skill(h,k).effects!.push({type:'heal_self',amount:ar(a,b)});
 const shield=(h:HeroDef,k:Ability['key'],a:number,b:number)=>skill(h,k).effects!.push({type:'shield',duration:4,amount:ar(a,b)});
 edit('engineer',h=>{summon(h,'Q',.9,.75,18);summon(h,'R',.85,.78,24);const a=effect(h,'E','heal_bastion');a.amount=scale(a.amount,.76);const b=effect(h,'E','heal_self');b.amount=scale(b.amount,.85);});
 edit('lera',h=>{summon(h,'W',.9,.85,13);summon(h,'R',.9,.85,16);dmg(h,'Q',.92);});
 edit('frostwitch',h=>{dmg(h,'Q',.84);const a=effect(h,'E','shield');a.amount=scale(a.amount,.85);a.duration=6;dmg(h,'R',.9);});
 edit('paladin',h=>{const a=effect(h,'R','heal_bastion');a.amount=scale(a.amount,.85);const b=effect(h,'Q','shield');b.amount=scale(b.amount,.92);});
 edit('stoneguard',h=>summon(h,'E',.95,.85));
 edit('berserk',h=>{h.baseHp+=65;h.baseArmor+=1;h.cleave={radius:3,share:.55};dmg(h,'Q',1.20);effect(h,'Q','zone').radius=3.8;cd(h,'W',.8);heal(h,'W',90,32);const a=effect(h,'W','buff');a.duration=7;a.armor=ar(2,.45);dmg(h,'E',1.2);cd(h,'R',.85);});
 edit('huntress',h=>{h.baseHp+=50;h.baseArmor+=1;summon(h,'Q',1.35,1.35);summon(h,'R',1.3,1.35);skill(h,'W').effects!.push({type:'damage_area',radius:4,amount:ar(110,48)});cd(h,'E',.85);effect(h,'E','mark').duration=10;});
 edit('vera',h=>{h.baseHp+=65;h.baseArmor+=2;dmg(h,'Q',1.30);cd(h,'Q',.85);effect(h,'Q','dash').width=2.3;const a=effect(h,'W','shield');a.amount=scale(a.amount,1.25);heal(h,'W',90,34);dmg(h,'R',1.25);const e=skill(h,'E');e.passiveMods=e.passiveMods?.map((m,i)=>({...m, lifesteal:.01*(i+1),damage:4*(i+1)}));});
 edit('mirra',h=>{h.baseHp+=55;h.baseArmor+=1;shield(h,'W',100,34);const a=skill(h,'E');a.passiveMods=a.passiveMods?.map((m,i)=>({...m,spellVamp:(m.spellVamp??0)+.012*(i+1)}));});
 edit('chronist',h=>{h.baseHp+=35;dmg(h,'Q',1.25);cd(h,'W',.78);heal(h,'E',85,30);dmg(h,'R',1.18);});
 edit('ravna',h=>{h.baseHp+=50;h.baseArmor+=1;dmg(h,'Q',1.22);effect(h,'Q','damage_area').radius=4.2;effect(h,'Q','slow_area').radius=4.2;const a=effect(h,'W','shield');a.amount=scale(a.amount,1.25);heal(h,'W',80,30);dmg(h,'R',1.25);});
 edit('lancer',h=>{h.baseHp+=55;h.baseArmor+=1;dmg(h,'Q',1.18);effect(h,'Q','dash').width=2.2;shield(h,'W',90,28);});
 edit('sokol',h=>{dmg(h,'Q',1.12);const a=effect(h,'W','shield');a.amount=scale(a.amount,1.2);});
 edit('niva',h=>{dmg(h,'Q',1.12);const a=effect(h,'W','zone');a.heal=scale(a.heal,1.25);shield(h,'W',90,26);});
 return result;
}

/** Solo revision: warriors protect the line through sustained fighting, while
 * assassins get sustain from their active strikes, escapes and clones.
 * Do not modify the v3 roster: existing solo resumes and groups keep it. */
export function tunedExpeditionHeroesV4(base:Record<string,HeroDef>){
 const result={...base},copy=(id:string)=>(result[id]=JSON.parse(JSON.stringify(base[id])) as HeroDef);
 const ar=(start:number,step:number,n=10)=>Array.from({length:n},(_,i)=>start+step*i);
 const warrior=copy('warrior'),guard=1.2;
 skill(warrior,'W').passiveMods=Array.from({length:10},(_,i)=>({armor:(i+1)*.6*guard,lifesteal:(i+1)*.012*guard,hpRegen:(i+1)*guard,bastionArmorAura:(i+1)*.4*guard}));
 skill(warrior,'E').effects!.push({type:'shield',duration:3,amount:ar(70*guard,25*guard)});
 effect(warrior,'E','dash').width!+=.6*guard;
 const assassin=copy('assassin'),buff=1.3,rogue=.85;
 assassin.baseHp+=Math.round(75*buff);assassin.baseArmor+=buff;
 if(assassin.cleave){assassin.cleave.radius+=.4*buff;assassin.cleave.share+=.1*buff;}
 const q=skill(assassin,'Q'),r=skill(assassin,'R'),clone=effect(assassin,'R','summon'),guardQ=effect(assassin,'Q','shield');
 q.damage=q.damage?.map(x=>x*(1+.10*buff)*(1+.25*rogue));
 q.cooldown=q.cooldown?.map(x=>x*(1-.12*rogue));
 guardQ.amount=(guardQ.amount as number[]).map(x=>x*(1+.25*buff));
 q.effects!.push({type:'heal_self',amount:ar(60*buff,18*buff)});
 effect(assassin,'W','mark').duration=6+2*rogue;
 clone.hpShare!+=.09*buff;clone.dmgShare=(clone.dmgShare as number[]).map(x=>x*(1+.20*rogue));clone.duration=14+3*rogue;
 r.cooldown=r.cooldown?.map(x=>x*(1-.1*buff));
 skill(assassin,'E').effects!.push({type:'shield',duration:4,amount:ar(100*rogue,30*rogue)},{type:'heal_self',amount:ar(60*rogue,22*rogue)});
 return result;
}

/** Solo-only roster v5: give fragile specialists distinct, useful combat tools
 * while reducing the near-permanent dragon blockade. Never mutate v4. */
export function tunedExpeditionHeroesV5(base:Record<string,HeroDef>){
 const result={...base};
 const edit=(id:string,f:Edit)=>{const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;f(h);result[id]=h;};
 const dmg=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.damage=arrayScale(a.damage,m);};
 const cd=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.cooldown=arrayScale(a.cooldown,m);};
 edit('sokol',h=>{
  h.baseHp+=80;h.baseArmor+=1;dmg(h,'Q',1.35);cd(h,'Q',.85);cd(h,'W',.85);
  const w=effect(h,'W','shield');w.amount=scale(w.amount,1.35);dmg(h,'R',1.25);cd(h,'R',.8);
  const p=effect(h,'Q','projectiles');p.count=[2,2,2,2,3,3,3,3,3,3];p.spread=14;p.hitRadius=.82;p.range=12;dmg(h,'Q',.85);
  const heal=effect(h,'W','heal_self');heal.amount=scale(heal.amount,1.65);
  const e=skill(h,'E');e.passiveMods=e.passiveMods?.map(x=>({...x,hpRegen:(x.hpRegen??0)*1.5,lifesteal:(x.lifesteal??0)*1.35}));
 });
 edit('mirra',h=>{
  h.baseHp+=65;dmg(h,'Q',1.26);cd(h,'W',.8);effect(h,'W','zone').radius!*=1.22;dmg(h,'R',1.35);cd(h,'R',.8);
  const shield=effect(h,'W','shield');shield.amount=scale(shield.amount,1.35);
  const e=skill(h,'E');e.passiveMods=e.passiveMods?.map(x=>({...x,spellVamp:(x.spellVamp??0)+.008,hpRegen:1.2}));
 });
 edit('lera',h=>{
  const w=effect(h,'W','summon'),r=effect(h,'R','summon');w.dmg=scale(w.dmg,.82);r.dmg=scale(r.dmg,.8);cd(h,'R',1.14);
  dmg(h,'Q',.83);const p=effect(h,'Q','projectiles');p.count=(p.count as number[]).map(x=>Math.min(6,x));w.duration=10;w.hp=scale(w.hp,.85);w.count=(w.count as number[]).map(x=>Math.min(2,x));r.hp=scale(r.hp,.85);r.count=(r.count as number[]).map(x=>Math.min(4,x));
  cd(h,'Q',1.18);dmg(h,'Q',.8);w.hp=scale(w.hp,.78);w.duration=8;r.hp=scale(r.hp,.78);r.duration=12;
 });
 edit('frostwitch',h=>{dmg(h,'Q',.85);dmg(h,'R',.85);const a=effect(h,'E','shield');a.amount=scale(a.amount,.85);cd(h,'E',1.12);});
 edit('shaman',h=>{
  h.baseHp+=75;dmg(h,'Q',1.22);const w=effect(h,'W','zone');w.amount=Array.from({length:10},(_,i)=>22+i*12);w.heal=scale(w.heal,1.3);cd(h,'W',.84);
  const e=effect(h,'E','summon');e.dmg=scale(e.dmg,1.32);dmg(h,'R',1.25);
 });
 edit('huntress',h=>{
  const q=effect(h,'Q','summon'),r=effect(h,'R','summon');q.hp=scale(q.hp,1.2);q.dmg=scale(q.dmg,1.25);r.dmg=scale(r.dmg,1.25);
  const w=effect(h,'W','damage_area');w.amount=scale(w.amount,1.55);w.radius=5;cd(h,'W',.85);
 });
 return result;
}

/** Candidate solo roster v6: separate fixed kit adjustments from difficulty.
 * Old runs, co-op, friend challenges and Titan hunt keep their historical roster. */
export function tunedExpeditionHeroesV6(base:Record<string,HeroDef>){
 const result={...base},edit=(id:string,f:Edit)=>{const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;f(h);result[id]=h;};
 const dmg=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.damage=arrayScale(a.damage,m);};
 const cd=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.cooldown=arrayScale(a.cooldown,m);};
 const shield=(h:HeroDef,k:Ability['key'],base:number,step:number)=>skill(h,k).effects!.push({type:'shield',duration:4,amount:Array.from({length:10},(_,i)=>base+i*step)});
 edit('druid',h=>{h.baseHp+=90;h.baseArmor+=2;dmg(h,'Q',1.6);cd(h,'Q',.73);effect(h,'Q','damage_area').radius=4.8;effect(h,'Q','stun_area').radius=4.8;dmg(h,'W',1.48);cd(h,'W',.78);const w=effect(h,'W','zone');w.radius=5.8;w.heal=Array.from({length:10},(_,i)=>22+10*i);const e=effect(h,'E','buff');e.duration=14;skill(h,'E').effects!.push({type:'heal_self',amount:Array.from({length:10},(_,i)=>125+35*i)});const r=effect(h,'R','summon');r.dmg=scale(r.dmg,1.35);r.hp=scale(r.hp,1.2);cd(h,'R',.75);});
 edit('berserk',h=>{h.baseHp+=90;h.baseArmor+=2;dmg(h,'Q',1.6);cd(h,'Q',.8);effect(h,'Q','zone').radius=4.8;effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.65);effect(h,'W','buff').duration=9;cd(h,'W',.85);shield(h,'E',130,35);dmg(h,'E',1.25);cd(h,'R',.86);});
 edit('huntress',h=>{h.baseHp+=55;const q=effect(h,'Q','summon'),r=effect(h,'R','summon');q.hp=scale(q.hp,1.5);q.dmg=scale(q.dmg,1.35);r.hp=scale(r.hp,1.25);r.dmg=scale(r.dmg,1.35);cd(h,'Q',.86);cd(h,'R',.85);effect(h,'W','damage_area').amount=scale(effect(h,'W','damage_area').amount,1.5);effect(h,'W','damage_area').radius=5.6;cd(h,'W',.8);shield(h,'W',110,30);});
 edit('lancer',h=>{h.baseHp+=65;h.baseArmor+=2;if(h.cleave)h.cleave={radius:2.8,share:.33};dmg(h,'Q',1.23);cd(h,'Q',.87);effect(h,'Q','dash').width=3.0;shield(h,'Q',100,30);dmg(h,'W',1.23);effect(h,'W','shield').amount=scale(effect(h,'W','shield').amount,1.6);cd(h,'W',.85);dmg(h,'R',1.2);cd(h,'R',.82);});
 edit('vera',h=>{h.baseHp+=80;if(h.cleave)h.cleave={radius:2.8,share:.52};dmg(h,'Q',1.5);effect(h,'Q','dash').width=3;cd(h,'Q',.84);effect(h,'W','shield').amount=scale(effect(h,'W','shield').amount,1.4);effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.4);cd(h,'W',.8);dmg(h,'R',1.24);cd(h,'R',.85);});
 edit('ravna',h=>{h.baseHp+=65;dmg(h,'Q',1.4);effect(h,'Q','damage_area').radius=5;effect(h,'Q','slow_area').radius=5;cd(h,'Q',.82);effect(h,'W','shield').amount=scale(effect(h,'W','shield').amount,1.35);effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.4);cd(h,'W',.85);dmg(h,'R',1.3);cd(h,'R',.8);});
 edit('niva',h=>{dmg(h,'Q',1.18);dmg(h,'R',1.2);cd(h,'Q',.92);const w=effect(h,'W','zone');w.amount=Array.from({length:10},(_,i)=>18+i*9);});
 edit('warrior',h=>{h.baseHp+=70;h.baseArmor+=1;dmg(h,'Q',1.25);effect(h,'Q','shield').amount=scale(effect(h,'Q','shield').amount,1.25);cd(h,'Q',.9);dmg(h,'E',1.18);dmg(h,'R',1.2);});
 edit('mirra',h=>{h.baseHp+=50;dmg(h,'Q',1.13);dmg(h,'R',1.12);cd(h,'Q',.92);effect(h,'W','shield').amount=scale(effect(h,'W','shield').amount,1.22);});
 edit('chronist',h=>{dmg(h,'Q',1.32);cd(h,'Q',.83);const q=effect(h,'Q','zone');q.duration=5;effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.25);dmg(h,'R',1.15);cd(h,'R',.86);});
 edit('engineer',h=>{const q=effect(h,'Q','summon');q.dmg=scale(q.dmg,.73);q.duration=14;dmg(h,'W',.85);effect(h,'E','heal_bastion').amount=scale(effect(h,'E','heal_bastion').amount,.72);cd(h,'E',1.2);const r=effect(h,'R','summon');r.hp=scale(r.hp,.85);r.dmg=scale(r.dmg,.87);});
 edit('frostwitch',h=>{dmg(h,'Q',.89);cd(h,'Q',1.12);dmg(h,'R',.9);});
 edit('lera',h=>{dmg(h,'Q',.9);dmg(h,'R',.9);});
 edit('roma',h=>{dmg(h,'R',.73);cd(h,'R',1.15);dmg(h,'W',.87);});
 edit('mage',h=>{cd(h,'Q',1.12);dmg(h,'W',.91);});
 return result;
}

/** Fixed v7 kit candidate from paired six-region simulations. Improvements
 * preserve class roles; dominant area-control kits scale back modestly. */
export function tunedExpeditionHeroesV7(base:Record<string,HeroDef>){
 const result={...base},edit=(id:string,f:Edit)=>{const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;f(h);result[id]=h;};
 const dmg=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.damage=arrayScale(a.damage,m);};
 const cd=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.cooldown=arrayScale(a.cooldown,m);};
 const mana=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.mana=arrayScale(a.mana,m);};
 edit('warrior',h=>{h.baseHp+=65;h.baseArmor+=1;h.baseDamage+=5;h.moveSpeed+=.25;dmg(h,'Q',1.18);cd(h,'Q',.9);effect(h,'Q','shield').amount=scale(effect(h,'Q','shield').amount,1.2);effect(h,'Q','damage_area').radius!+=.35;dmg(h,'R',1.12);mana(h,'R',.8);});
 edit('vera',h=>{h.baseHp+=75;h.baseArmor+=1;h.baseDamage+=6;h.moveSpeed+=.3;dmg(h,'Q',1.2);effect(h,'Q','dash').width!+=.4;effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.25);cd(h,'W',.9);dmg(h,'R',1.15);cd(h,'R',.9);});
 edit('niva',h=>{h.baseHp+=65;dmg(h,'Q',1.22);const w=effect(h,'W','zone');w.amount=scale(w.amount,1.24);w.radius!+=.4;dmg(h,'R',1.18);mana(h,'R',.9);});
 edit('stoneguard',h=>{dmg(h,'Q',1.17);effect(h,'Q','damage_area').radius!+=.5;cd(h,'Q',.92);skill(h,'W').effects!.push({type:'heal_self',amount:Array.from({length:10},(_,i)=>90+i*24)});const e=effect(h,'E','summon');e.dmg=scale(e.dmg,1.2);e.hp=scale(e.hp,1.15);mana(h,'R',.78);dmg(h,'R',1.15);});
 edit('ravna',h=>{dmg(h,'Q',1.15);effect(h,'W','shield').amount=scale(effect(h,'W','shield').amount,1.15);dmg(h,'R',1.25);mana(h,'R',.82);});
 edit('mage',h=>{mana(h,'W',.9);effect(h,'W','damage_area').radius!+=.2;effect(h,'W','slow_area').radius!+=.2;skill(h,'E').effects!.push({type:'shield',duration:3,amount:Array.from({length:10},(_,i)=>60+i*18)});});
 edit('druid',h=>{dmg(h,'Q',.88);cd(h,'Q',1.1);dmg(h,'W',.9);const w=effect(h,'W','zone');w.heal=scale(w.heal,.9);effect(h,'R','summon').dmg=scale(effect(h,'R','summon').dmg,.88);});
 edit('chronist',h=>{dmg(h,'Q',.92);dmg(h,'R',.9);});
 return result;
}

/** V8 role-specific candidate: improve sustained melee participation and mana
 * economy, and trim two dominant caster kits without changing regional pressure. */
export function tunedExpeditionHeroesV8(base:Record<string,HeroDef>){
 const result={...base},edit=(id:string,f:Edit)=>{const h=JSON.parse(JSON.stringify(base[id])) as HeroDef;f(h);result[id]=h;};
 const dmg=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.damage=arrayScale(a.damage,m);};
 const cd=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.cooldown=arrayScale(a.cooldown,m);};
 const mana=(h:HeroDef,k:Ability['key'],m:number)=>{const a=skill(h,k);a.mana=arrayScale(a.mana,m);};
 edit('berserk',h=>{h.baseDamage+=5;h.attackInterval*=.98;mana(h,'Q',.96);mana(h,'W',.96);mana(h,'E',.96);mana(h,'R',.96);effect(h,'Q','zone').radius!+=.2;const w=effect(h,'W','buff');w.lifesteal=scale(w.lifesteal,1.1);});
 edit('assassin',h=>{h.baseDamage+=5;mana(h,'Q',.93);cd(h,'Q',.95);mana(h,'W',.95);const w=effect(h,'W','mark');w.duration=(w.duration as number)+2;w.amount=scale(w.amount,1.08);cd(h,'E',.95);mana(h,'R',.93);const r=effect(h,'R','summon');r.duration=(r.duration as number)+1;r.dmgShare=scale(r.dmgShare,1.08);});
 edit('warrior',h=>{h.baseDamage+=3;h.attackInterval*=.98;mana(h,'Q',.97);mana(h,'E',.96);mana(h,'R',.98);cd(h,'R',.97);});
 edit('vera',h=>{mana(h,'Q',.97);mana(h,'R',.97);effect(h,'W','heal_self').amount=scale(effect(h,'W','heal_self').amount,1.05);});
 edit('stoneguard',h=>{h.moveSpeed+=.3;mana(h,'Q',.85);mana(h,'W',.85);mana(h,'E',.85);dmg(h,'R',1.1);cd(h,'R',.9);});
 edit('necromancer',h=>{h.baseHp+=50;mana(h,'Q',.85);mana(h,'R',.85);mana(h,'E',.82);mana(h,'W',.8);dmg(h,'E',1.22);cd(h,'E',.9);effect(h,'E','projectiles').hitRadius=1.1;const curse=effect(h,'W','curse');curse.radius!+=.7;curse.armor=scale(curse.armor,1.15);const q=effect(h,'Q','summon'),r=effect(h,'R','summon');q.hp=scale(q.hp,1.1);q.dmg=scale(q.dmg,1.15);r.hp=scale(r.hp,1.1);r.dmg=scale(r.dmg,1.1);});
 edit('mage',h=>{dmg(h,'Q',.9);dmg(h,'W',.93);dmg(h,'R',.88);});
 edit('shaman',h=>{dmg(h,'Q',.86);dmg(h,'R',.86);effect(h,'E','summon').dmg=scale(effect(h,'E','summon').dmg,.9);});
 if(base.alchemist)edit('alchemist',h=>{h.baseHp-=8;const e=skill(h,'E');for(const f of e.effects??[]){if(f.type==='heal_self'||f.type==='shield')f.amount=scale(f.amount,.94);if(f.type==='zone')f.heal=scale(f.heal,.95);}});
 return result;
}

/** Solo-only dragon rider revision; previous saved kits remain byte-for-byte unchanged. */
export function tunedLeraKit(base:Record<string,HeroDef>):Record<string,HeroDef>{
 const h=JSON.parse(JSON.stringify(base.lera)) as HeroDef;
 h.baseHp+=15;h.baseMana+=5;
 const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.07);q.mana=arrayScale(q.mana,.97);
 const w=effect(h,'W','summon');w.duration=9;w.hp=scale(w.hp,1.06);w.dmg=scale(w.dmg,1.05);
 const r=effect(h,'R','summon');r.duration=12;r.hp=scale(r.hp,1.03);r.dmg=scale(r.dmg,1.03);
 for(const k of ['W','R'] as const){const a=skill(h,k);a.mana=arrayScale(a.mana,.97);}
 return {...base,lera:h};
}

/** Solo ice-controller revision, isolated from recorded runs and other modes. */
export function tunedFrostKit(base:Record<string,HeroDef>):Record<string,HeroDef>{
 const h=JSON.parse(JSON.stringify(base.frostwitch)) as HeroDef;
 h.baseHp+=20;h.baseMana+=10;
 const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.08);q.mana=arrayScale(q.mana,.95);
 const w=skill(h,'W');w.damage=arrayScale(w.damage,1.08);w.mana=arrayScale(w.mana,.95);
 const e=skill(h,'E');e.cooldown=arrayScale(e.cooldown,.95);const shield=effect(h,'E','shield');shield.amount=scale(shield.amount,1.13);shield.duration=7;
 const r=skill(h,'R');r.damage=arrayScale(r.damage,1.06);r.mana=arrayScale(r.mana,.95);
 return {...base,frostwitch:h};
}

/** Solo outlaw: improve survival around marked targets, retain stealth and clones. */
export function tunedAssassinKit(base:Record<string,HeroDef>):Record<string,HeroDef>{
 const h=JSON.parse(JSON.stringify(base.assassin)) as HeroDef;
 h.baseHp+=15;h.baseDamage+=2;
 const q=skill(h,'Q');q.damage=arrayScale(q.damage,1.05);q.mana=arrayScale(q.mana,.97);
 const e=effect(h,'E','shield');e.amount=scale(e.amount,1.12);
 const w=effect(h,'W','mark');w.duration=(w.duration as number)+1;
 const r=effect(h,'R','summon');r.duration=(r.duration as number)+1;r.dmgShare=scale(r.dmgShare,1.06);r.hpShare=Math.round(r.hpShare!*1.05*100)/100;
 return {...base,assassin:h};
}

/** New Archer solo expedition kit for hard/hell only; old rosters and records stay unchanged.
 * The leap protects escape rather than raising passive damage. Hell has a slightly larger
 * escape window and actual rain-zone damage. Hard receives the smaller +3% volley / .63 hit radius; hell +5% / .65. */
export function tunedArcherKit(base:Record<string,HeroDef>,hell:boolean):Record<string,HeroDef>{
 const h=JSON.parse(JSON.stringify(base.archer)) as HeroDef;
 const e=skill(h,'E');e.effects!.push({type:'shield',duration:hell?3:2.5,amount:Array.from({length:10},(_,i)=>(hell?80:65)+i*16)});
 e.mana=arrayScale(e.mana,hell?.95:.9);
 const q=skill(h,'Q');q.damage=arrayScale(q.damage,hell?1.05:1.03);effect(h,'Q','projectiles').hitRadius=hell?.65:.63;
 if(hell){const r=effect(h,'R','zone');r.amount=scale(r.amount,1.05);}
 return {...base,archer:h};
}
