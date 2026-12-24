import {flWeaponPreview} from '../../core/src/forgottenGearPreview';
import {flRebirthCombatFactors} from '../../core/src/forgottenRebirthCombat';
import {flStaffChoice,type FlStaffChoice} from '../../core/src/forgottenStaffSpecialization';
import type {FlState} from '../../core/src/forgottenLands';
type Hero=Pick<FlState,'gear'|'stats'|'xp'|'weaponLevels'|'owned'|'staffSpecialization'>;
type F=(ru:string,en:string)=>string;
const choices:FlStaffChoice[]=['neutral','focus','reach'];
export function flStaffSpecializationCard(s:Hero,F:F,cycle:string,atSmith:boolean,raidActive:boolean){
 if(!s.owned.includes('staff'))return '';
 const header=F('Специализация посоха','Staff specialization');
 if(s.weaponLevels.staff!==5)return '<article data-staff-specialization><b>'+header+'</b><small>'+F('На 5-м уровне: выбор дальности и урона. Бесплатная смена у кузнеца.','At rank 5: choose between reach and damage. Change freely at the smith.')+'</small></article>';
 const active=flStaffChoice('staff',s.weaponLevels.staff,s.staffSpecialization),factor=flRebirthCombatFactors(cycle).hero;
 const reason=raidActive?F('Дождитесь завершения нападения','Wait until the raid ends'):!atSmith?F('Подойдите к кузнецу или торговцу','Approach the smith or merchant'):F('Бесплатно · можно отменить','Free · reversible');
 const names:Record<FlStaffChoice,[string,string]>={neutral:['Обычный','Neutral'],focus:['Фокус','Focus'],reach:['Дальность','Reach']};
 return '<article data-staff-specialization="'+active+'"><b>'+header+'</b><small>'+F('Фокус усиливает обычный удар на 20%, дальность снижает его на 15%. Бонус каждого пятого удара и интервал не меняются.','Focus adds 20% to the ordinary hit; Reach reduces it by 15%. Every fifth hit bonus and attack interval are unchanged.')+'</small><small>'+reason+'</small><div class="flRows">'+choices.map(mode=>{
  const q=flWeaponPreview({...s,staffSpecialization:mode==='neutral'?undefined:mode},'staff');
  const detail=F('Удар ','Hit ')+(q.normal*factor).toFixed(2)+' · '+F('5-й ','5th ')+(q.fifth*factor).toFixed(2)+' · '+F('радиус ','range ')+q.range;
  return '<button type="button" data-act="staffspecialize:'+mode+'" data-staff-choice="'+mode+'" aria-pressed="'+(mode===active)+'" '+(mode===active||!atSmith||raidActive?'disabled':'')+'><span>'+F(...names[mode])+'<small>'+detail+'</small></span><span>'+(mode===active?'✓':'›')+'</span></button>';
 }).join('')+'</div></article>';
}
