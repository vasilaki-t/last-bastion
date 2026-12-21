// Story data only. Combat and checkpoint logic live in FifthBattle.
export type Localized = {ru:string;en:string};
export type Encounter = {at?:readonly [number,number]; enemies:readonly string[]; boss?:string; label?:Localized};
export type ChronicleMission = {
  chapter:number; map:number; title:Localized; chapterTitle:Localized; intro:Localized; objective:Localized;
  kind:'defense'|'escort'|'assault'|'capture'|'refuge'|'boss'|'finale';
  encounters:readonly Encounter[]; reward:number; after?:Localized; escortGate?:0|1|2|3;
  choice?:{prompt:Localized; provisions:Localized; scouts:Localized};
  bonus?:{title:Localized; objective:Localized; encounter:Encounter; reward:number};
};

const tr=(ru:string,en:string):Localized=>({ru,en});
const ash=tr('Кузницы под пеплом','The Ash Foundries');
const mire=tr('Огни над топью','Lights Over the Mire');
const dunes=tr('Город без рассвета','The City Without Dawn');
const winter=tr('Что помнит зима','What Winter Remembers');
const dawn=tr('Накануне рассвета','On the Eve of Dawn');
const E=(ru:string,en:string,enemies:string[],boss?:string):Encounter=>({label:tr(ru,en),enemies,...(boss?{boss}:{})});
const choice=(ru:string,en:string):NonNullable<ChronicleMission['choice']>=>({
  prompt:tr(ru,en),provisions:tr('Взять припасы: больше золота','Take supplies: more gold'),scouts:tr('Послать разведчиков: легче первый бой','Send scouts: easier opening fight')
});
export const chronicle:readonly ChronicleMission[]=[
  {
    chapter:3,map:3,chapterTitle:ash,title:tr('Печи Первого Капитана','The First Captain’s Furnaces'),
    bonus:{title:tr('Оружейная под шлаком','Armory Under the Slag'),objective:tr('Зачисти оружейную: у тяжёлого стража во второй засаде на обоз станет меньше брони.','Clear the armory to weaken the heavy guard’s armor in the convoy’s second ambush.'),encounter:E('Оружейная', 'Armory', ['plate', 'plate', 'healer', 'bomber', 'warlock']),reward:420},
    intro:tr('Снег на колёсах обоза не успел растаять, а впереди уже сыплется пепел. В кузницах Капитан отливает новый колокол. Если погасить печи, на этот раз пятый удар можно будет остановить.','Snow still clings to the caravan wheels when ash begins to fall. The Captain is casting a new bell. Shut down the furnaces and this time the fifth strike can be stopped.'),
    objective:tr('Зачисти печи по очереди и подойди к каждой метке.','Clear the furnaces in order and approach each marker.'),
    kind:'assault',reward:500,choice:choice('Под пеплом нашли нетронутый склад. Разобрать припасы или разведать вход?','An untouched storeroom lies beneath the ash. Take supplies or scout the entrance?'),
    encounters:[E('Угольные ворота','Coal Gate',['raider','crossbow','hound','bomber']),E('Медная печь','Copper Furnace',['plate','bomber','raider','warlock','crossbow']),E('Литейная','Foundry',['plate','plate','healer','warlock','bomber','hound'])],
    after:tr('В печах тихо. Плавильщики вынесли один незаконченный слиток. Его нужно доставить к воротам.','The furnaces fall silent. The smelters salvaged one unfinished ingot. Get it to the gate.')
  },{
    chapter:3,map:3,chapterTitle:ash,title:tr('Последний слиток','The Last Ingot'),
    intro:tr('На литейном столе осталась записка: из этого металла можно сделать противовес для лесного колокола. Вези слиток в безопасное место.','A note on the casting bench says this metal can make a counterweight for the forest bell. Get the ingot to safety.'),
    objective:tr('Держись рядом с обозом и отбивай засады.','Stay near the convoy and clear its ambushes.'),
    kind:'escort',escortGate:1,reward:500,
    encounters:[E('Уступ','Ledge',['hound','bomber','crossbow','raider']),E('Разлом','Rift',['hound','crossbow','warlock','plate','bomber']),E('Чёрная дорога','Black Road',['plate','healer','bomber','bomber','crossbow'])],
    after:tr('Обоз прошёл. Из горна поднялся тот, кто его разжигал.','The convoy made it. Now the creature that lit the forge has risen.')
  },{
    chapter:3,map:3,chapterTitle:ash,title:tr('Сердце горна','Heart of the Forge'),
    bonus:{title:tr('Погасить запасной горн','Quench the Spare Forge'),objective:tr('Не оставляй Капитану запасную печь: уничтожь дозор горна.','Don’t leave the Captain a spare forge. Defeat its watch.'),encounter:E('Дозор горна', 'Forge Watch', ['bomber', 'bomber', 'plate', 'healer', 'crossbow', 'warlock']),reward:620},
    intro:tr('Повелитель Разлома не охраняет печь. Печь держит его здесь. Пока подмастерья подают топливо, он стоит между тобой и выходом.','The Rift Lord isn’t guarding the furnace. The furnace is keeping him here. While the apprentices feed it, he stands between you and the way out.'),
    objective:tr('Разбей охрану, затем победи Повелителя Разлома. Следи за опасными зонами на земле.','Break the guard line, then defeat the Rift Lord. Watch the danger zones on the ground.'),
    kind:'boss',reward:950,
    encounters:[E('Передние ворота','Front Gate',['plate','plate','crossbow','warlock','hound']),E('Подмастерья горна','Forge Attendants',['healer','healer','plate','bomber','warlock']),E('Повелитель Разлома','Rift Lord',['crossbow','bomber'],'rift_lord')],
    after:tr('На дне горна лежит карта болот. На ней отмечены огни, которые зажигал сам Капитан, когда ещё защищал долину.','At the bottom of the forge lies a map of the marsh. It marks the lights the Captain once lit to protect the valley.')
  },{
    chapter:4,map:4,chapterTitle:mire,title:tr('Три погасших огня','Three Dark Beacons'),
    bonus:{title:tr('Четвёртый огонь','The Fourth Beacon'),objective:tr('Найди затерянный огонь и отбей у врагов берег.','Find the lost beacon and drive enemies off the bank.'),encounter:E('Затерянный берег', 'Lost Bank', ['hound', 'hound', 'crossbow', 'healer', 'plate']),reward:540},
    intro:tr('В топях старые огни отмечают твёрдую землю. Без них каждый путник сворачивает обратно к осаждённой крепости. Верни людям дорогу.','The old beacons mark solid ground in the marsh. Without them, travelers loop back toward the besieged fortress. Give them a way through.'),
    objective:tr('Освободи три огня и удержи каждую метку, пока она горит.','Clear three beacons and hold each marker until it lights.'),
    kind:'capture',reward:650,
    encounters:[E('Ивовый огонь','Willow Beacon',['hound','raider','crossbow','bomber']),E('Каменный огонь','Stone Beacon',['plate','warlock','plate','crossbow','healer']),E('Дальний огонь','Far Beacon',['plate','plate','healer','warlock','crossbow','hound'])],
    after:tr('Третий огонь ответил светом с воды. Паромщик ещё жив.','A light on the water answers the third beacon. The ferryman is still alive.')
  },{
    chapter:4,map:4,chapterTitle:mire,title:tr('Паромщик','The Ferryman'),
    intro:tr('Старик долго не верит, что огни зажёг кто-то кроме Капитана. Потом отдаёт тебе список деревень, тех самых, что всё ещё ждут лодку.','The ferryman can hardly believe anyone but the Captain lit the beacons. Then he hands you a list of villages still waiting for his boat.'),
    objective:tr('Проведи эвакуированных по настилу. Не оставляй обоз без охраны.','Lead the evacuees along the causeway. Don’t leave the convoy unguarded.'),
    kind:'escort',escortGate:3,reward:650,choice:choice('На настиле есть место только для одного дополнительного груза. Взять провизию или облегчить путь разведкой?','There’s room for one extra supply load on the causeway. Take provisions or send scouts ahead?'),
    encounters:[E('Протока','Channel',['hound','hound','raider','bomber']),E('Затопленный настил','Flooded Causeway',['warlock','plate','crossbow','crossbow','healer']),E('Старый причал','Old Wharf',['plate','bomber','bomber','healer','warlock'])],
    after:tr('Лодка ушла. Осталось удержать причал, чтобы она смогла вернуться за остальными.','The boat is away. Hold the wharf so it can return for the others.')
  },{
    chapter:4,map:4,chapterTitle:mire,title:tr('Цена переправы','The Price of Passage'),
    bonus:{title:tr('Не оставить осаду','No Siege Left Standing'),objective:tr('Разбей оставшиеся катапульты и их прикрытие после обороны причала.','Destroy the remaining catapults and their escort after defending the wharf.'),encounter:E('Осадный резерв', 'Siege Reserve', ['catapult', 'catapult', 'plate', 'healer', 'warlock', 'hound']),reward:750},
    intro:tr('Хозяйка трясины пришла за паромщиком. Не пытайся удержать всё болото. Достаточно не дать ей добраться до причала.','The Bog Matron has come for the ferryman. You don’t have to hold the entire marsh. Keep her away from the wharf.'),
    objective:tr('Защити переправу от четырёх атак. Уведи гончих к кругу Хозяйки и отойди: они увязнут.','Defend the crossing against four attacks. Lead the hounds into the Matron’s circle and step out to bog them down.'),
    kind:'defense',reward:1100,
    encounters:[E('Удар с берега','Bank Attack',['hound','hound','raider','crossbow','bomber']),E('Ход по настилу','Causeway Attack',['plate','plate','healer','warlock','crossbow']),E('Осадный отряд','Siege Party',['catapult','plate','hound','bomber','warlock','healer']),E('Хозяйка трясины','Bog Matron',['hound','crossbow','healer'],'bog_matron')],
    after:tr('Паромщик знает, откуда Капитан: из города за дюнами. Там уже много лет не видели рассвета.','The ferryman knows where the Captain came from: a city beyond the dunes that hasn’t seen a dawn in years.')
  },{
    chapter:5,map:5,chapterTitle:dunes,title:tr('Колодцы под песком','Wells Beneath the Sand'),
    bonus:{title:tr('Вода для каравана','Water for the Convoy'),objective:tr('Освободи дополнительный резервуар для жителей, которые идут пешком.','Free a reserve cistern for the residents traveling on foot.'),encounter:E('Резервуар', 'Reserve Cistern', ['plate', 'plate', 'bomber', 'bomber', 'crossbow', 'healer']),reward:640},
    intro:tr('Город ещё обитаем, но вода под охраной. На стенах мелом выводят одну и ту же дату. В этот день Капитан потерял гарнизон.','The city is still inhabited, but its water is under guard. The walls bear the same date in chalk: the day the Captain lost his garrison.'),
    objective:tr('Освободи колодцы и закрепись у меток.','Free the wells and secure their markers.'),
    kind:'capture',reward:780,
    encounters:[E('Мелкий колодец','Shallow Well',['hound','crossbow','bomber','crossbow']),E('Колодец под аркой','Arch Well',['plate','healer','warlock','bomber','hound']),E('Городская цистерна','City Cistern',['catapult','plate','warlock','healer','crossbow','bomber'])],
    after:tr('Первую воду несут в убежище. Помоги городу удержать его, пока жители собираются уходить.','The first water goes to the refuge. Help the city hold it while the residents prepare to leave.')
  },{
    chapter:5,map:5,chapterTitle:dunes,title:tr('Оазис держится','Hold the Oasis'),
    intro:tr('Жители оставили ключи в дверях. Они больше не будут ждать очередного «завтра». Прикрывай убежище, пока последний отряд не уйдёт.','The residents leave their keys in their doors. They won’t wait for another “tomorrow.” Cover the refuge until the last party gets out.'),
    objective:tr('Зачисти отмеченные укрытия и зайди в каждое. В укрытии герой может восстановиться.','Clear the marked shelters and step inside each. A shelter lets your hero recover.'),
    kind:'refuge',reward:780,choice:choice('Городские дозорные последний раз обходят стены. Попросить помощи в разведке или забрать запас?','The city watch is making its last round. Request a scout or take the reserve supplies?'),
    encounters:[E('Навес','Awning',['hound','hound','crossbow','bomber']),E('Крытый двор','Covered Yard',['raider','warlock','bomber','bomber','plate']),E('Каменные двери','Stone Doors',['plate','healer','plate','catapult','crossbow','warlock']),E('Оазис','Oasis',['plate','plate','healer','warlock','bomber','hound'])],
    after:tr('В убежище больше никого нет. Но над дюнами уже загораются метки грозы.','The refuge is empty. Storm marks already glow above the dunes.')
  },{
    chapter:5,map:5,chapterTitle:dunes,title:tr('Гроза над дюнами','Storm Over the Dunes'),
    bonus:{title:tr('Последний громоотвод','Last Lightning Rod'),objective:tr('Зачисти расчёт у дальнего громоотвода, чтобы буря не вернулась.','Clear the outpost at the far lightning rod so the storm cannot return.'),encounter:E('Дальний громоотвод', 'Far Lightning Rod', ['warlock', 'warlock', 'crossbow', 'plate', 'healer', 'hound']),reward:850},
    intro:tr('Повелитель песчаных молний не выходит в открытый бой сразу. Пройди через его дозоры, пока караван не попал под грозу.','The Storm Regent won’t face you in the open yet. Break through his patrols before the caravan is caught in the storm.'),
    objective:tr('Сними дозоры и победи Повелителя песчаных молний. Выходи из кругов до удара.','Take out the patrols and defeat the Storm Regent. Leave marked circles before lightning strikes.'),
    kind:'boss',reward:1300,
    encounters:[E('Сухое русло','Dry Riverbed',['hound','crossbow','bomber','warlock','plate']),E('Граница грозы','Storm Line',['plate','healer','catapult','crossbow','warlock','hound']),E('Повелитель песчаных молний','Storm Regent',['crossbow','crossbow','bomber'],'storm_regent')],
    after:tr('В посохе Повелителя не молния, а записка Капитана: «Ещё раз. На этот раз я успею». Ответ нужно искать на перевале.','The Regent’s staff holds a note, not lightning: “Again. This time I’ll make it.” The answer is back at the pass.')
  },{
    chapter:6,map:2,chapterTitle:winter,title:tr('Следы вчерашней битвы','Traces of Yesterday’s Battle'),
    bonus:{title:tr('Сорванная засада','Ambush Broken'),objective:tr('Выбей врага с рваной переправы, пока он не перекрыл дорогу эвакуации.','Clear the broken crossing before the enemy blocks the evacuation road.'),encounter:E('Рваная переправа', 'Broken Crossing', ['plate', 'plate', 'bomber', 'bomber', 'catapult', 'healer']),reward:720},
    intro:tr('На перевале лежат следы твоего обоза. Они повторяются через равные промежутки, как будто кто-то заново прокручивает дорогу.','Your caravan’s tracks still cross the pass. They repeat at the same intervals, as if someone is turning the road back on itself.'),
    objective:tr('Зачисти три разрыва и подойди к их меткам.','Clear three rifts and approach their markers.'),
    kind:'assault',reward:900,
    encounters:[E('Следы обоза','Convoy Tracks',['hound','hound','crossbow','warlock','plate']),E('Разбитая вешка','Broken Waypost',['bomber','bomber','plate','healer','crossbow']),E('Старые ворота','Old Gates',['plate','plate','warlock','healer','catapult','hound'])],
    after:tr('Из разрывов выпали письма, которых не было в прошлой битве.','Letters spill from the rifts. They weren’t here in the last battle.')
  },{
    chapter:6,map:2,chapterTitle:winter,title:tr('Письма в снегу','Letters in the Snow'),
    intro:tr('Письма адресованы Капитану. В них не приказ о наступлении, а просьба отступить и вывести людей. Он так и не прочитал ни одного.','The letters are addressed to the Captain. They don’t order an attack; they beg him to fall back and get people out. He never opened them.'),
    objective:tr('Удержи отмеченные места и собери письма до выхода с перевала.','Hold the marked sites and recover the letters before leaving the pass.'),
    kind:'capture',reward:900,choice:choice('Помощники с перевала предлагают взять припасы или проверить первый снежный заслон.','The pass keepers offer provisions or a scout for the first snow barricade.'),
    encounters:[E('Почтовый ящик','Mail Box',['raider','hound','warlock','crossbow']),E('Пустая сторожка','Empty Watchhouse',['plate','healer','crossbow','crossbow','bomber']),E('Снежный заслон','Snow Barricade',['catapult','plate','plate','healer','bomber','warlock']),E('Штабной сундук','Command Chest',['plate','warlock','warlock','healer','bomber'])],
    after:tr('Письма собраны. Тот, кого они должны были спасти, всё ещё ждёт на другой стороне.','You have the letters. The man they were meant to save is still waiting on the other side.')
  },{
    chapter:6,map:2,chapterTitle:winter,title:tr('Дорога домой','The Road Home'),
    intro:tr('Те, кто вышел из города, догнали тебя. Они несут не золото, а имена пропавших. Доведи их вместе с письмами.','The people from the city catch up. They carry no gold, only the names of the missing. Bring them and the letters through.'),
    objective:tr('Сопроводи обоз до старых ворот и убери каждую засаду.','Escort the convoy to the old gates and clear each ambush.'),
    kind:'escort',escortGate:0,reward:900,
    encounters:[E('Замёрзший спуск','Frozen Slope',['hound','hound','bomber','crossbow','plate']),E('Снежный карман','Snow Pocket',['healer','crossbow','plate','warlock','bomber']),E('Караульный пост','Guard Post',['catapult','plate','plate','warlock','hound','healer']),E('Ворота дома','Home Gate',['plate','plate','healer','bomber','crossbow','warlock'])],
    after:tr('Люди дошли до ворот. Из снега поднялась стража, которой давно не существует.','Everyone reaches the gate. A watch that no longer exists rises out of the snow.')
  },{
    chapter:6,map:2,chapterTitle:winter,title:tr('Цена повторения','The Cost of Repetition'),
    bonus:{title:tr('Снежный караул','Snow Watch'),objective:tr('Одолей последний отряд, который всё ещё повторяет бой на перевале.','Defeat the last detachment still repeating its battle at the pass.'),encounter:E('Последний караул', 'Final Watch', ['plate', 'crossbow', 'healer', 'warlock'], 'siege_breaker'),reward:950},
    intro:tr('Ледяной Титан снова на перевале, но теперь он зовёт кого-то по именам из списка. Это не страж Капитана, а память о том, кого он так боится потерять.','The Frost Titan is back, calling names from the list. He isn’t the Captain’s guard, but a memory of the people the Captain is afraid to lose.'),
    objective:tr('Разбей дозор и сними печать Титана. После этого уклоняйся от топота и бей в ответ.','Break the watch and remove the Titan’s ward. Then dodge its stomp and counterattack.'),
    kind:'boss',reward:1550,
    encounters:[E('Павший дозор','Fallen Watch',['plate','plate','crossbow','bomber','healer','warlock']),E('Ледяной круг','Ring of Ice',['plate','catapult','warlock','healer','bomber','hound']),E('Ледяной Титан','Frost Titan',['hound','crossbow','plate'],'frost_titan')],
    after:tr('Перевал запомнил другую развязку. В долине звонят на сбор: до последнего удара осталась одна осада.','The pass remembers a different ending. The valley bell sounds the muster: one siege remains before the final strike.')
  },{
    chapter:7,map:1,chapterTitle:dawn,title:tr('До первого света','Before First Light'),
    bonus:{title:tr('Рассечь колонну','Split the Column'),objective:tr('Выйди за ворота и разбей резерв, пока он не пошёл на Бастион.','Go beyond the gate and break the reserve before it advances on the Bastion.'),encounter:E('Резерв осады', 'Siege Reserve', ['catapult', 'catapult', 'plate', 'plate', 'healer', 'warlock', 'bomber']),reward:1000},
    intro:tr('Люди, которых ты вывел из крепостей, разожгли фонари у ворот. Капитан стягивает войска к месту, где прозвенел первый колокол.','The people you brought out of the fortresses light lanterns by the gate. The Captain is gathering his forces where the first bell rang.'),
    objective:tr('Выдержи пять атак. Уничтожай осаду раньше, чем она проломит Бастион.','Hold for five attacks. Take out siege engines before they break the Bastion.'),
    kind:'defense',reward:1150,choice:choice('Союзники принесли запасы. Усилить снаряжение или узнать, откуда придёт первая волна?','Your allies brought supplies. Upgrade your gear or scout where the first attack will come from?'),
    encounters:[E('Первый натиск','First Charge',['hound','hound','crossbow','raider','bomber','warlock']),E('Осадный дозор','Siege Scouts',['catapult','plate','plate','healer','crossbow']),E('Латный удар','Armored Assault',['plate','plate','bomber','warlock','healer'],'siege_breaker'),E('Две катапульты','Two Catapults',['catapult','catapult','raider','plate','healer','crossbow','hound']),E('Кольцо у ворот','Ring at the Gate',['plate','plate','warlock','warlock','healer','bomber','hound','crossbow'])],
    after:tr('Бастион стоит. Теперь пора сделать то, чего Капитан не ждёт: выйти за ворота.','The Bastion stands. Now do what the Captain least expects: go out beyond the gate.')
  },{
    chapter:7,map:1,chapterTitle:dawn,title:tr('Разомкнуть кольцо','Break the Ring'),
    bonus:{title:tr('Якорь, которого нет на карте','The Uncharted Anchor'),objective:tr('Разбей потайной якорь, пока он не восстановил разомкнутое кольцо.','Break the hidden anchor before it can restore the siege ring.'),encounter:E('Потайной якорь', 'Hidden Anchor', ['plate', 'plate', 'warlock', 'healer', 'bomber', 'crossbow'], 'rift_lord'),reward:1200},
    intro:tr('У осады три узла. Через них Капитан держит ворота в одном и том же мгновении. Если оставить хоть один, в любой момент всё вернётся назад.','The siege is tethered to three anchors. They keep the gates caught in the same moment. Leave one intact and the whole siege can rewind.'),
    objective:tr('Зачисти узлы осады и подойди к каждому, чтобы разомкнуть кольцо.','Clear the siege anchors and approach each to break the ring.'),
    kind:'assault',reward:1150,
    encounters:[E('Якорь огня','Fire Anchor',['bomber','bomber','warlock','plate','crossbow']),E('Якорь воды','Water Anchor',['plate','plate','healer','warlock','bomber','hound']),E('Якорь памяти','Memory Anchor',['catapult','plate','plate','warlock','healer','crossbow','hound'])],
    after:tr('Кольцо разомкнуто. Но противовес ещё должен доехать до колокольни.','The ring is broken. The counterweight still has to reach the bell tower.')
  },{
    chapter:7,map:1,chapterTitle:dawn,title:tr('Последний обоз','The Last Convoy'),
    intro:tr('Слиток, который ты вывез из кузниц, стал противовесом. Люди проверяют крепление и просят выслушать Капитана прежде, чем ударит колокол.','The ingot you brought out of the foundries is now a counterweight. The townsfolk check its fastening and ask you to hear the Captain out before the bell rings.'),
    objective:tr('Доведи противовес до башни. Обоз не двинется, пока герой далеко или рядом остаются враги.','Take the counterweight to the tower. The convoy stops if the hero is far away or enemies remain nearby.'),
    kind:'escort',escortGate:2,reward:1150,
    encounters:[E('Просека','Clearing',['hound','hound','crossbow','bomber','warlock']),E('Дорога к площади','Road to the Square',['catapult','plate','plate','bomber','healer','crossbow']),E('Последний кордон','Last Cordon',['plate','plate','warlock','warlock','healer','bomber','hound']),E('Колокольня','Bell Tower',['catapult','plate','plate','healer','warlock','crossbow','bomber'])],
    after:tr('Противовес встал на место. С другой стороны колокола ждёт Первый Капитан.','The counterweight locks into place. On the other side of the bell, the First Captain waits.')
  },{
    chapter:7,map:1,chapterTitle:dawn,title:tr('Последний рассвет','The Final Dawn'),
    intro:tr('Капитан признаётся: он возвращал эту ночь, чтобы спасти гарнизон. Каждый раз людей становилось меньше. Ты кладёшь письма на камень. Утро должно наступить, даже если оно будет не таким, как он хотел.','The Captain admits he has been winding back this night to save his garrison. Every time, fewer people remained. You lay the letters on a stone. Morning has to come, even if it isn’t the one he wanted.'),
    objective:tr('Пройди через последние отряды, победи Первого Капитана и останови повторение ночи.','Push through the final detachments, defeat the First Captain and end the repeating night.'),
    kind:'finale',reward:2000,
    encounters:[E('Сломанная стража','Broken Guard',['plate','plate','crossbow','warlock','healer','hound']),E('Тень первой осады','Shadow of the First Siege',['catapult','bomber','plate','warlock','healer','hound'],'siege_breaker'),E('Последний рубеж','Final Line',['plate','plate','healer','healer','crossbow','bomber','warlock']),E('Первый Капитан','First Captain',['plate','crossbow','bomber'],'void_herald')],
    after:tr('На пятом ударе колокол смолк. Над стеной показалось солнце. На рассвете герой повесил у ворот знамя старого полка. Впервые оно затрепетало не от осадного огня, а от ветра.','On the fifth strike the bell fell silent. Sunlight came over the wall. At dawn the hero hung the old regiment’s banner at the gate. For the first time it stirred in the wind, not the fire of a siege.')
  }
];
