import {DF_STEALTH_ROUTES,type DfStealthRoute} from '../../core/src/forgottenDeadForestStealth';
import type {AdventureRead,AdventureWrite} from '../../core/src/forgottenAdventureLedger';
type F=(ru:string,en:string)=>string;
const names:Record<DfStealthRoute,readonly [string,string]>={west:['Западный мост','West bridge'],center:['Средний мост','Central bridge'],east:['Восточный мост','East bridge']};
export function adventureAlbumHtml(a:AdventureRead,F:F){
 if(!a.ok)return '<article data-adventure-album="'+a.reason+'"><b>'+F('Альбом приключений','Adventure album')+'</b><small>'+F(a.reason==='invalid'?'Запись повреждена и не будет перезаписана.':'Хранилище недоступно.',a.reason==='invalid'?'The damaged record will not be overwritten.':'Storage is unavailable.')+'</small></article>';
 const n=DF_STEALTH_ROUTES.filter(r=>a.ledger.stealth[r]!==undefined).length;
 return '<article data-adventure-album="'+n+'"><b>'+F('Альбом приключений','Adventure album')+' · '+n+'/3</b><small>'+F('Тихий дозор · памятные медали, без бонусов.','Silent patrol · commemorative medals, no bonuses.')+'</small>'+DF_STEALTH_ROUTES.map(r=>{const turns=a.ledger.stealth[r];return '<small data-adventure-route="'+r+'" data-best-turns="'+(turns??'')+'">'+(turns!==undefined?'◆ ':'○ ')+F(names[r][0],names[r][1])+' · '+(turns===undefined?F('Не пройдено','Not completed'):F('Лучший результат: ','Best: ')+turns+F(' ход.',' turns'))+'</small>';}).join('')+'</article>';
}
export function adventureWriteText(status:AdventureWrite|null,F:F){
 if(status==='saved')return F('Медаль и лучший результат сохранены.','Medal and personal best saved.');
 if(status==='unchanged')return F('Медаль уже получена, лучший результат сохранён.','Medal already earned; personal best retained.');
 if(status==='invalid')return F('Альбом повреждён или результат вне допустимого диапазона. Запись не изменена.','Album invalid or result outside supported range. Record unchanged.');
 if(status==='conflict')return F('Альбом изменился в другой вкладке. Результат не записан.','Album changed in another tab. Result not written.');
 if(status==='unverified')return F('Не удалось подтвердить сохранение результата.','Could not verify that the result was saved.');
 if(status==='unavailable')return F('Дозор завершён, но запись результата недоступна.','Patrol complete, but result storage is unavailable.');
 return '';
}
