import {ARENA_CUP_PARAM,parseCupShare,parseCupShareInput,cupShareCode,cupShareLink,compareCupShare,type CupShare} from './arenaCupShare';
import { ARENA_KEY, ARENA_HEROES, ARENA_ENEMIES, ARENA_GEAR, ARENA_CUPS, ARENA_GAUNTLET, beginGauntlet, advanceGauntlet, gauntletPending, abandonGauntlet, arenaCup, arenaTotalXp, arenaGearOffer, arenaGearAlternative, beginCup, MASTERY_UNLOCK, readArena, combatStats, beginDuel, purchaseGear,
  duelTurn, allowed, canAim, incoming, opponentIndex, arenaDivision, arenaOwns, gearUnlock, expandedStyle, arenaGroup, type ArenaGroup, type ArenaHero, type ArenaAction, type GearId, type Fight, type ArenaArchivedDuel } from './arena';

import { getLocale, t } from './localization';
import {ARENA_BADGES,ARENA_BADGE_INFO,earnedArenaBadges} from './arenaBadges';
import { itemIcon } from './itemIcons';
import {practiceForecast} from './arenaForecast';
const GEAR_ART:Record<GearId,string>={blade:'iron_sword',axe:'battle_axe',vest:'tunic',plate:'titan_plate',ring:'iron_ring',amulet:'amulet_vigor',fang:'vampire_maw',swift:'wind_blade',wall:'fortress_wall',light:'shadow_veil',sigil:'sage_crown',focus:'tome_power',legend_blade:'inferno_blade',legend_plate:'glacier_plate',legend_charm:'bastion_crown'};

// Turn logs may contain several sentences, each with its own translation pattern.
const arenaLog=(raw:string)=>{
 if(getLocale()==='en'&&raw==='Испытание началось. Условия кубка действуют с первого хода.')return 'Cup started. Its rules apply from the first turn.';
 const full=t(raw);
 return getLocale()==='en'&&/[А-Яа-яЁё]/u.test(full)?raw.split(/(?<=\.)\s+/u).map(part=>t(part)).join(' '):full;
};
const HEROES = Object.keys(ARENA_HEROES) as ArenaHero[];
const ENEMY_ART = ['stoneguard','huntress','chronist','warrior'];
const enemyArt=(index:number)=>ARENA_ENEMIES[index]?.art??ENEMY_ART[index]??'warrior';
const enemyName=(index:number)=>{const e=ARENA_ENEMIES[index];return getLocale()==='en'?e.nameEn??t(e.name):e.name;};
const enemyPlan=(index:number)=>{const e=ARENA_ENEMIES[index];return getLocale()==='en'?e.planEn??t(e.plan):e.plan;};
const divisionName=(index:number)=>arenaDivision(index)[getLocale()==='en'?'en':'ru'];
const gearName=(g:typeof ARENA_GEAR[number])=>getLocale()==='en'&&'nameEn' in g?g.nameEn:t(g.name);
const escape = (s:string) => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const SKILL_HINT:Partial<Record<ArenaHero,readonly [string,string]>> = {
  warrior: ['Удар по соседу пробивает стойку.', 'Удар слабее, зато прикрывает от ответа.'],
  archer: ['Стрела и шаг назад, если есть место.', 'Удар сильнее и дальше, но без отскока.'],
  ravna: ['Атакует соседа и защищается.', 'Подставляет щит: сильнее бьёт в ответ на атаку.'],
  mirra: ['Разряд достаёт на три клетки.', 'Пробивает стойку с двух клеток.'],
  lera: ['Выбери свободную клетку: дракон бьёт рядом два хода.', 'Выбери клетку рядом с врагом: одна вспышка вместо призыва.'],
};
const heroName=(id:ArenaHero)=>{const h=ARENA_HEROES[id];return getLocale()==='en'&&'nameEn' in h?h.nameEn:t(h.name);};
const heroRole=(id:ArenaHero)=>{const h=ARENA_HEROES[id];return getLocale()==='en'&&'roleEn' in h?h.roleEn:t(h.role);};
const skillName=(id:ArenaHero,alt:boolean)=>getLocale()==='en'?(expandedStyle(id,alt)?.nameEn??t(alt?ARENA_HEROES[id].alt:ARENA_HEROES[id].skill)):(alt?ARENA_HEROES[id].alt:ARENA_HEROES[id].skill);
const skillHint=(id:ArenaHero,alt:boolean)=>{const s=expandedStyle(id,alt);return s?(getLocale()==='en'?s.hintEn:s.hint):t(SKILL_HINT[id]?.[alt?1:0]??'');};
const gearText = (g:typeof ARENA_GEAR[number]) => {
 const en=getLocale()==='en';
 return [g.damage?'+ '+g.damage+(en?' damage':' урон'):'',g.hp?'+ '+g.hp+(en?' HP':' ОЗ'):'',g.stamina?'+ '+g.stamina+(en?' stamina':' выносливость'):''].filter(Boolean).join(' · ');
};
function arenaTurnHistory(f:Pick<Fight,'turns'>|undefined|null,open:boolean,archived=false){
 const turns=f?.turns;if(!turns?.length)return '';
 const en=getLocale()==='en',names:Record<ArenaAction,string>=en?{advance:'Advance',retreat:'Retreat',quick:'Quick strike',heavy:'Heavy strike',guard:'Guard',skill:'Skill'}:{advance:'Вперёд',retreat:'Назад',quick:'Быстрый удар',heavy:'Тяжёлый удар',guard:'Защита',skill:'Умение'};
 const delta=(before:number,after:number)=>before+' → '+after,rows=[...turns].reverse().map(r=>'<article '+(archived?'data-ar-archive-turn':'data-ar-turn')+'="'+r.round+'"><b>'+ (en?'Turn ':'Ход ')+r.round+' · '+names[r.action]+(r.cell===undefined?'':(en?' · cell ':' · клетка ')+(r.cell+1))+'</b><small>'+(en?'Enemy intent: ':'Намерение врага: ')+names[r.intent]+'</small><small>'+(en?'Your HP ':'Твои ОЗ ')+delta(r.before.hp,r.after.hp)+' · '+(en?'Enemy HP ':'ОЗ врага ')+delta(r.before.enemyHp,r.after.enemyHp)+'</small><small>'+(en?'Stamina ':'Силы ')+delta(r.before.stamina,r.after.stamina)+' · '+(en?'Distance ':'Дистанция ')+delta(r.before.gap,r.after.gap)+'</small><small>'+escape(arenaLog(r.log))+'</small></article>').join('');
 return '<details class="ar-turn-history" '+(open?'open':'')+'><summary>'+(en?'Last turns':'Последние ходы')+' · '+turns.length+'</summary>'+rows+'</details>';
}
function arenaArchive(entries:readonly ArenaArchivedDuel[]|undefined,open:boolean){
 if(!entries?.length)return '';
 const en=getLocale()==='en',result={won:en?'Victory':'Победа',lost:en?'Defeat':'Поражение',draw:en?'Draw':'Ничья'},modes={ladder:en?'Ladder':'Турнир',practice:en?'Practice':'Тренировка',cup:en?'Cup':'Кубок',gauntlet:en?'Endurance':'Выносливость'};
 return '<details class="ar-archive" '+(open?'open':'')+'><summary>'+(en?'Previous duels':'Предыдущие дуэли')+' · '+entries.length+'</summary>'+[...entries].reverse().map((r,i)=>'<section data-ar-archive="'+i+'"><b>'+escape(enemyName(r.opponent))+' · '+result[r.status]+'</b><small>'+modes[r.mode]+(r.cup?' · '+escape(en?arenaCup(r.cup)!.en:arenaCup(r.cup)!.ru):r.stage===undefined?'':' · '+(r.stage+1)+'/3')+' · '+r.rounds+(en?' turns':' ходов')+' · '+(en?'HP ':'ОЗ ')+r.final.hp+'</small>'+arenaTurnHistory(r,false,true)+'</section>').join('')+'</details>';
}
export function installArena(root:HTMLElement, openButton:HTMLButtonElement, menu:HTMLElement, art:Record<string,string>, campaignXp: (hero:ArenaHero)=>number = ()=>0, onChanged:()=>void = ()=>{}, onDuel:(hero:ArenaHero,opponent:number,won:boolean,id:string)=>void = ()=>{}) {
  const read = () => { try { return localStorage.getItem(ARENA_KEY); } catch { return null; } };
  let profile=readArena(read(),campaignXp), aim=false, unavailable=false;
  let friendCup:CupShare|null=null,cupShareOutput='',cupShareError=false;
  try{friendCup=parseCupShare(new URL(location.href).searchParams.get(ARENA_CUP_PARAM));}catch{}
  let impact:{hero:ArenaHero;player:number;enemy:number}|null=null;
  const persist=()=>{try{localStorage.setItem(ARENA_KEY,JSON.stringify(profile));unavailable=false;}catch{unavailable=true;}};
  const portrait=(key:string, cls='')=>art[key]?'<img class="'+cls+'" src="'+escape(art[key])+'" alt="">':'';
  function render(keepFocus?:string) {
    const turnsOpen=root.querySelector<HTMLDetailsElement>('.ar-turn-history:not(.ar-archive .ar-turn-history):not(.ar-forecast)')?.open??false,archiveOpen=root.querySelector<HTMLDetailsElement>('.ar-archive')?.open??false,forecastOpen=root.querySelector<HTMLDetailsElement>('.ar-forecast')?.open??false;
    const id=profile.hero, p=profile.heroes[id], h=ARENA_HEROES[id], f=p.fight, active=f?.status==='active', pending=gauntletPending(p);
    const slot=opponentIndex(p),rival=ARENA_ENEMIES[slot],cup=arenaCup(f?.cup),stats=combatStats(id,p,undefined,pending||active&&!!f?.gauntlet);
    const skill=skillName(id,p.alt), skillTip=skillHint(id,p.alt), effect=expandedStyle(id,p.alt)?.effect, extra=campaignXp(id), total=arenaTotalXp(p)+extra;
    const en=getLocale()==='en';
    const cupBrief=cup?.id==='discipline'?(en?'No heavy attacks':'Без тяжёлых ударов'):cup?.id==='tempo'?(en?'Guard restores stamina':'Стойка восстанавливает силы'):cup?.id==='legend'?(en?'75% starting HP · 35 turns':'75% ОЗ · 35 ходов'):cup?.id==='stand'?(en?'No retreat':'Без отступления'):cup?.id==='precision'?(en?'65% HP · no quick attack':'65% ОЗ · без быстрых ударов'):'';
    const groupNames:Record<ArenaGroup,string>=en?{front:'Vanguard',agile:'Skirmishers',magic:'Spellcasters'}:{front:'Передовой отряд',agile:'Ловкачи',magic:'Маги и поддержка'};
    const pick=(['front','agile','magic'] as ArenaGroup[]).map(group=>`<h3 class="ar-roster-group">${groupNames[group]}</h3><div class="ar-roster">${HEROES.filter(k=>arenaGroup(k)===group).map(k=>{const s=profile.heroes[k];return `<button type="button" data-ar="hero:${k}" aria-pressed="${k===id}" class="ar-hero">${portrait(k)}<span><b>${heroName(k)}</b><small>${s.wins}/${ARENA_ENEMIES.length} ${en?'wins':'побед'}</small></span></button>`;}).join('')}</div>`).join('');
    const selected=`<div class="ar-selected">${portrait(id)}<div><b>${heroName(id)}</b><small>${heroRole(id)}</small><small>${stats.maxHp} ${en?'HP':'ОЗ'} · ${stats.damage} ${en?'damage':'урон'} · ${en?'reach':'дальность'} ${h.range}</small><small class="ar-selected-skill">${skill}: ${skillTip}</small></div></div>`;
    let screen='';
    if (active && f) {
      const now=incoming(p);
      const intent=(en?{quick:'Quick Strike',heavy:'Heavy Strike',guard:'Guard',advance:'Advance',retreat:'Retreat'}:
        {quick:'Быстрый удар',heavy:'Тяжёлый удар',guard:'Уйдёт в защиту',advance:'Шагнёт вперёд',retreat:'Отступит'})[now.type];
      const gap=f.e-f.p;
      const inReach=gap<=h.range;
      const advice=now.counter?(en?'Counter stance: wait, or pierce the guard to cancel the counter.':'Контратака из стойки: пережди или пробей защиту.'):now.drain?(en?'A landed strike drains stamina. Guard to reduce the drain, or step out of reach if allowed.':'Попадание отнимет выносливость. Защищайся, чтобы снизить потерю, или выйди из дальности, если разрешено.'):now.steps===2?(en?'Opponent closes two cells. Plan the next distance.':'Соперник приблизится на две клетки. Учитывай новую дистанцию.'):aim?'Выбери подсвеченную клетку.':now.damage>=f.hp&&allowed(id,p,'retreat')&&gap===now.range?'Шаг назад выведет тебя из дальности удара.'
        :now.type==='heavy'?'Тяжёлый удар: защита режет урон пополам.'
        :!inReach&&now.type==='advance'?'Враг приближается. Шагни навстречу или восстанови силы в защите.'
        :now.type==='guard'?'Враг прикроется. Можно восстановить силы или сменить дистанцию.'
        :!inReach?'Подойди ближе, чтобы достать врага.':'Ты в дальности. Выбери удар или защити себя от ответа.';
      const attackHint=(cost:number,damage:number)=>!inReach?'Слишком далеко':f.stamina<cost?'Не хватает сил':`${damage} ${en?'damage':'урона'} · ${cost} ${en?'stamina':'сил'}`;
      const list: [ArenaAction,string,string,()=>boolean][] = [
        ['advance','Вперёд','на 1 клетку',()=>allowed(id,p,'advance')],['retreat','Назад',cup?.id==='stand'?(en?'Cup rule: disabled':'По правилу кубка недоступен'):'на 1 клетку',()=>allowed(id,p,'retreat')],
        ['quick','Быстрый удар',cup?.id==='precision'?(en?'Cup rule: disabled':'По правилу кубка недоступен'):attackHint(1,stats.damage),()=>allowed(id,p,'quick')],['heavy','Тяжёлый удар',cup?.id==='discipline'?(en?'Cup rule: disabled':'По правилу кубка недоступен'):attackHint(3,stats.damage+9),()=>allowed(id,p,'heavy')],
        ['guard','Защита',cup?.id==='tempo'?(en?'½ damage, +2 stamina':'½ урона, +2 выносл.'):'½ урона, +1 выносл.',()=>true],['skill',aim?'Отменить прицел':skill,f.cooldown?(en?'Ready next turn':'Готов через ход'):f.stamina<3?'Не хватает сил':f.dragon?'Дракончик уже в бою':!allowed(id,p,'skill')?'Слишком далеко':'3 силы',()=>allowed(id,p,'skill')],
      ];
      const forecast=practiceForecast(id,p),actionNames:Record<ArenaAction,string>={advance:en?'Advance':'Вперёд',retreat:en?'Retreat':'Назад',quick:en?'Quick strike':'Быстрый удар',heavy:en?'Heavy strike':'Тяжёлый удар',guard:en?'Guard':'Защита',skill:skill};
      const forecastHtml=forecast.length?'<details class="ar-turn-history ar-forecast" '+(forecastOpen?'open':'')+'><summary>'+(en?'Training: compare possible moves':'Тренировка: сравнить варианты хода')+'</summary><small>'+(en?'One-turn forecast, no move is made. Only available in unranked practice.':'Прогноз одного хода, действие не выполняется. Только в тренировке без наград.')+'</small>'+forecast.map(r=>'<article data-ar-forecast="'+r.action+(r.cell===undefined?'':':'+r.cell)+'"><b>'+escape(actionNames[r.action]+(r.cell===undefined?'':(en?' · cell ':' · клетка ')+(r.cell+1)))+'</b><small>'+(en?'Your HP ':'Твои ОЗ ')+f.hp+' → '+r.hp+' · '+(en?'Enemy HP ':'ОЗ врага ')+f.enemyHp+' → '+r.enemyHp+'</small><small>'+(en?'Stamina ':'Силы ')+f.stamina+' → '+r.stamina+' · '+(en?'Distance ':'Дистанция ')+gap+' → '+r.gap+(r.status==='won'?' · '+(en?'Victory':'Победа'):r.status==='lost'?' · '+(en?'Defeat':'Поражение'):r.status==='draw'?' · '+(en?'Draw':'Ничья'):'')+'</small><small>'+(en?'Enemy stamina ':'Силы врага ')+f.enemyStamina+' → '+r.enemyStamina+' · '+(r.cooldown?(en?'Skill ready in '+r.cooldown+' turn':'Умение через '+r.cooldown+' ход'):(en?'Skill ready':'Умение готово'))+(r.dragonTurns?' · '+(en?'Dragon turns: ':'Ходов дракона: ')+r.dragonTurns:'')+'</small><small>'+escape(arenaLog(r.log))+'</small><button type="button" data-ar="forecast:'+r.action+(r.cell===undefined?'':':'+r.cell)+'">'+(en?'Use this move':'Выбрать этот ход')+'</button></article>').join('')+'</details>':'';
      const meter=(name:string,val:number,m:number)=>`<div class="ar-meter"><span>${name} <b>${val}/${m}</b></span><progress max="${m}" value="${val}"></progress></div>`;
      const row=Array.from({length:7},(_,i)=>{
        const player=i===f.p, enemy=i===f.e, dragon=i===f.dragon?.cell, target=aim&&canAim(p,i);
        const hit=impact?.hero===id?(player?impact.player:enemy?impact.enemy:0):0;
        const badge=hit>0?`<strong class="ar-hit" data-ar-damage="${player?'player':'enemy'}" aria-hidden="true">−${hit}</strong>`:'';
        const token=(player?portrait(id,'ar-unit'):enemy?portrait(enemyArt(slot),'ar-unit'):dragon?'<span class="ar-dragon" aria-hidden="true">♦</span>':'')+(player||enemy?`<em class="ar-actor-label">${player?(en?'YOU':'ТЫ'):(en?'FOE':'ВРАГ')}</em>`:'')+badge;
        const attrs=`class="ar-cell ${player?'is-hero':enemy?'is-enemy':dragon?'is-dragon':''} ${target?'is-target':''}"`;
        return target?`<button type="button" ${attrs} data-ar="aim:${i}" aria-label="${en?'Target: tile':'Цель: клетка'} ${i+1}">${token}<small>${i+1}</small></button>`:`<div ${attrs}>${token}<small>${i+1}</small></div>`;
      }).join('');
      screen=`${f.gauntlet?`<div class="ar-cup-rule ar-endurance"><b>${en?'Endurance trial':'Испытание на выносливость'} · ${f.gauntlet.stage+1}/3</b><small>${en?'Fixed gear. HP and stamina carry over.':'Фиксированный комплект. Здоровье и силы переносятся.'}</small></div>`:''}${cup?`<div class="ar-cup-rule"><b>🏆 ${en?cup.en:cup.ru}</b><small>${en?cup.hintEn:cup.hint} · ${en?'Fixed gear':'Фиксированное снаряжение'}: ${ARENA_GEAR.filter(g=>(cup.gear as readonly string[]).includes(g.id)).map(gearName).join(' · ')}</small></div>`:''}<div class="ar-duel-head">
        ${meter(heroName(id),f.hp,stats.maxHp)} ${meter(enemyName(slot),f.enemyHp,Math.round(rival.hp*(cup?.hpMult??1)))}
      </div><div class="ar-intent"><b>${en?'Enemy':'Враг'}: ${intent}</b>${now.damage?` · ${now.damage} ${en?'damage':'урона'} · ${en?'range':'дальность'} ${now.range}`:''}${now.counter?` · ${en?'counter':'контратака'} ${now.counter}`:''}${now.drain?` · −${now.drain} ${en?'stamina':'выносл.'}`:''}${now.steps?` · ${now.steps} ${en?'cells':'клетки'}`:''}</div>
      <div class="ar-track" role="group" aria-label="${en?'Seven arena tiles':'Семь клеток арены'}">${row}</div>
      <div class="ar-round"><span>Ход ${f.round}${cup?'/'+cup.limit:''} · дистанция ${f.e-f.p}</span><span>Выносливость <b>${f.stamina}/${stats.maxStamina}</b></span></div>
      <div class="ar-actions-help">${advice}</div>
      <div class="ar-actions">${list.map(([act,name,hint,ok])=>`<button type="button" data-ar="act:${act}" ${ok()?'':'disabled'} title="${act==='skill'?skillTip:hint}">${name}<small>${hint}</small></button>`).join('')}</div>
      <p class="ar-skill-help">${skillTip}${effect?` · ${en?'Base hit':'Базовый удар'}: ${stats.damage+effect.bonus} ${en?'damage':'урона'}`:''}</p>
      <p class="ar-log" role="status">${escape(arenaLog(f.log))}</p>${forecastHtml}`;
    } else if(pending&&f?.gauntlet){
      const limit=combatStats(id,p,undefined,true);
      const next=ARENA_GAUNTLET.opponents[f.gauntlet.stage+1];
      screen=`<section class="ar-endurance ar-cup-rule"><h2>${en?'Duel won':'Бой выигран'} · ${f.gauntlet.stage+1}/3</h2><b>${en?'Next opponent':'Следующий соперник'}: ${enemyName(next)}</b><p>${f.hp}/${limit.maxHp} ${en?'HP':'ОЗ'} · ${f.stamina}/${limit.maxStamina} ${en?'stamina':'сил'}</p><p>${en?'Choose one recovery option. Your series is saved.':'Выбери один вариант восстановления. Серия сохранена.'}</p><div class="ar-gear"><button data-ar="rest:heal"><b>${en?'Heal +45% HP':'Лечение +45% ОЗ'}</b><small>${en?'Keep stamina':'Силы без изменений'} · ${Math.min(limit.maxHp,f.hp+Math.floor(limit.maxHp*ARENA_GAUNTLET.heal))}/${limit.maxHp} ${en?'HP':'ОЗ'}</small></button><button data-ar="rest:rest"><b>${en?'Rest +15% HP':'Отдых +15% ОЗ'}</b><small>${en?'Restore all stamina':'Восстановить все силы'} · ${Math.min(limit.maxHp,f.hp+Math.floor(limit.maxHp*ARENA_GAUNTLET.restHeal))}/${limit.maxHp} ${en?'HP':'ОЗ'}</small></button></div><button data-ar="abandon">${en?'End this series':'Прервать серию'}</button></section>`;
    } else {
      const next=ARENA_ENEMIES[p.wins],en=getLocale()==='en';
      const award=f?.status==='won'&&f.replay===undefined&&p.wins>0?rival:null;
      const log=f?.log.replace(/ \+\d+ жетонов · \+\d+ мастерства\.$/,'').replace(/ Тренировочная победа, без наград\.$/,'').replace(/ Кубок (?:пройден\. \+\d+ ОМ за первое прохождение\.|повторён, дополнительных наград нет\.)$/,'')??'';
      const reward=f?.gauntlet?`<p class="ar-rewards practice">${en?'Endurance record · no ladder rewards':'Результат выносливости · без наград турнира'}</p>`:award?`<div class="ar-rewards" data-ar-reward="ladder"><small>${en?'Reward for this duel':'Награда за этот бой'}</small><div><span data-reward-coins="${award.coins}"><b>+${award.coins}</b> ${en?'tokens':'жетонов'}</span><span data-reward-xp="${award.xp}"><b>+${award.xp}</b> ${en?'mastery':'мастерства'}</span></div></div>`:
        cup&&f?.status==='won'?`<div class="ar-rewards" data-ar-reward="cup"><b>🏆 ${en?cup.en:cup.ru}</b><small>${f.cupFirst===true?(en?'First victory: +':'Первая победа: +')+cup.xp+(en?' MP':' ОМ'):(en?'Record only · no extra reward':'Только рекорд · награда уже получена')}</small></div>`:
        f?.replay!==undefined&&!cup?`<p class="ar-rewards practice" data-ar-reward="practice">${en?'Training duel · no rewards':'Тренировка · без наград'}</p>`:'';
      const best=f?.gauntlet?p.gauntletBest:cup?p.cups?.[cup.id]:p.records?.[slot];
      const recordLine=f?.status==='won'&&best?`<small class="ar-record">${en?'Personal best: ':'Личный рекорд: '}${best.rounds} ${en?'turns':'ходов'} · ${best.hp}% ${en?'HP':'ОЗ'}</small>`:'';
      const techniques=f?.status==='won'&&!f.cup&&!f.gauntlet?earnedArenaBadges(f.turns??[],slot,f.hp,stats.maxHp,f.stamina):{};
      const techniquesLine=ARENA_BADGES.some(k=>techniques[k])?`<small class="ar-record">${en?'Techniques this duel: ':'Техники этого боя: '}${ARENA_BADGES.filter(k=>techniques[k]).map(k=>(en?ARENA_BADGE_INFO[k].en:ARENA_BADGE_INFO[k].ru)+' '+('★'.repeat(techniques[k]!))).join(' · ')}</small>`:'';
      const summary=f ? `<div class="ar-result ${f.status}"><b>${f.status==='won'?'Победа':f.status==='lost'?'Поражение':cup?(en?'Turn limit reached':'Лимит ходов'):'Ничья'}</b><p>${escape(arenaLog(log+(f.status!=='won'?' Жетоны и мастерство не потеряны.':'')))}</p>${reward}${recordLine}${techniquesLine}</div>`:'';
      const ladder=`<div class="ar-ladder"><span>${en?'Tournament progress':'Прогресс турнира'} <b>${p.wins}/${ARENA_ENEMIES.length}</b></span><progress aria-label="${en?'Tournament progress':'Прогресс турнира'}" max="${ARENA_ENEMIES.length}" value="${p.wins}"></progress><div class="ar-divisions">${[0,4,8].map(i=>`<div data-state="${p.wins>=i+4?'complete':p.wins>=i?'current':'locked'}"><b>${divisionName(i)}</b><small>${Math.max(0,Math.min(4,p.wins-i))}/4</small></div>`).join('')}</div></div>`;
      const shopCard=(g:typeof ARENA_GEAR[number])=>{
        const equipped=ARENA_GEAR.find(q=>q.id===p.gear[g.slot]),current=equipped?.id===g.id,collected=arenaOwns(p,g.id),locked=gearUnlock(g)>p.wins,cost=collected?0:g.price;
        const after=combatStats(id,{...p,gear:{...p.gear,[g.slot]:g.id}});
        const changes:[[number,string],[number,string],[number,string]]=[
          [after.damage-stats.damage,en?'damage':'урон'],[after.maxHp-stats.maxHp,en?'HP':'ОЗ'],[after.maxStamina-stats.maxStamina,en?'stamina':'выносливость']];
        const delta=changes.filter(([n])=>n!==0).map(([n,label])=>`${n>0?'+':'−'}${Math.abs(n)} ${label}`).join(' · ');
        const replaces=equipped&&!current?`<small class="ar-gear-replace">${en?'Replaces':'Заменяет'}: ${escape(gearName(equipped))}</small><small class="ar-net ${changes.some(([n])=>n<0)?'worse':'better'}" data-net="true">${en?'Net change':'Изменение'}: ${delta||(en?'no change':'без изменений')}</small>`:'';
        const shortfall=locked?`<small class="ar-shortfall">${en?'Unlock: ':'Откроется: '}${divisionName(gearUnlock(g))}</small>`:!current&&p.coins<cost?`<small class="ar-shortfall">${en?`Need ${cost-p.coins} more tokens`:`Не хватает ${cost-p.coins} жет.`}</small>`:'';
        return `<button type="button" data-ar="buy:${g.id}" data-equipped="${!!current}" ${current||locked||p.coins<cost?'disabled':''}><span class="ar-item-art" aria-hidden="true">${itemIcon(GEAR_ART[g.id])}</span><b>${gearName(g)}</b><small>${gearText(g)}</small>${replaces}<small>${current?(en?'Equipped':'Надето'):collected?(en?'Equip (free)':'Надеть бесплатно'):cost+(en?' tokens':' жет.')}</small>${shortfall}</button>`;
      };
      const safeOffer=arenaGearOffer(id,p),alternative=safeOffer?null:arenaGearAlternative(id,p),offer=safeOffer??alternative,recGear=offer&&ARENA_GEAR.find(g=>g.id===offer.id),oldGear=offer?.replaces&&ARENA_GEAR.find(g=>g.id===offer.replaces);
      const change=(n:number,label:string)=>n?(n>0?'+':'−')+Math.abs(n)+' '+label:'';
      const recommendation=offer&&recGear?'<section class="ar-gear-recommendation '+(alternative?'tradeoff':'')+'"><b>'+(alternative?(en?'Alternative with trade-off':'Альтернативная сборка с компромиссом'):(en?'Recommended improvement':'Рекомендуемое усиление'))+'</b><small>'+[change(offer.damage,en?'damage':'урон'),change(offer.hp,en?'HP':'ОЗ'),change(offer.stamina,en?'stamina':'выносливость')].filter(Boolean).join(' · ')+(oldGear?' · '+(en?'Replaces ':'Заменит ')+escape(gearName(oldGear))+(en?' (kept in collection)':' (останется в коллекции)'):'')+'</small>'+(alternative?'<small>'+(en?'Optional: no loss-free upgrade is available. Compare the trade-off.':'Необязательно: улучшений без потерь больше нет. Сравни плюсы и минусы.')+'</small>':'')+'<button type="button" data-ar="'+(alternative?'alternative:':'recommend:')+offer.id+'" data-rec-cost="'+offer.cost+'"><span class="ar-item-art" aria-hidden="true">'+itemIcon(GEAR_ART[offer.id])+'</span><span><b>'+escape(gearName(recGear))+'</b><small>'+(offer.cost?(en?'Buy for ':'Купить за ')+offer.cost+(en?' marks':' жет.'):(en?'Equip for free':'Надеть бесплатно'))+'</small></span></button></section>':'';
      const shop=ARENA_GEAR.filter(g=>gearUnlock(g)<=p.wins).map(shopCard).join('');
      const futureShop=ARENA_GEAR.filter(g=>gearUnlock(g)>p.wins);
      const future=futureShop.length?`<details class="ar-future"><summary>${en?'Gear in later divisions':'Снаряжение следующих лиг'} · ${futureShop.length}</summary><div class="ar-gear">${futureShop.map(shopCard).join('')}</div></details>`:'';
      const cupCount=ARENA_CUPS.filter(c=>p.cups?.[c.id]).length;
      const cupCards=`<details class="ar-cups" ${p.wins>=4?'open':''}><summary>🏆 ${en?'Mastery cups':'Кубки мастерства'} · ${cupCount}/${ARENA_CUPS.length}</summary><p>${en?'Fixed equipment for each cup. First wins grant mastery only; regular duels and your gear are unchanged.':'В каждом кубке фиксировано снаряжение. Мастерство за первую победу; обычные дуэли и твои вещи не меняются.'}</p><div class="ar-cup-list">${ARENA_CUPS.map(c=>{
        const best=p.cups?.[c.id],locked=p.wins<c.unlock;
        return `<button data-ar="cup:${c.id}" data-cleared="${!!best}" type="button" ${locked?'disabled':''}><span>🏆 <b>${en?c.en:c.ru}</b></span><small>${en?c.hintEn:c.hint}</small><small>${en?'Gear: ':'Набор: '}${ARENA_GEAR.filter(g=>(c.gear as readonly string[]).includes(g.id)).map(gearName).join(' · ')}</small><small>${locked?(en?'Unlock at ':'Откроется после ')+c.unlock+(en?' wins':' побед'):best?(en?'Best: ':'Рекорд: ')+best.rounds+(en?' turns':' ходов')+' · '+best.hp+'% '+(en?'HP':'ОЗ'):(en?'First win: +':'Первая победа: +')+c.xp+(en?' MP':' ОМ')}</small></button>`;
      }).join('')}</div></details>`;
      const shareOptions=ARENA_CUPS.filter(c=>p.cups?.[c.id]).map(c=>`<button type="button" data-ar="sharecup:${c.id}">${en?'Share':'Поделиться'} · ${en?c.en:c.ru}</button>`).join('');
      const comparison=friendCup?(() => {
        const friend=friendCup!,target=arenaCup(friend.cup)!,targetProfile=profile.heroes[friend.hero],own=targetProfile.cups?.[friend.cup],status=compareCupShare(own,friend);
        const labels=en?{unplayed:'No local record yet',ahead:'You are ahead',behind:'Friend is ahead',tied:'Tied'}:{unplayed:'Твоего рекорда пока нет',ahead:'Ты впереди',behind:'Друг впереди',tied:'Ничья'};
        const ready=targetProfile.wins>=target.unlock&&targetProfile.fight?.status!=='active'&&!gauntletPending(targetProfile);
        return `<div class="ar-cup-rule" data-ar-cup-comparison="${status}"><b>${heroName(friend.hero)} · ${en?target.en:target.ru}</b><small>${en?'Friend’s unverified target':'Цель друга (не проверена)'}: ${friend.record.rounds} ${en?'turns':'ходов'} · ${friend.record.hp}% HP</small><small>${own?(en?'Your best: ':'Твой рекорд: ')+own.rounds+' · '+own.hp+'% HP · ':''}${labels[status]}</small><button type="button" data-ar="friendcup" ${ready?'':'disabled'}>${ready?(en?'Play same cup':'Сыграть тот же кубок'):targetProfile.wins<target.unlock?(en?'Unlock after ':'Откроется после ')+target.unlock+(en?' wins':' побед'):(en?'Finish current duel first':'Сначала закончи текущий бой')}</button><button type="button" data-ar="clearcup">${en?'Clear target':'Убрать сравнение'}</button></div>`;
      })():'';
      const cupSharePanel=`<details class="ar-cups ar-cup-share" ${friendCup||cupShareOutput||cupShareError?'open':''}><summary>${en?'Cup challenge with friends':'Кубки с друзьями'}</summary><p>${en?'Compare the same hero and fixed-gear cup. Fewer turns wins; remaining HP breaks ties. Either style is allowed. No imported rewards.':'Сравнивайте одного героя в кубке с одинаковым комплектом. Меньше ходов лучше; при равенстве — больше ОЗ. Любой стиль. Чужие награды не импортируются.'}</p><div class="ar-cup-list">${shareOptions}</div>${cupShareOutput?`<label>${en?'Copy your record link':'Скопируй ссылку на рекорд'} <input data-ar-cup-output readonly value="${escape(cupShareOutput)}"></label>`:''}<label>${en?'Paste friend’s link or code':'Вставь ссылку или код друга'} <input data-ar-cup-input maxlength="500" type="text" autocomplete="off"></label><button type="button" data-ar="comparecup">${en?'Compare':'Сравнить'}</button>${cupShareError?`<small role="alert">${en?'Invalid result code':'Не удалось распознать рекорд'}</small>`:''}${comparison}</details>`;
      const badgeCount=ARENA_BADGES.reduce((n,k)=>n+(p.badges?.[k]??0),0);
      const badges=`<details class="ar-badges" ${p.wins>=4?'open':''}><summary>${en?'Technique collection':'Коллекция техник'} · ${badgeCount}/12</summary><small>${en?'Win real duels using each tactic. Bronze, silver and gold correspond to tournament divisions. Replays count; cups and endurance do not. No combat bonuses.':'Побеждай в дуэлях с каждой техникой. Бронза, серебро и золото соответствуют лигам. Повторные бои засчитываются, кубки и выносливость — нет. Без боевых бонусов.'}</small><div class="ar-badge-grid">${ARENA_BADGES.map(k=>{const info=ARENA_BADGE_INFO[k],tier=p.badges?.[k]??0;return '<article data-arena-badge="'+k+'" data-tier="'+tier+'"><b>'+info.icon+' '+(en?info.en:info.ru)+'</b><span>'+('★'.repeat(tier)+'☆'.repeat(3-tier))+'</span><small>'+(en?info.hintEn:info.hintRu)+'</small></article>';}).join('')}</div></details>`;
      const endurance=`<section class="ar-endurance ar-cup-rule"><b>${en?'Endurance trial':'Испытание на выносливость'} · 3 ${en?'duels':'боя'}</b><small>${en?'Three consecutive opponents. Fixed gear, separate record and +60 mastery once, no ladder rewards.':'Три соперника подряд. Фиксированный комплект, отдельный рекорд и +60 ОМ один раз, без наград турнира.'}</small>${p.gauntletBest?`<small>${en?'Endurance seal +60 MP · Personal record':'Знак выносливости +60 ОМ · Личный рекорд'}: ${p.gauntletBest.rounds} ${en?'turns':'ходов'} · ${p.gauntletBest.hp}% ${en?'HP':'ОЗ'}</small>`:''}<button type="button" data-ar="gauntlet" ${p.wins<ARENA_GAUNTLET.unlock?'disabled':''}>${p.wins<ARENA_GAUNTLET.unlock?(en?'Unlock after four wins':'После четырёх побед'):(en?'Start endurance trial':'Начать испытание')}</button></section>`;
      screen=`${summary}${ladder}
        ${next?`<div class="ar-next">${portrait(enemyArt(p.wins))}<div><small>${divisionName(p.wins)} · ${en?'Duel':'Дуэль'} ${p.wins+1}/${ARENA_ENEMIES.length}</small><b>${enemyName(p.wins)}</b><p>${enemyPlan(p.wins)}</p><small class="ar-nextReward">${en?'Victory reward: ':'За победу: '}+${next.coins} ${en?'tokens':'жет.'} · +${next.xp} ${en?'mastery':'мастерства'}</small></div></div><button type="button" data-ar="fight" class="ar-go">${f?.replay===undefined&&(f?.status==='lost'||f?.status==='draw')?'Реванш':'Начать дуэль'}</button>`:'<div class="ar-next"><div><b>Турнир пройден</b><p>Пройди кубки мастерства или испытай другого героя.</p></div></div>'}
        ${recommendation}${badges}${endurance}${cupCards}${cupSharePanel}
        ${p.wins ? `<details class="ar-practice" ${p.wins===ARENA_ENEMIES.length?'open':''}><summary>Тренировка: повторить пройденный бой</summary><p>Любой побеждённый соперник, без наград и изменения турнирного прогресса.</p><div class="ar-gear">${ARENA_ENEMIES.slice(0,p.wins).map((e,i)=>`<button type="button" data-ar="replay:${i}">${enemyName(i)}${p.records?.[i]?'<small>'+ (en?'Best: ':'Рекорд: ')+p.records[i]!.rounds+(en?' turns · ':' ходов · ')+p.records[i]!.hp+'% '+(en?'HP':'ОЗ')+'</small>':''}</button>`).join('')}</div></details>` : ''}
        <details class="ar-shop"><summary>Снаряжение · ${p.coins} жетонов</summary><p>${en?'Bought gear stays in your collection. Switch it for free between fights.':'Купленные вещи остаются в коллекции. Меняй их бесплатно между боями.'}</p><div class="ar-gear">${shop}</div>${future}</details>`;
    }
    root.innerHTML=`<style>
      #arena .ar-badges{padding:10px;border:1px solid #9b8051;border-radius:9px;background:#30291f}#arena .ar-badges summary{cursor:pointer;color:#f4d995;font-weight:750}#arena .ar-badges small{display:block;color:#e0d4bb;font-size:12px;line-height:1.4;margin-top:4px}#arena .ar-badge-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:7px}#arena .ar-badge-grid article{padding:7px;background:#251f19;border:1px solid #6c5940;border-radius:7px}#arena .ar-badge-grid article[data-tier="3"]{border-color:#f3d577}#arena .ar-badge-grid b,#arena .ar-badge-grid span{display:block}#arena .ar-badge-grid span{color:#edbd5f}#arena .ar-endurance{display:grid;gap:6px}#arena .ar-endurance button{min-height:44px}#arena .ar-endurance .ar-gear{grid-template-columns:repeat(2,minmax(0,1fr))}#arena .ar-endurance p{margin:4px 0}#arena .ar-selected{display:flex;align-items:center;gap:10px;background:#29231f;border:1px solid #8d6841;border-radius:10px;padding:9px}
      #arena .ar-selected>img{width:64px;height:64px;object-fit:cover;border-radius:8px}
      #arena .ar-selected small{display:block;font-size:12px;color:#ead6b5;line-height:1.3}
      #arena .ar-selected .ar-selected-skill{color:#e4c282;margin-top:4px}
      #arena .ar-roster-detail{border:1px solid #74583c;border-radius:8px;padding:9px;background:#30251b}
      #arena .ar-roster-detail summary{cursor:pointer;color:#f3d6a5;font-weight:700;padding:4px}
      #arena .ar-roster-group{font-size:13px;margin:12px 0 5px;color:#e6c78d}
      #arena .ar-roster .ar-hero{min-height:58px;padding:6px;min-width:0}
      #arena .ar-roster .ar-hero span{min-width:0;overflow-wrap:anywhere}
      @media(max-width:520px){#arena .ar-roster{grid-template-columns:repeat(2,minmax(0,1fr))}#arena .ar-roster .ar-hero img{display:block;width:40px;height:40px}}
      @media(max-width:360px) and (max-height:650px){
        #arena .ar-shell:not(.ar-fight){gap:5px}
        #arena .ar-shell:not(.ar-fight) .ar-selected{padding:6px;gap:7px}
        #arena .ar-shell:not(.ar-fight) .ar-selected>img{width:48px;height:48px}
        #arena .ar-shell:not(.ar-fight) .ar-selected small{font-size:11px}
        #arena .ar-shell:not(.ar-fight) .ar-roster-detail{padding:3px 7px}
        #arena .ar-shell:not(.ar-fight) .ar-profile{padding:4px 7px}
        #arena .ar-shell:not(.ar-fight) .ar-next{padding:6px;gap:7px}
        #arena .ar-shell:not(.ar-fight) .ar-next img{width:48px;height:62px}
        #arena .ar-shell:not(.ar-fight) .ar-next p{font-size:12px}
      }
      #arena .ar-head,#arena .ar-track,#arena .ar-round,#arena .ar-intent {min-width:0}
      #arena .ar-fight .ar-head h1{font-size:clamp(20px,5vw,30px)}
      #arena .ar-actions-help{color:#fff1cc;font-size:.9rem;line-height:1.3}
      #arena .ar-log,#arena .ar-skill-help{margin:0;min-height:0;font-size:.85rem;line-height:1.3}
      #arena .ar-skill-help{color:#e6c787}
      #arena .ar-actor-label{position:absolute;top:0;left:1px;right:1px;z-index:2;pointer-events:none;text-align:center;font:800 9px/1.25 system-ui;font-style:normal;color:#e8fae6;background:#19352cd9;border-radius:3px}#arena .is-enemy .ar-actor-label{color:#fff0e6;background:#82392bea}#arena .ar-cup-rule{grid-column:1/-1}#arena .ar-cups,#arena .ar-cup-rule{border:1px solid #9b7743;background:#352c23;border-radius:9px;padding:8px;margin:7px 0}#arena .ar-cup-rule small,#arena .ar-cup-list small{display:block;color:#e6d4ae;line-height:1.3;font-size:11px}#arena .ar-cup-list{display:grid;gap:6px}#arena .ar-cup-list button{display:grid;text-align:left;padding:9px;gap:3px;min-height:58px}#arena .ar-cup-list button[data-cleared=true]{border-color:#e6be73}#arena .ar-ladder{padding:7px 9px;background:#252328;border:1px solid #66513c;border-radius:9px}
      #arena .ar-ladder span{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#e9cfa8}
      #arena .ar-ladder progress{margin-top:4px;accent-color:#ebbf73}
      #arena .ar-divisions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:5px}
      #arena .ar-divisions>div{padding:5px;text-align:center;border:1px solid #67503a;border-radius:6px;color:#cfc5b5;font-size:11px}
      #arena .ar-divisions>div small{display:block;font-size:10px;color:inherit}
      #arena .ar-divisions>div[data-state=current]{background:#604c29;color:#fff2ba;border-color:#e5bd78}
      #arena .ar-divisions>div[data-state=complete]{background:#304735;color:#d0f0ce;border-color:#82ac7b}
      #arena .ar-nextReward,#arena .ar-record{display:block;color:#c8efbb;font-size:12px;margin-top:5px}
      #arena .ar-future{margin-top:9px;padding:6px;border:1px solid #5b5141;border-radius:7px}
      #arena .ar-future summary{font-size:12px;color:#d4bea0;cursor:pointer}
      #arena .ar-rewards{margin-top:8px;padding:8px 10px;background:#263427;border:1px solid #688d64;border-radius:8px}
      #arena .ar-rewards>div{display:flex;gap:6px 16px;flex-wrap:wrap}
      #arena .ar-rewards span b{display:inline;color:#c9f2b2;font-weight:850;font-size:18px}
      #arena .ar-rewards.practice{background:#302b27;border-color:#7a6a53;color:#e8d3b2}
      #arena .ar-gear .ar-gear-replace{margin-top:3px;color:#e2c4aa}
      #arena .ar-gear .ar-net{font-weight:800}
      #arena .ar-net.better{color:#b5e6a8}#arena .ar-net.worse{color:#ffc099}
      #arena .ar-gear .ar-shortfall{color:#e9bd91}
      #arena .ar-gear-recommendation{display:grid;gap:5px;border:1px solid #a7c38e;background:#27382b;border-radius:10px;padding:8px;margin:7px 0;color:#ddf3d2}#arena .ar-gear-recommendation button{display:flex;align-items:center;text-align:left;gap:8px;min-height:56px;padding:6px 8px;background:#334b32;border-color:#a7c38e;color:#f0f9da}#arena .ar-gear-recommendation.tradeoff{border-color:#c49c64;background:#3e3225;color:#ffe0af}#arena .ar-gear-recommendation.tradeoff button{background:#513c27;border-color:#c49c64;color:#ffe3bc}#arena .ar-gear-recommendation span.ar-item-art{width:40px;height:40px;flex:none}#arena .ar-gear-recommendation small,#arena .ar-gear-recommendation button b{display:block}#arena .ar-shop button:disabled{opacity:1;background:#211f25;border-color:#4e4540;color:#c5b8ad}
      #arena .ar-shop button:disabled small{color:#d0bdab}
      #arena .ar-shop button:disabled[data-equipped=true]{background:#27312a;border-color:#66835c;color:#d8efc9}
      #arena .ar-shop button:disabled .ar-net.better{color:#b5e6a8}
      #arena .ar-shop button:disabled .ar-net.worse{color:#ffc099}
      #arena .ar-shop button:disabled .ar-shortfall{color:#e9bd91}
      #arena .ar-shop .ar-gear button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px}
      #arena .ar-item-art{width:56px;height:56px;max-width:100%;display:grid;place-items:center;border:1px solid #7b6347;border-radius:10px;background:radial-gradient(ellipse at 50% 38%,#62503c,#241f25)}
      #arena .ar-item-art .ico{display:block;width:100%;height:100%;max-width:54px;max-height:54px;object-fit:contain;margin:0;vertical-align:baseline}
      #arena .ar-item-art svg.ico{width:35px;height:35px;fill:none;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
      #arena button[data-equipped=true] .ar-item-art{border-color:#8dad75;background:radial-gradient(ellipse at 50% 38%,#50614c,#1c2620)}
      @media(max-width:360px){#arena .ar-item-art{width:47px;height:47px}}
      #arena .ar-hit{position:absolute;z-index:1;top:3px;left:50%;transform:translateX(-50%);
        max-width:100%;white-space:nowrap;padding:1px 4px;color:#fff2d2;background:#863c33e8;border:1px solid #ffb79b;border-radius:6px;font:800 14px/1.25 system-ui;pointer-events:none}
      #arena .is-enemy .ar-hit{color:#fff2d2;background:#4f3d20ec;border-color:#ffdd8f}
      @media(prefers-reduced-motion:no-preference){
        #arena .ar-hit{animation:ar-hit-pop .26s ease-out}
        @keyframes ar-hit-pop{from{opacity:.45;transform:translate(-50%,7px) scale(.9)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
      }
      #arena .ar-practice{padding:10px 12px;background:#291e16;border:1px solid #725231;border-radius:9px}
      #arena .ar-practice summary{cursor:pointer}
      #arena .ar-actions button{min-height:44px;overflow-wrap:anywhere}#arena .ar-turn-history{margin:8px 0;border:1px solid #786452;border-radius:9px;background:#28231f;padding:8px;text-align:left}#arena .ar-turn-history summary{cursor:pointer;min-height:34px;align-content:center;color:#f1dbad;font-weight:700}#arena .ar-turn-history article{border-top:1px solid #6e5d4a;padding:6px 0;font-size:12px}#arena .ar-forecast article button{margin-top:5px;min-height:44px;width:100%;background:#433923;border:1px solid #a18545;color:#fff3cc;border-radius:7px}#arena .ar-turn-history article b,#arena .ar-turn-history article small{display:block;line-height:1.4}#arena .ar-archive{border:1px solid #746348;background:#29251f;border-radius:9px;padding:8px;margin:8px 0;text-align:left}#arena .ar-archive summary{cursor:pointer;min-height:34px;align-content:center;color:#f1dbad;font-weight:700}#arena .ar-archive>section{border-top:1px solid #746348;padding:7px 0}#arena .ar-archive>section>b,#arena .ar-archive>section>small{display:block}
      @media(max-height:600px) {#arena .ar-fight{gap:5px} #arena .ar-fight .ar-cell{min-height:44px;height:clamp(44px,14vw,58px)}}
      /* Tall phones: give the battlefield space and put combat actions within thumb reach. */
      @media(orientation:portrait) and (min-height:680px) and (min-width:360px){
        #arena .ar-shell.ar-fight{
          min-height:calc(100vh - max(12px,env(safe-area-inset-top)) - max(14px,env(safe-area-inset-bottom)));
          min-height:calc(100dvh - max(12px,env(safe-area-inset-top)) - max(14px,env(safe-area-inset-bottom)));
          grid-template-columns:minmax(0,1fr);
          grid-template-areas:"head" "duel" "intent" "track" "round" "advice" "log" "skill" "actions";
          grid-template-rows:auto auto auto minmax(110px,1fr) auto auto auto auto auto;
          gap:9px;align-items:center;
        }
        #arena .ar-fight .ar-head{grid-area:head}
        #arena .ar-fight .ar-duel-head{grid-area:duel}
        #arena .ar-fight .ar-intent{grid-area:intent}
        #arena .ar-fight .ar-track{
          grid-area:track;align-self:stretch;align-items:center;
          background:radial-gradient(ellipse at 50% 65%,#6a4b2c66,#241f2788 72%),linear-gradient(180deg,#24242c,#382820);
          border:1px solid #75563a;border-radius:13px;padding:7px 3px;
        }
        #arena .ar-fight .ar-cell{
          height:clamp(85px,15vh,130px);min-height:85px;
          background:linear-gradient(180deg,#6e614f,#473425);
        }
        #arena .ar-fight .ar-cell.is-target{background:linear-gradient(180deg,#88713c,#514726)}
        #arena .ar-fight .ar-unit{object-position:50% 30%;height:calc(100% - 14px)}
        #arena .ar-fight .ar-round{grid-area:round}
        #arena .ar-fight .ar-actions-help{grid-area:advice}
        #arena .ar-fight .ar-log{grid-area:log}
        #arena .ar-fight .ar-skill-help{grid-area:skill}
        #arena .ar-fight .ar-actions{
          grid-area:actions;align-self:end;grid-auto-rows:minmax(62px,auto);gap:8px;
        }
        #arena .ar-fight .ar-actions button{min-height:62px}
      }
      @media(orientation:landscape) and (max-height:420px) and (min-width:450px){
        #arena .ar-shell.ar-fight{
          grid-template-columns:minmax(0,1fr) minmax(0,1fr);
          grid-template-areas:"head head" "duel intent" "track track" "round advice" "actions actions" "log skill";
          align-items:center;gap:4px;
        }
        #arena .ar-fight .ar-head{grid-area:head}
        #arena .ar-fight .ar-head h1{font-size:20px}
        #arena .ar-fight .ar-duel-head{grid-area:duel}
        #arena .ar-fight .ar-intent{grid-area:intent;padding:4px 6px;font-size:12px}
        #arena .ar-fight .ar-track{grid-area:track}
        #arena .ar-fight .ar-cell{height:44px;min-height:44px}
        #arena .ar-fight .ar-round{grid-area:round;font-size:12px}
        #arena .ar-fight .ar-actions-help{grid-area:advice;font-size:12px}
        #arena .ar-fight .ar-actions{grid-area:actions;gap:4px}
        #arena .ar-fight .ar-actions button{min-height:44px;padding:4px;font-size:12px;line-height:1.2}
        #arena .ar-fight .ar-log{grid-area:log;font-size:12px}
        #arena .ar-fight .ar-skill-help{grid-area:skill;font-size:12px}
      }
    #arena .ar-cup-share input{display:block;box-sizing:border-box;width:100%;min-width:0;padding:9px;margin:5px 0 8px;border:1px solid #94724a;border-radius:6px;background:#181513;color:#ffdfaa;font:inherit}
      #arena .ar-cup-share label{display:block;margin-top:8px;font-size:13px}
    </style><div class="ar-shell ${active?'ar-fight':''}"><header class="ar-head"><div><small>${active?(f?.gauntlet?(en?'Endurance':'Выносливость')+' · '+(f.gauntlet.stage+1)+'/3':cup?`🏆 ${en?cup.en:cup.ru} · ${cupBrief}`:f?.replay!==undefined?(en?'Training · no rewards':'Тренировка · без наград'):divisionName(slot)+' · '+(getLocale()==='en'?'Duel ':'Бой ')+(slot+1)+'/'+ARENA_ENEMIES.length):'Последний бастион · отдельный режим'}</small><h1 id="arTitle">Арена чемпионов</h1></div><button type="button" data-ar="close">В меню</button></header>
      ${!active?`${selected}<details class="ar-roster-detail"><summary>${en?'Choose hero':'Выбрать героя'} · ${HEROES.length}</summary>${pick}</details>
      <div class="ar-profile"><span>Мастерство <b>${total}</b> ${total<MASTERY_UNLOCK?`/ ${MASTERY_UNLOCK}`:''}<small>${en?'Other modes':'Другие режимы'} ${extra} · ${en?'Arena':'Арена'} ${arenaTotalXp(p)}</small></span><span>${p.coins} жет.</span>
        ${total>=MASTERY_UNLOCK?`<button type="button" data-ar="style" ${active||pending?'disabled':''} title="${skillTip}">${getLocale()==='en'?'Style':'Стиль'}: ${t(skill)}</button>`:'<small>На 100 откроется второй стиль</small>'}</div>` : ''}
      ${!active && !pending && total>=MASTERY_UNLOCK ? '<p class="ar-notice">Доступны два стиля. Нажми «Стиль», чтобы сменить приём до дуэли.</p>' : ''}
      ${unavailable?'<p class="ar-notice" role="status">Браузер не даёт сохранить прогресс. Не закрывай вкладку.</p>':''}
      ${screen}${arenaTurnHistory(f,turnsOpen)}${arenaArchive(p.archive,archiveOpen)}</div>`;
    if(keepFocus?.startsWith('hero:'))root.querySelector<HTMLElement>('.ar-roster-detail summary')?.focus({preventScroll:true});
    else if (keepFocus) root.querySelector<HTMLElement>(`[data-ar="${keepFocus}"]:not([disabled])`)?.focus({preventScroll:true});
  }
  function open() {
    profile=readArena(read()??(unavailable?JSON.stringify(profile):null),campaignXp); aim=false;impact=null; root.hidden=false;menu.inert=true;root.scrollTop=0;render('close');
  }
  function close(){ root.hidden=true;menu.inert=false;aim=false;impact=null;onChanged();openButton.focus({preventScroll:true}); }
  openButton.addEventListener('click',open);
  root.addEventListener('click',e=>{
    const b=(e.target as Element).closest<HTMLButtonElement>('[data-ar]');
    if (!b || b.disabled) return;
    const key=b.dataset.ar!, [cmd,val]=key.split(':'), id=profile.hero, p=profile.heroes[id];
    if(cmd==='close'){close();return;}
    const keyboard=(e as MouseEvent).detail===0;
    const oldScroll=root.scrollTop, shop=root.querySelector<HTMLDetailsElement>('details.ar-shop')?.open;
    impact=null;
    if(cmd==='hero' && HEROES.includes(val as ArenaHero)){profile.hero=val as ArenaHero;aim=false;}
    else if(cmd==='buy') profile.heroes[id]=purchaseGear(p,val as GearId);
    else if(cmd==='recommend'||cmd==='alternative'){const offer=cmd==='recommend'?arenaGearOffer(id,p):arenaGearAlternative(id,p);if(!offer||offer.id!==val||offer.cost!==Number(b.dataset.recCost))return;profile.heroes[id]=purchaseGear(p,offer.id);}
    else if(cmd==='fight'||cmd==='replay'){profile.heroes[id]=beginDuel(id,p,cmd==='replay'?Number(val):undefined);aim=false;}
    else if(cmd==='cup'){profile.heroes[id]=beginCup(id,p,val);aim=false;}
    else if(cmd==='sharecup'){const c=arenaCup(val),record=c&&p.cups?.[c.id];if(!c||!record)return;cupShareOutput=cupShareLink(location.href,cupShareCode(id,c.id,record));render();root.querySelector<HTMLInputElement>('[data-ar-cup-output]')?.select();root.querySelector('.ar-cup-share')?.scrollIntoView({block:'nearest'});return;}
    else if(cmd==='comparecup'){const result=parseCupShareInput(root.querySelector<HTMLInputElement>('[data-ar-cup-input]')?.value);cupShareError=!result;if(result)friendCup=result;render();root.querySelector('.ar-cup-share')?.scrollIntoView({block:'nearest'});return;}
    else if(cmd==='clearcup'){friendCup=null;cupShareError=false;try{const u=new URL(location.href);u.searchParams.delete(ARENA_CUP_PARAM);history.replaceState(history.state,'',u.href);}catch{}render();return;}
    else if(cmd==='friendcup'&&friendCup){const hero=friendCup.hero,target=profile.heroes[hero];const next=beginCup(hero,target,friendCup.cup);if(next===target)return;profile.hero=hero;profile.heroes[hero]=next;aim=false;persist();render();root.scrollTop=0;return;}
    else if(cmd==='gauntlet'){profile.heroes[id]=beginGauntlet(id,p);aim=false;}
    else if(cmd==='rest'&&(val==='heal'||val==='rest')){profile.heroes[id]=advanceGauntlet(id,p,val);aim=false;}
    else if(cmd==='abandon'){if(!confirm(getLocale()==='en'?'End only this endurance series? Your record stays.':'Прервать только текущую серию? Рекорд останется.'))return;profile.heroes[id]=abandonGauntlet(p);aim=false;}
    else if(cmd==='style' && arenaTotalXp(p)+campaignXp(id)>=MASTERY_UNLOCK && p.fight?.status!=='active'&&!gauntletPending(p)) p.alt=!p.alt;
    else if(cmd==='forecast'){
      const cellText=key.split(':')[2],cell=cellText===undefined?undefined:Number(cellText);
      const move=practiceForecast(id,p).find(r=>r.action===val&&r.cell===cell);
      if(!move)return;
      profile.heroes[id]=duelTurn(id,p,move.action,move.cell);aim=false;
    }
    else if(cmd==='act' && val==='skill' && id==='lera' && allowed(id,p,'skill')) {aim=!aim;render(keyboard?key:undefined);return;}
    else if(cmd==='aim' && aim){profile.heroes[id]=duelTurn(id,p,'skill',Number(val));aim=false;}
    else if(cmd==='act'){profile.heroes[id]=duelTurn(id,p,val as ArenaAction);aim=false;}
    else return;
    const after=profile.heroes[id].fight,before=p.fight;
    if((cmd==='act'||cmd==='aim')&&before&&after&&before!==after&&before.status==='active'){
      const player=Math.max(0,before.hp-after.hp),enemy=Math.max(0,before.enemyHp-after.enemyHp);
      if(player||enemy)impact={hero:id,player,enemy};
    }
    persist();render(keyboard?key:undefined);
    if(cmd==='hero')root.scrollTop=0;
    if(cmd==='fight'||cmd==='replay'||cmd==='cup'||cmd==='gauntlet'||cmd==='rest') {
      root.scrollTop=0;
      if(keyboard) root.querySelector<HTMLElement>('[data-ar="act:advance"]:not([disabled])')?.focus({preventScroll:true});
    }
    const result=profile.heroes[id].fight;
    if (p.fight?.status==='active' && p.fight.replay===undefined && result && result.status!=='active') {
      const key='arena-'+id+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,10);
      onDuel(id,p.wins+1,result.status==='won',key);
    }
    const newShop=root.querySelector<HTMLDetailsElement>('details.ar-shop');
    if (cmd==='buy' && newShop && shop) {newShop.open=true;root.scrollTop=oldScroll;}
  });
  addEventListener('keydown',e=>{
    if(root.hidden)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(aim){aim=false;impact=null;render('act:skill');}else close();}
    if(e.key==='Tab'){
      const items=Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]),summary')).filter(el=>el.getClientRects().length);
      const first=items[0],last=items[items.length-1],active=document.activeElement;
      if(first && (!root.contains(active) || (e.shiftKey?active===first:active===last))) {
        e.preventDefault(); (e.shiftKey?last:first).focus();
      }
    }
  },{capture:true});
  addEventListener('storage',e=>{if(e.key===ARENA_KEY && !root.hidden && e.newValue){profile=readArena(e.newValue,campaignXp);aim=false;impact=null;render();}});
}
