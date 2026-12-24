import {DF_STEALTH_ROUTES,type DfStealthRoute} from '../../core/src/forgottenDeadForestStealth';
import {FL_TRIAL_MEDALS,trialMedals,type TrialMedal,FL_CARAVAN_MEDALS,caravanMedals,type CaravanMedal,type AdventureRead,type AdventureWrite} from '../../core/src/forgottenAdventureLedger';
type F=(ru:string,en:string)=>string;
const names:Record<DfStealthRoute,readonly [string,string]>={west:['Западный мост','West bridge'],center:['Средний мост','Central bridge'],east:['Восточный мост','East bridge']};
const caravanNames:Record<CaravanMedal,readonly [string,string]>={'ore:return':['Север · руда → разведчику','North · ore → Scout'],'ore:aid':['Север · руда → убежищу','North · ore → refuge'],'refuge:return':['Юг · убежище → разведчику','South · refuge → Scout'],'refuge:aid':['Юг · убежище → убежищу','South · refuge → refuge']};
const trialNames:Record<TrialMedal,readonly [string,string]>={'frost-dragon':['Ледяной дракон · тренировка','Ice Dragon practice'],'crystal-defense':['Защита двух целей','Two-objective defense']};
export function adventureAlbumHtml(a:AdventureRead,F:F){
 if(!a.ok)return '<article data-adventure-album="'+a.reason+'"><b>'+F('Альбом приключений','Adventure album')+'</b><small>'+F(a.reason==='invalid'?'Запись повреждена и не будет перезаписана.':'Хранилище недоступно.',a.reason==='invalid'?'The damaged record will not be overwritten.':'Storage is unavailable.')+'</small></article>';
 const n=DF_STEALTH_ROUTES.filter(r=>a.ledger.stealth[r]!==undefined).length,medals=caravanMedals(a.ledger),c=FL_CARAVAN_MEDALS.filter(id=>medals[id]).length,trials=trialMedals(a.ledger),t=FL_TRIAL_MEDALS.filter(id=>trials[id]).length;
 return '<article data-adventure-album="'+(n+c+t)+'"><b>'+F('Альбом приключений','Adventure album')+' · '+(n+c+t)+'/9</b><small>'+F('Памятные медали, без бонусов к силе.','Commemorative medals, no power bonuses.')+'</small><b>'+F('Тихий дозор','Silent patrol')+' · '+n+'/3</b>'+DF_STEALTH_ROUTES.map(r=>{const turns=a.ledger.stealth[r];return '<small data-adventure-route="'+r+'" data-best-turns="'+(turns??'')+'">'+(turns!==undefined?'◆ ':'○ ')+F(names[r][0],names[r][1])+' · '+(turns===undefined?F('Не пройдено','Not completed'):F('Лучший результат: ','Best: ')+turns+F(' ход.',' turns'))+'</small>';}).join('')+'<b>'+F('Караван Восточной рощи','Eastwood caravan')+' · '+c+'/4</b>'+FL_CARAVAN_MEDALS.map(id=>'<small data-caravan-medal="'+id+'" data-earned="'+String(!!medals[id])+'">'+(medals[id]?'◆ ':'○ ')+F(caravanNames[id][0],caravanNames[id][1])+'</small>').join('')+ '<b>'+F('Учебные испытания','Practice trials')+' · '+t+'/2</b>'+FL_TRIAL_MEDALS.map(id=>'<small data-trial-medal="'+id+'" data-earned="'+String(!!trials[id])+'">'+(trials[id]?'◆ ':'○ ')+F(...trialNames[id])+'</small>').join('')+'</article>';
}
export function adventureWriteText(status:AdventureWrite|null,F:F,kind:'stealth'|'caravan'|'trial'='stealth'){
 if(status==='saved')return kind!=='stealth'?F('Памятная медаль сохранена.','Commemorative medal saved.'):F('Медаль и лучший результат сохранены.','Medal and personal best saved.');
 if(status==='unchanged')return kind!=='stealth'?F('Эта медаль уже получена.','This medal is already earned.'):F('Медаль уже получена, лучший результат сохранён.','Medal already earned; personal best retained.');
 if(status==='invalid')return F('Альбом повреждён или результат вне допустимого диапазона. Запись не изменена.','Album invalid or result outside supported range. Record unchanged.');
 if(status==='conflict')return F('Альбом изменился в другой вкладке. Результат не записан.','Album changed in another tab. Result not written.');
 if(status==='unverified')return F('Не удалось подтвердить сохранение результата.','Could not verify that the result was saved.');
 if(status==='unavailable')return F('Приключение завершено, но запись результата недоступна.','Adventure complete, but result storage is unavailable.');
 return '';
}
