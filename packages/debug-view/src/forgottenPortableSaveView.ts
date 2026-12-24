import {FL_PORTABLE_KEYS,FL_PORTABLE_MAX_BYTES,flExportPortableSave,flInspectPortableSave,flImportPortableSave,type FlPortablePreview,type FlPortableLockRequest,type FlPortableImportResult} from '../../core/src/forgottenPortableSave';

type Localize=(ru:string,en:string)=>string;
type Notice=[string,string];
/** Standalone Forgotten Lands menu-only transfer; no profile/album sync or automatic gameplay launch. */
export function installForgottenPortableSave(button:HTMLButtonElement,home:HTMLElement,F:Localize,refreshPrimaryModes:()=>void){
 const launcher=document.createElement('button');launcher.id='flPortableOpen';launcher.type='button';
 const nav=button.closest('#modePrimary');if(!nav)return;
 nav.insertAdjacentElement('afterend',launcher);
 launcher.setAttribute('aria-haspopup','dialog');
 const style=document.createElement('style');style.textContent=`
#flPortableOpen{width:100%;text-align:left;margin:0 0 7px;font-size:12px;padding:9px 11px;min-height:40px;border-radius:9px;background:#24362c;color:#f6daa0;border:1px solid #997d4c}
#flPortableDialog{box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:16px;margin:auto;color:#f2e3c7;background:#26302d;border:1px solid #b89455;border-radius:14px;text-align:left;box-shadow:0 16px 48px #000b;z-index:10000}
#flPortableDialog::backdrop{background:#1119}
#flPortableDialog h2{font-size:17px;margin:0 0 9px;color:#ffe2a3}
#flPortableDialog p{font-size:13px;line-height:1.45;margin:8px 0}
#flPortableDialog button{min-height:44px;width:100%;margin:5px 0;padding:8px;border-radius:8px;overflow-wrap:anywhere}
#flPortableDialog button:focus-visible,#flPortableOpen:focus-visible{outline:2px solid #ffde88;outline-offset:2px}
#flPortableDialog button:disabled{opacity:.48;cursor:not-allowed}
#flPortableDialog pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:12px;line-height:1.55;padding:10px;background:#18241e;border:1px solid #596b50;border-radius:8px;margin:9px 0}
#flPortableDialog [hidden]{display:none!important}
#flPortableStatus{min-height:1.4em;color:#ffde9d}
#flPortableClose{background:#42453c;color:#f7e2bf}
`;document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='flPortableDialog';dialog.setAttribute('aria-labelledby','flPortableTitle');dialog.setAttribute('aria-describedby','flPortableHint');
 dialog.innerHTML='<h2 id="flPortableTitle"></h2><p id="flPortableHint"></p><div><button id="flPortableExport" type="button"></button><button id="flPortableDownload" type="button" hidden></button><button id="flPortableChoose" type="button"></button><input id="flPortableFile" type="file" accept=".json,application/json" hidden></div><pre id="flPortablePreview" hidden></pre><p id="flPortableWarning"></p><button id="flPortableConfirm" type="button" hidden></button><p id="flPortableStatus" role="status" aria-live="polite"></p><button id="flPortableClose" type="button"></button>';
 document.body.append(dialog);
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>dialog.querySelector<T>('#'+id)!;
 const prepare=el<HTMLButtonElement>('flPortableExport'),download=el<HTMLButtonElement>('flPortableDownload'),choose=el<HTMLButtonElement>('flPortableChoose'),input=el<HTMLInputElement>('flPortableFile'),confirm=el<HTMLButtonElement>('flPortableConfirm'),close=el<HTMLButtonElement>('flPortableClose'),previewEl=el('flPortablePreview');
 previewEl.tabIndex=-1;
 let epoch=0,reading=false,importing=false,selectedRaw:string|null=null,downloadRaw:string|null=null,preview:FlPortablePreview|null=null,notice:Notice=['',''];
 const atMenu=()=>!home.hidden&&!home.inert;
 const current=(ticket:number)=>dialog.open&&ticket===epoch&&atMenu();
 const setNotice=(ru:string,en:string)=>{notice=[ru,en];el('flPortableStatus').textContent=F(ru,en);};
 const occupancy=():'empty'|'occupied'|'unavailable'=>{try{return FL_PORTABLE_KEYS.every(k=>localStorage.getItem(k)===null)?'empty':'occupied';}catch{return 'unavailable';}};
 const canLock=()=>typeof navigator.locks?.request==='function';
 function region(id:string){
  switch(id){case 'green':return F('Зелёные земли','Green Lands');case 'deadforest':return F('Мёртвый лес','Dead Forest');case 'crystal':return F('Кристальные шахты','Crystal Mines');case 'marsh':return F('Проклятые болота','Cursed Marsh');case 'winter':return F('Ледяные горы','Frost Mountains');case 'fire':return F('Огненные земли','Fire Lands');case 'chaos':return F('Земли хаоса','Chaos Lands');default:return id;}
 }
 function previewText(p:FlPortablePreview){
  const s=p.summary;
  const source=p.fileSource===null?F('Исходное сохранение без метки источника','Raw save without source label'):p.fileSource.endsWith('-backup')?F('Резервная копия (метка в файле)','Recovered backup (file label)'):F('Основная копия (метка в файле)','Primary save (file label)');
  const date=p.fileExportedAt===null?F('Дата экспорта не указана','No export date supplied'):F('Экспорт по данным файла: ','File-declared export: ')+new Date(p.fileExportedAt).toISOString();
  return [region(s.region)+' · '+F('Уровень ','Level ')+s.level+' · '+F('Цикл ','Cycle ')+s.cycle,
   'XP: '+s.xp+' · '+F('Оружие: ','Weapons: ')+s.equipped+'/'+s.unlockedSlots+' · v'+s.version,
   F('Золото: ','Gold: ')+s.gold+' · '+F('Руда: ','Ore: ')+s.ore+' · '+F('Древесина: ','Wood: ')+s.wood,
   F('Кристаллы: ','Crystals: ')+s.crystals+' · '+F('Души: ','Souls: ')+s.souls+' · '+F('Осколки: ','Shards: ')+s.shards,
   source,date].join('\n');
 }
 function render(){
  launcher.textContent=F('Перенос сохранения Забытых земель','Transfer Forgotten Lands save');
  el('flPortableTitle').textContent=F('Перенос Забытых земель','Transfer Forgotten Lands');
  el('flPortableHint').textContent=F('Скачай локальную копию героя и мира. На другом устройстве можно восстановить её только в пустом браузере. Это не облачная синхронизация; альбом приключений и другие режимы не переносятся.','Download a local copy of your hero and world. Restore it on another device only in a browser with no Forgotten Lands save. Not cloud sync; the Adventure Album and other modes are not included.');
  prepare.textContent=F('Подготовить файл сохранения','Prepare save file');download.textContent=F('Скачать JSON','Download JSON');
  choose.textContent=F('Выбрать JSON для восстановления','Choose JSON to restore');confirm.textContent=F('Восстановить в пустом браузере','Restore into empty browser');close.textContent=F('Закрыть','Close');
  previewEl.hidden=preview===null;previewEl.textContent=preview?previewText(preview):'';
  download.hidden=downloadRaw===null;confirm.hidden=selectedRaw===null;
  const state=dialog.open?occupancy():'empty';
  el('flPortableWarning').textContent=state==='occupied'?F('В этом браузере уже есть сохранение, даже если оно повреждено. Восстановление запрещено. Ничего не удаляется и не объединяется.','This browser already contains a save, even if damaged. Restore is blocked. Nothing is deleted or merged.'):state==='unavailable'?F('Хранилище браузера недоступно.','Browser storage is unavailable.'):!canLock()?F('Браузер не поддерживает безопасную блокировку сохранения. Восстановление недоступно.','This browser cannot acquire the required save lock. Restore is unavailable.'):F('Подтверждение запишет проверенный файл и его резервную копию только если сохранений нет.','Confirm writes the validated save and a backup only if all save keys are empty.');
  prepare.disabled=choose.disabled=download.disabled=reading||importing;input.disabled=reading||importing;
  confirm.disabled=reading||importing||selectedRaw===null||state!=='empty'||!canLock();close.disabled=importing;
  dialog.setAttribute('aria-busy',String(reading||importing));el('flPortableStatus').textContent=F(...notice);
 }
 function reset(){epoch++;reading=false;importing=false;selectedRaw=downloadRaw=null;preview=null;notice=['',''];input.value='';}
 function clearSelection(){selectedRaw=downloadRaw=null;preview=null;input.value='';}
 launcher.onclick=()=>{if(!atMenu()||dialog.open)return;reset();try{dialog.showModal();render();prepare.focus();}catch{reset();}};
 close.onclick=()=>{if(!importing)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(importing)e.preventDefault();});
 dialog.addEventListener('close',()=>{if(dialog.open)return;reset();render();if(atMenu())launcher.focus();});
 prepare.onclick=()=>{
  if(!dialog.open||!atMenu()||reading||importing)return;clearSelection();
  try{
   const result=flExportPortableSave(localStorage);
   if(!result.ok){const messages:Record<typeof result.reason,Notice>={empty:['Сохранения ещё нет.','There is no save yet.'],invalid:['Сохранение повреждено.','Save is invalid.'],unavailable:['Хранилище недоступно.','Storage unavailable.'],tooLarge:['Файл слишком большой.','Save file is too large.']};setNotice(...messages[result.reason]);}
   else{downloadRaw=result.raw;preview=result.preview;setNotice('Копия проверена. Можно скачать файл.','Save validated. You can download the file.');}
  }catch{setNotice('Не удалось прочитать сохранение.','Could not read the save.');}
  render();
 };
 download.onclick=()=>{
  if(!dialog.open||!atMenu()||reading||importing||downloadRaw===null)return;
  let url:string|null=null;try{
   url=URL.createObjectURL(new Blob([downloadRaw],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='last-bastion-forgotten-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();
   setNotice('Файл передан браузеру для скачивания.','File handed to the browser for download.');
  }catch{setNotice('Не удалось начать скачивание.','Could not start download.');}
  finally{if(url!==null){const release=url;setTimeout(()=>URL.revokeObjectURL(release),10000);}}
 };
 choose.onclick=()=>{if(dialog.open&&atMenu()&&!reading&&!importing){input.value='';input.click();}};
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';if(!file||!dialog.open||!atMenu()||importing)return;
  clearSelection();const ticket=++epoch;reading=true;setNotice('Проверяем выбранный файл…','Checking selected file…');render();
  try{
   if(file.size>FL_PORTABLE_MAX_BYTES){if(current(ticket))setNotice('Файл слишком большой (максимум 6 МБ).','File is too large (6 MB maximum).');return;}
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());if(!current(ticket))return;
   const result=flInspectPortableSave(raw);
   if(!result.ok){setNotice('Файл не является корректным сохранением. Ничего не изменено.','Invalid Forgotten Lands save. Nothing changed.');return;}
   selectedRaw=raw;preview=result.candidate.preview;setNotice('Файл проверен. Проверь героя и подтверди восстановление.','File validated. Review the hero and confirm restore.');
  }catch{if(current(ticket))setNotice('Не удалось прочитать JSON в UTF-8. Ничего не изменено.','Could not read UTF-8 JSON. Nothing changed.');}
  finally{if(current(ticket)){reading=false;render();if(preview!==null)previewEl.focus();}}
 };
 confirm.onclick=async()=>{
  if(!dialog.open||!atMenu()||selectedRaw===null||reading||importing||occupancy()!=='empty'||!canLock())return;
  const raw=selectedRaw,ticket=++epoch;importing=true;setNotice('Проверяем блокировку и записываем сохранение…','Checking lock and writing save…');render();
  let result:FlPortableImportResult;
  try{
   const request:FlPortableLockRequest=(name,options,cb)=>navigator.locks.request(name,options,(lock):FlPortableImportResult=>current(ticket)?cb(lock):{ok:false,reason:'cancelled'});
   result=await flImportPortableSave(localStorage,request,raw,true);
  }catch{result={ok:false,reason:'lockUnavailable'};}
  if(result.ok){refreshPrimaryModes();}
  if(!current(ticket))return;
  importing=false;
  if(result.ok){selectedRaw=null;preview=result.preview;setNotice('Сохранение восстановлено. Закрой окно и продолжи игру.','Save restored. Close this window and resume the game.');}
  else{
   const messages:Record<typeof result.reason,Notice>={
    cancelled:['Восстановление отменено.','Restore cancelled.'],lockUnavailable:['Безопасная блокировка недоступна. Проверь сохранения перед повтором.','Save lock unavailable. Check local saves before retrying.'],busy:['Сохранение занято другой вкладкой. Закрой её и повтори.','Another tab holds the save lock. Close it and retry.'],occupied:['В браузере уже есть сохранение. Восстановление запрещено.','This browser already has a save. Restore blocked.'],conflict:['Данные изменились во время записи. Проверь сохранение.','Data changed during restore. Check the save.'],write:['Не удалось записать файл. Проверь хранилище браузера.','Could not write save. Check browser storage.'],verify:['Не удалось подтвердить запись. Проверь сохранение.','Could not verify save. Check local saves.'],rollback:['Запись прервана; часть данных могла остаться. Не удаляй исходный файл.','Restore interrupted; some data may remain. Keep your original file.'],invalid:['Файл больше не проходит проверку.','File no longer passes validation.'],tooLarge:['Файл слишком большой.','File is too large.']};
   setNotice(...messages[result.reason]);
  }
  render();
 };
 addEventListener('lb-language-change',render);
 addEventListener('storage',e=>{if(dialog.open&&(e.key===null||FL_PORTABLE_KEYS.some(k=>k===e.key)))render();});
 addEventListener('pagehide',()=>{if(dialog.open){reset();dialog.close();}});
 render();
}
