import {FL_REBIRTH_BOONS,FL_REBIRTH_STAT_CAP,FL_REBIRTH_HISTORY_LIMIT,type FlRebirthBoon,type FlRebirthConfirm,flPreviewRebirth} from '../../core/src/forgottenRebirthWorld';
import {flRebirthCombatFactors} from '../../core/src/forgottenRebirthCombat';
import {FL_STATS,type FlStat} from '../../core/src/forgottenLands';
type F=(ru:string,en:string)=>string;
type Stats=Record<FlStat,number>;
export type RebirthPreview=Pick<NonNullable<ReturnType<typeof flPreviewRebirth>>,'revision'|'cycle'|'boon'|'stats'|'backupRaw'>;
export type RebirthSummary={cycle:string;history?:{best:Stats;recent:readonly {cycle:string;xp:number;deaths:number;nextBoon:FlRebirthBoon}[]}};
type Callbacks={preview:(boon:FlRebirthBoon)=>RebirthPreview|null;confirm:(capture:FlRebirthConfirm)=>boolean;summary:()=>RebirthSummary;save?:()=>boolean;exportBackup?:(raw:string,filename:string)=>boolean};
const names:Record<FlRebirthBoon,[string,string]>={vigor:['Жизненная сила','Vigor'],precision:['Точность','Precision'],resolve:['Стойкость','Resolve']};
const codes=Object.keys(FL_REBIRTH_BOONS) as FlRebirthBoon[];
const keys=Object.keys(FL_STATS) as FlStat[];
const validCycle=(x:string)=>/^(0|[1-9][0-9]{0,63})$/.test(x);
const textCycle=(x:string)=>validCycle(x)?x:'0';
const number=(x:number)=>Number.isSafeInteger(x)&&x>=0?x:0;
const pct=(value:number)=>Math.round(value*1000)/10;
function exportDownload(raw:string,filename:string){try{const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return true;}catch{return false;}}
/** Only creates a confirmation from the original preview whose exact bytes were exported, after separate acknowledgement. */
export function createRebirthPanel(F:F,callbacks:Callbacks){
 let selected:FlRebirthBoon|null=null,preview:RebirthPreview|null=null,exported=false,ack=false,open=false,error='';
 const reset=()=>{selected=null;preview=null;exported=false;ack=false;open=false;error='';};
 const button=(action:string,label:string,disabled=false)=>'<button data-act="rebirth:'+action+'" '+(disabled?'disabled':'')+'><span>'+label+'</span><span>›</span></button>';
 function history(){const h=callbacks.summary(),current=textCycle(h.cycle);return '<article data-rebirth-summary><b>'+F('Перерождений за всё время','Lifetime rebirths')+' · '+current+'</b><small>'+F('Текущий цикл: урон врагов ','Current cycle: enemy damage ')+pct(flRebirthCombatFactors(current).enemy)+'% · '+F('урон героя ','hero damage ')+pct(flRebirthCombatFactors(current).hero)+'%</small></article>'+(h.history?'<article data-rebirth-history><b>'+F('История последних циклов','Recent cycle archive')+' · '+h.history.recent.length+'/'+FL_REBIRTH_HISTORY_LIMIT+'</b>'+h.history.recent.slice().reverse().map(r=>'<small>'+F('Цикл ','Cycle ')+textCycle(r.cycle)+' · XP '+number(r.xp)+' · '+F('Смерти ','Deaths ')+number(r.deaths)+' · '+F('Следующий дар: ','Next boon: ')+F(...names[r.nextBoon])+'</small>').join('')+'<small>'+F('Лучшие постоянные характеристики за всё время: ','Lifetime best permanent stats: ')+keys.map(k=>F(...FL_STATS[k])+' '+number(h.history!.best[k])).join(' · ')+'</small></article>':'');}
 function render(eligible:boolean,atHome:boolean){
  const current=history();
  if(!eligible){reset();return current+'<article data-rebirth-eligible="false">🔒 '+F('Перерождение после завершения всех семи регионов и сдачи последнего задания.','Rebirth unlocks after all seven regions and the final report.')+'</article>';}
  if(!open)return current+'<article data-rebirth-eligible="true"><b>'+F('Добровольное перерождение','Optional rebirth')+'</b><small>'+F('Останься в текущем мире или начни новый цикл. Само ничего не сбросится.','Stay in this world or start a new cycle. Nothing resets automatically.')+'</small>'+button('open',F('Посмотреть условия','Preview rebirth'),!atHome)+'<small>'+(!atHome?F('Вернись к Последнему рубежу. Активное нападение нужно завершить.','Return to Last refuge and finish any active raid.'):'')+'</small></article>';
  const choices=codes.map(k=>'<button data-act="rebirth:boon-'+k+'" aria-pressed="'+(selected===k)+'"><span>'+F(...names[k])+' · +3 '+F(...FL_STATS[FL_REBIRTH_BOONS[k]])+'</span><span>'+(selected===k?'✓':'›')+'</span></button>').join('');
  let details='';
  if(preview){
   const factors=flRebirthCombatFactors(preview.cycle);
   const h=JSON.parse(preview.backupRaw),stats=(h.v===4?h.active.hero.stats:h.hero.stats) as Stats;
   details='<article data-rebirth-preview data-revision="'+number(preview.revision)+'"><b>'+F('Новый цикл ','New cycle ')+textCycle(preview.cycle)+'</b><small>'+F('Урон врагов: ','Enemy damage: ')+pct(factors.enemy)+'% · '+F('Урон героя: ','Hero damage: ')+pct(factors.hero)+'% '+F('от первого цикла','of first cycle')+'</small><small>'+F('Сохраняется 25% постоянных статов (округление вниз), с ограничениями; выбранный дар даёт +3 до ограничения.','Retains 25% of permanent stats (rounded down), capped; chosen boon adds +3 before cap.')+'</small><div data-rebirth-stats>'+keys.map(k=>'<div><b>'+F(...FL_STATS[k])+'</b> <span>'+number(stats[k])+' → '+number(preview!.stats[k])+'</span> <small>'+F('Лимит ','Cap ')+FL_REBIRTH_STAT_CAP[k]+'</small></div>').join('')+'</div><small>'+F('Сброс: уровни, опыт, золото, кристаллы, души, ресурсы, оружие и уровни оружия, экипировка (включая плащ), питомец, вампиризм, задания, контракты, открытия и улучшения бастионов. Начнёшь в Зелёных землях с мечом и одним слотом. История циклов сохранится.','Reset: levels, XP, gold, crystals, souls, materials, weapons and upgrades, gear (including mantle), pet, lifesteal, quests, contracts, world unlocks and fortifications. Start in Green Lands with sword and one slot. Cycle history is retained.')+'</small></article>'+button('export',F('Скачать резервную копию','Download backup'))+(exported?'<article role="status">'+F('Браузеру передана точная копия сохранения. Продолжай только если она сохранена.','The exact backup was handed to your browser. Proceed only once saved.')+'</article><button data-act="rebirth:ack" aria-pressed="'+ack+'"><span>'+F('Копия сохранена. Я понимаю, что сброс необратим в текущем цикле.','Backup saved. I understand this resets the current cycle.')+'</span><span>'+(ack?'✓':'□')+'</span></button>':'')+button('confirm',F('Начать новый цикл','Start new cycle'),!exported||!ack);
  }
  return '<article data-rebirth-eligible="true" data-rebirth-open><b>'+F('Выбери дар следующего цикла','Choose the next cycle boon')+'</b><small>'+F('Это только предварительный просмотр. До подтверждения прогресс остаётся прежним.','Preview only. Progress stays unchanged until confirmation.')+'</small><div class="flRows">'+choices+'</div></article>'+details+(error?'<article role="alert" data-rebirth-error>'+error+'</article>'+(!preview&&callbacks.save?button('save',F('Явно сохранить текущий прогресс','Save current progress explicitly')):''):'')+button('cancel',F('Отмена · сохранить текущий цикл','Cancel · stay in current cycle'));
 }
 function action(a:string){
  if(a==='open'){reset();open=true;return false;}
  if(a==='cancel'){reset();return false;}
  if(a==='save'&&open&&callbacks.save){if(callbacks.save()){selected=null;preview=null;exported=false;ack=false;error='';}else error=F('Сохранение не записано. Новый цикл не начат.','Save not written. New cycle not started.');return false;}
  if(!open)return false;
  if(a.startsWith('boon-')){const k=a.slice(5) as FlRebirthBoon;if(!codes.includes(k))return false;selected=k;preview=callbacks.preview(k);exported=false;ack=false;error=preview?'':F('Предпросмотр недоступен. Вернись к рубежу и сохрани прогресс.','Preview unavailable. Return to the refuge and save progress.');return false;}
  if(a==='export'&&preview){exported=(callbacks.exportBackup??exportDownload)(preview.backupRaw,'last-bastion-cycle-'+textCycle(preview.cycle)+'-before-rebirth.json');ack=false;error=exported?'':F('Не удалось начать скачивание. Повтори попытку.','Download failed to start. Retry.');return false;}
  if(a==='ack'&&exported){ack=!ack;return false;}
  if(a==='confirm'&&preview&&selected&&exported&&ack){
   const capture:FlRebirthConfirm={region:'rebirth',confirm:true,revision:preview.revision,boon:selected,backupRaw:preview.backupRaw};
   if(callbacks.confirm(capture)){reset();return true;}
   preview=null;exported=false;ack=false;error=F('Сохранение изменилось или недоступно. Новый цикл не начат. Выбери дар заново.','Save changed or is unavailable. New cycle not started. Choose a boon again.');return false;
  }return false;
 }
 return {render,action,reset,isOpen:()=>open};
}
