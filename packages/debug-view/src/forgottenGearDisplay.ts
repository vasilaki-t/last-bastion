import {flWeaponPreview,flGearPreview} from '../../core/src/forgottenGearPreview';
import {FL_LEGENDARY_GEAR,flIsStandardGear,type FlStandardGear} from '../../core/src/forgottenLegendaryGear';
import type {FlState,FlWeaponId} from '../../core/src/forgottenLands';
type F=(ru:string,en:string)=>string;
type ShopHero=Pick<FlState,'gear'|'stats'|'xp'|'weaponLevels'|'slots'|'owned'>;
const roles:Record<FlWeaponId,[string,string]>={
 sword:['Быстрая атака одной цели','Fast single-target attack'],
 axe:['65% урона соседям цели','65% damage to adjacent targets'],
 hammer:['Оглушение уязвимой цели до 3 тактов','Vulnerable target stunned for up to 3 ticks'],
 staff:['Дальняя магическая атака','Ranged magic attack'],
 hook:['Подтягивает выжившую цель на 1 клетку, если есть путь','Pulls surviving target 1 tile if path exists'],
};
const tickMs=135,fmt=(n:number)=>n.toFixed(2);
export function flWeaponDisplay(s:ShopHero,id:FlWeaponId,F:F){
 const p=flWeaponPreview(s,id);
 return {status:s.slots.includes(id)?F('Активно','Equipped'):s.owned.includes(id)?F('Куплено','Owned'):F('Не куплено','Not owned'),
 detail:F('Урон за удар: ','Damage per hit: ')+fmt(p.normal)+(p.fifth!==p.normal?' · '+F('каждый 5-й такт: ','on every fifth tick: ')+fmt(p.fifth):'')+' · '+F('радиус ','range ')+p.range+' · '+F('интервал ','interval ')+fmt(p.interval*tickMs/1000)+'s',
 role:F(...roles[id]),upgrade:p.nextNormal===null?F('Макс. уровень','Max level'):F('Урон: ','Damage: ')+fmt(p.normal)+' → '+fmt(p.nextNormal)};
}
export function flGearDisplay(s:ShopHero,id:FlStandardGear,F:F){
 if(!flIsStandardGear(id))return F('Награда не продаётся','Reward not sold');
 const {before:a,after:z}=flGearPreview(s,id),owned=s.gear.includes(id);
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
