import {flWeaponPreview,flGearPreview,flSpeedStatPreview} from '../../core/src/forgottenGearPreview';
import {FL_LEGENDARY_GEAR,flIsStandardGear,type FlStandardGear} from '../../core/src/forgottenLegendaryGear';
import {flEffective,flGearHasBenefit,FL_WEAPONS,type FlState,type FlWeaponId} from '../../core/src/forgottenLands';
import {flRebirthCombatFactors} from '../../core/src/forgottenRebirthCombat';
type F=(ru:string,en:string)=>string;
type ShopHero=Pick<FlState,'gear'|'stats'|'xp'|'weaponLevels'|'slots'|'owned'>&Partial<Pick<FlState,'weaponCrit'|'weaponCd'>>;
const roles:Record<FlWeaponId,[string,string]>={
 sword:['Быстрая атака одной цели','Fast single-target attack'],
 axe:['65% урона соседям цели','65% damage to adjacent targets'],
 hammer:['Оглушение уязвимой цели до 3 тактов','Vulnerable target stunned for up to 3 ticks'],
 staff:['Дальняя магическая атака','Ranged magic attack'],
 hook:['Подтягивает выжившую цель на 1 клетку, если есть путь','Pulls surviving target 1 tile if path exists'],
};
const tickMs=135,fmt=(n:number)=>n.toFixed(2);
 /** The phase belongs to the weapon, not the slot; read absent legacy counters as zero without creating them. */
export function flWeaponProgress(s:ShopHero,id:FlWeaponId,F:F){
 const raw=s.weaponCrit?.[id],phase=typeof raw==='number'&&Number.isInteger(raw)&&raw>=0&&raw<=4?raw:0;
 const slot=s.slots.indexOf(id),owned=s.owned.includes(id),bonus=flEffective(s,'critDamage')>0;
 const cd=slot>=0?Math.max(0,s.weaponCd?.[slot]??0):null;
 const charged=owned&&bonus&&phase===4;
 const text=owned?(slot>=0?F('Слот ','Slot ')+(slot+1)+' · ':F('Не экипировано · ','Not equipped · '))+F('Серия ','Series ')+phase+'/5 · '+(bonus?(charged?F('Следующий удар усилен','Next hit empowered'):F('До усиленного удара: ','Hits until empowered: ')+(5-phase)):F('Бонус крит. урона: 0','Crit damage bonus: 0'))+(cd===null?'':cd?(' · '+F('КД ','Cooldown ')+fmt(cd*tickMs/1000)+F(' с',' s')):' · '+F('КД готов','Cooldown ready')):'';
 return {phase,slot,cd,charged,owned,text};
}
export function flWeaponDisplay(s:ShopHero,id:FlWeaponId,F:F,cycle='0'){
 const p=flWeaponPreview(s,id),factor=flRebirthCombatFactors(cycle).hero,progress=flWeaponProgress(s,id,F);
 const progressHtml=progress.owned?'<small data-weapon-progress="'+id+'" data-crit-charged="'+progress.charged+'" data-weapon-phase="'+progress.phase+'">'+progress.text+'</small>':'';
 return {status:s.slots.includes(id)?F('Активно','Equipped'):s.owned.includes(id)?F('Куплено','Owned'):F('Не куплено','Not owned'),
 detail:F('Урон за удар до защиты цели: ','Damage per hit before target defenses: ')+fmt(p.normal*factor)+(p.fifth!==p.normal?' · '+F('каждый 5-й удар: ','on every fifth hit: ')+fmt(p.fifth*factor):'')+' · '+F('радиус ','range ')+p.range+' · '+F('интервал ','interval ')+fmt(p.interval*tickMs/1000)+'s',
 progressHtml,role:F(...roles[id]),upgrade:p.nextNormal===null?F('Макс. уровень','Max level'):F('Урон: ','Damage: ')+fmt(p.normal*factor)+' → '+fmt(p.nextNormal*factor)};
}
export function flGearDisplay(s:ShopHero,id:FlStandardGear,F:F){
 if(!flIsStandardGear(id))return F('Награда не продаётся','Reward not sold');
 const {before:a,after:z}=flGearPreview(s,id),owned=s.gear.includes(id);
 if(id==='boots'&&!owned&&!flGearHasBenefit(s,id))return F('Скорость шага уже максимальная: покупка недоступна','Step speed already at maximum: purchase unavailable');
 if(id==='vest')return F('Урон от удара силой 12: ','Damage from a 12-power hit: ')+fmt(a.hit12)+(owned?'':' → '+fmt(z.hit12));
 if(id==='ring')return F('Лечение каждые 3 такта: ','Healing every 3 ticks: ')+fmt(a.regenPer3)+(owned?'':' → '+fmt(z.regenPer3));
 return F('Время шага: ','Step time: ')+a.moveInterval*tickMs+' ms'+(owned?'':' → '+z.moveInterval*tickMs+' ms'+(a.moveInterval===z.moveInterval?' · '+F('Пока без ускорения: следующий порог','No speed gain yet: next threshold'):''));
}

/** Shared hero gear is already validated by the world reader. Display only; never a shop action. */
export function flEarnedLegendaryCard(s:Pick<FlState,'gear'>,F:F){
 if(!s.gear.includes('emberMantle'))return '';
 const g=FL_LEGENDARY_GEAR.emberMantle;
 return '<article data-legendary-gear="emberMantle" data-earned="true"><b>✦ '+F(g.name,g.en)+'</b><small>'+F('Броня','Armor')+' +'+g.bonuses.armor+' · '+F('Регенерация','Regeneration')+' +'+g.bonuses.regen+'</small><small>'+F('Получено · надето постоянно','Earned · permanently equipped')+'</small></article>';
}

import {flIsSpeedStat} from '../../core/src/forgottenSpeedEconomy';
/** Honest displayed current and next timing, distinct from retained raw carry on rebirth. */
export function flSpeedStatPurchaseText(s:Pick<FlState,'stats'|'gear'>,stat:string,F:F,defaultText=''){
 if(!flIsSpeedStat(stat))return defaultText;
 const q=flSpeedStatPreview(s,stat),fmtMs=(n:number)=>String(n*tickMs)+' ms';
 const timing=(a:number,b:number)=>fmtMs(a)+(q.canBuy?' → '+fmtMs(b):'');
 const intervals=stat==='moveSpeed'?F('Шаг: ','Step: ')+timing(q.intervals[0],q.nextIntervals[0]):F('Интервал: ','Interval: ')+Object.values(FL_WEAPONS).map((w,i)=>F(w.name,w.en)+' '+timing(q.intervals[i],q.nextIntervals[i])).join(' · ');
 const carry=F('После перерождения: ','After rebirth: ')+q.carry+(q.canBuy?' → '+q.nextCarry:'')+'/'+q.carryCap;
 const now=F('Постоянно ','Raw ')+q.raw+' · '+F('Эффективно ','Effective ')+q.effective;
 const price=q.canBuy?F('+1 за 5 душ','+1 for 5 souls'):F('Предел полезной покупки','Useful paid limit');
 const note=q.canBuy&&q.intervals.every((v,i)=>v===q.nextIntervals[i])?F(' · Сейчас без ускорения',' · No immediate speed gain'):'';
 return [price,now,intervals+note,carry].join(' · ');
}
