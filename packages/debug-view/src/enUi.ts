// Front-end labels and message fragments. Save data and game events retain stable IDs.
const pairs=(source:string):Record<string,string>=>Object.fromEntries(source.trim().split('\n').filter(Boolean).map(line=>{const i=line.indexOf('|');return [line.slice(0,i),line.slice(i+1)];}));
export const enUi=pairs(`
Настройки ниже относятся только к классической обороне. Выбор героя начинает новый бой.|These settings only apply to classic defense. Choosing a hero starts a new battle.
Выбери героя, сложность и волны|Choose a hero, difficulty and waves
Испытай каждого героя · 17 боссов|Train every hero · 17 bosses
Равный старт · сравни результат|Equal start · compare your result
Уходи от топота и бей после спада брони.|Dodge the stomp and strike after the armor fades.
Сначала лекари, затем босс. Береги массовые умения.|Healers first, then the boss. Save your area skills.
Выходи из отмеченной зоны. В конце судья ускоряется.|Leave the marked area. The judge speeds up at low health.
Береги уворот от прыжка и устраняй стрелков.|Save your dodge for the leap and eliminate archers.
Уходи с метки. Уничтожай подкрепление.|Leave the marker. Eliminate the reinforcements.

Язык|Language
Путь героя|Hero journey
Общий прогресс героя во всех режимах. Сохраняется в этом браузере и не меняет боевые характеристики.|Hero progress across all modes. Stored in this browser and does not change combat stats.
Академия героев|Hero Academy
Испытай каждого героя · 8 боссов|Try every hero · 8 bosses
Как на устройстве|Device language
Русский|Русский
Схема|Map View
Лёгкий|Easy
Средний|Normal
Сложный|Hard
Ад|Hell
Лёгкий (v4)|Easy (v4)
Средний (v4)|Normal (v4)
Сложный (v4)|Hard (v4)
Ад (v4)|Hell (v4)
Лёгкий (v3)|Easy (v3)
Средний (v3)|Normal (v3)
Сложный (v3)|Hard (v3)
Ад (v3)|Hell (v3)
Лёгкий (v2)|Easy (v2)
Средний (v2)|Normal (v2)
Сложный (v2)|Hard (v2)
Ад (v2)|Hell (v2)
Легко|Easy
Нормально|Normal
Тяжело|Hard
Кошмар|Nightmare
Подстройка включена: фиксированный баланс не действует.|Adaptive difficulty is on. Fixed balance does not apply.
Кампания|Campaign
Повторить главу|Retry chapter
Сохранение недоступно: прогресс останется только в этой вкладке. Не закрывайте её.|Saving is unavailable: progress remains in this tab only. Do not close it.
Герой, экипировка и золото на входе в главу сохранены.|Hero, gear and gold at the chapter entrance are saved.
Бесконечный|Endless
Кооператив|Co-op
Кооп: бесконечный|Co-op: Endless
Арена|Arena
Поход|Expedition
Поход с друзьями|Expedition with Friends
Дуэль|Duel
Здесь пока нет завершённых боёв в этой категории. Первый результат появится после игры.|No completed battles in this category yet. Finish a battle to see a result.
Поход: 10 волн. Постоянные очки останутся у героя.|Expedition: 10 waves. Your hero keeps permanent attribute points.
Все цели кампании выполнены.|All campaign goals completed.
Высший ранг|Maximum rank
Второй стиль на арене открыт.|Second Arena style unlocked.
До следующего ранга|Next rank
До следующего уровня|Next level
Выходите из красного круга. Бейте, когда спадёт броня.|Get out of the red circle. Attack when the armor wears off.
Перехватывайте гончих и выходите из красных кругов.|Intercept the hounds and stay out of red circles.
Не стойте в красном круге. Под конец босс атакует быстрее.|Stay out of the red circle. The boss attacks faster near the end.
Пассивное умение — работает само|Passive skill: always active
Загрузка… 0%|Loading… 0%
Отменено|Canceled
Атрибуты|Attributes
Сила|Strength
Ловкость|Agility
Интеллект|Intelligence
Выживаемость|Survivability
Здоровье|Health
Регенерация здоровья|Health regen
Вампиризм|Lifesteal
Магический вампиризм|Spell lifesteal
Атака|Attack
Урон|Damage
Атак в секунду|Attacks per second
Урон в секунду|Damage per second
Урон по площади|Splash damage
Шанс крита|Critical chance
Множитель крита|Critical multiplier
Дальность|Range
Стихия атаки|Attack element
обычная|Physical
мороз — шанс заморозить|Frost: chance to freeze
лёд — замедление|Ice: slows enemies
огонь — поджог|Fire: burns enemies
яд — долгий урон|Poison: damage over time
Умения и прочее|Skills and other stats
Мана|Mana
Регенерация маны|Mana regen
Сила умений|Spell power
Сокращение перезарядки|Cooldown reduction
Скорость бега|Move speed
Дары|Boons
Обучение начнётся заново|The tutorial will restart
Гончая прыгает на героя издалека|Hounds can leap onto your hero.
Латник поднял стену щитов: броня выше на 3 с|The armored soldier raises its shield: extra armor for 3 sec.
Раненый налётчик в ярости: бьёт быстрее|A wounded raider attacks faster.
Болт арбалетчика замедляет героя|Crossbow bolts slow your hero.
Знахарь лечит врагов — бейте его первым|Healers restore enemy health. Take them out first.
Колдун бросает огонь в героя или Бастион|Warlocks hurl fire at your hero or the Bastion.
Подрывник взрывается у Бастиона — перехватывайте|Bombers explode at the Bastion. Intercept them first.
Перехватите быстрых гончих!|Intercept the fast hounds!
Голем держит строй. Разбейте катапульту!|The golem holds the line. Destroy the catapult!
Прорвитесь к катапульте!|Break through to the catapult!
Умение не изучено — нажмите +|Skill not learned. Tap +.
Перезарядка|Cooldown
Не хватает маны|Not enough mana
Сейчас нельзя|Unavailable right now
Подойдите к нужному магазину|Move closer to the right shop
Не хватает золота|Not enough gold
Инвентарь и рюкзак полны|Inventory and backpack are full
Нельзя надеть вторые ботинки. Улучшите текущие.|You already have boots. Upgrade them.
Такой предмет уже есть|You already own this item
Нет компонентов рецепта|Missing recipe components
Стопка полная|Stack full
Максимальный уровень|Maximum level
Не больше 3 томов за волну|At most 3 tomes per wave
Бастион цел|Bastion is at full health
Неизвестный предмет|Unknown item
Дар за победу над боссом|Boon for defeating a boss
выберите один|Choose one
Возврат к бастиону… Не двигайтесь|Returning to the Bastion… Stay still
Возврат прерван, свиток сохранён|Return interrupted. Scroll not consumed.
Вы вернулись к бастиону|You returned to the Bastion
Талант выбран|Talent selected
Топот стража: оглушение!|Guardian's stomp stuns!
Босс призывает гончих|Boss summons hounds
Босс зовёт подкрепление|Boss calls reinforcements
Босс в ярости|Boss enraged
Огненное кольцо|Ring of Fire
Босс вступил в бой|Boss awakened
Финальная битва|Final battle
Подойдите к боссам у порталов|Approach the bosses at the portals
Боссы пронумерованы на мини-карте. Подходите к ним по одному; из красной зоны выходите уворотом.|Bosses are numbered on the minimap. Approach one at a time and dodge out of red zones.
Песчаная буря|Sandstorm
враги быстрее, Бастион стреляет медленнее|Enemies move faster; the Bastion fires slower
Буря стихла|The storm has passed
В лагере снова засели стражи — там золото и Сила рощи|The camp guards are back. Defeat them for gold and Grove Power.
Журнал походов|Expedition Journal
новый!|New!
Победа! Бастион выстоял|Victory! The Bastion held
Бастион пал|The Bastion has fallen
Волна|Wave
Уровень|Level
Убито врагов|Enemies defeated
Урон героя|Hero damage
Золото|Gold
Смертей|Deaths
Время|Time
Рекорд героя|Hero record
Мастерство героя|Hero mastery
Опыт походов|Expedition XP
Не готов|Not Ready
Готов|Ready
связь есть|Connected
нет связи — подождите|Waiting for connection
Матч уже идёт. Попросите ведущего начать новую игру, чтобы присоединиться.|A match is already in progress. Ask the host to start a new one.
У игроков разные версии. Обновите страницу у всех.|Versions don't match. Everyone needs to refresh.
Это комната другого режима. Откройте полную ссылку ведущего.|This room uses another mode. Open the host's full invite link.
Не больше 4 игроков.|4 players maximum.
Характеристики изменились после готовности. Обновите их и снова нажмите «Готов».|Your attributes changed. Update them and select Ready again.
Ссылка|Link
Введите код из 4 или 6 букв и цифр.|Enter a 4- or 6-character code.
Создаю комнату…|Creating room…
Такая комната уже есть. Создайте ещё раз.|That room already exists. Try creating another.
Комната не найдена. Проверьте код и что ведущий уже в лобби.|Room not found. Check the code and make sure the host is in the lobby.
Связь не установилась. Проверьте интернет и попробуйте ещё раз.|Could not connect. Check your internet and try again.
Скопировано|Copied
Копировать ссылку|Copy link
Последний бастион|Last Bastion
Создайте комнату или войдите по коду приглашения. Аккаунт не нужен.|Create a room or join with an invite code. No account required.
Подключение…|Connecting…
Не удалось подключить комнату. Можно создать комнату по коду на сайте игры.|Couldn't connect. You can create a room with an invite code on the game website.
Связь с ведущим потеряна|Lost connection to the host
Рассинхронизация с другим игроком — начните заново|Multiplayer fell out of sync. Start a new match.
Опыт|Experience
Статы|Stats
Кузница|Forge
Лавка|Shop
Таверна магов|Mage Tavern
Бастион|Bastion
Стрелковая башня|Arrow Tower
быстрые выстрелы|Rapid shots
Огненная башня|Fire Tower
поджигает врагов|Burns enemies
Ледяная башня|Ice Tower
замедляет врагов|Slows enemies
Ядовитая башня|Poison Tower
отравляет надолго|Poisons enemies
Прочность +20%|Health +20%
Броня +3|Armor +3
Урон атаки +30%|Attack damage +30%
Починка +25%|Repair 25%
СИЛ|STR
ЛОВ|AGI
ИНТ|INT
мана/с|mana/sec
бег|move speed
крит|crit
крит ×|crit ×
аура брони|armor aura
микро-баш|mini-stun
максимум|max
Базовые|Basic
Составные|Crafted
Легендарные|Legendary
Мифические|Mythic
Божественные|Divine
Первородные|Primordial
Солнечные|Solar
часть ★|component ★
Активный|Active
При замене:|If replaced:
пропадёт активное умение|You will lose the active ability
часть бонусов исходного предмета снизится|Some existing stats will decrease
На следующем уровне:|At the next level:
собрать|Craft
дешевле|Savings
улучшить надетое|Upgrade equipped item
собрать из деталей|Craft from components
надеть сразу|Equip immediately
Быстрая покупка: пока нет подходящей доступной вещи|Quick buy: no suitable item available
Все посты заняты|All guard posts occupied
Охраняет бастион до гибели|Defends the Bastion until defeated
Для покупки вернитесь на площадь|Return to the plaza to buy
В рюкзаке бонусы не действуют|Backpack items grant no bonuses
Нажмите, чтобы применить|Tap to use
Пока ничего — сцены появятся по ходу игры.|No scenes yet. They unlock as you play.
Базовый|Basic
Составной|Crafted
Легендарный|Legendary
Мифический|Mythic
Божественный|Divine
Первородный|Primordial
Солнечный|Solar
Вложить очко|Spend a point
План экипировки|Gear plan
Улучшения экипировки|Gear upgrades
В рюкзаке|In backpack
Цель|Goal
Ферма закрыта: финальная битва|Farm closed during the finale
На бастион напали!|The Bastion is under attack!
Гончие|Hounds
Катапульты|Catapults
Босс|Boss
Катапульта!|Catapult!
бьёт Бастион издалека — сломайте её героем|It hits the Bastion from range. Destroy it with your hero.
Катапульта стреляет дальше Бастиона. Нажмите на неё — герой пойдёт ломать.|The catapult outranges the Bastion. Tap it to send your hero after it.
Авторемонт: не хватает золота|Auto-repair: not enough gold
Авторемонт включён|Auto-repair enabled
Уворот|Dodge
Возврат к бастиону начат|Returning to the Bastion
Ведите пальцем в нижней половине экрана или слева. Касание без движения — идти туда или атаковать.|Drag the lower half or left side to move. Tap a spot or enemy to move or attack.
Двигайтесь: WASD/стрелки или клик по земле. Клик по врагу — атаковать.|Move with WASD, arrow keys, or a click on the ground. Click an enemy to attack.
Изучите умение: нажмите зелёный «+» над кнопкой 1.|Learn a skill: tap the green + above button 1.
Нажмите «Волна!» — враги пойдут из порталов по дорогам к Бастиону.|Tap Wave! Enemies will leave the portals and follow the roads to the Bastion.
Встретьте врагов и примените умение (кнопка 1–4). Герой атакует сам, когда враги рядом.|Meet the wave and use a skill (button 1–4). Your hero attacks automatically when enemies are close.
За золото покупайте предметы в домиках вокруг площади и улучшайте Бастион — нажмите на домик или на Бастион.|Spend gold at the shops around the plaza or upgrade the Bastion by tapping it.
Обучение пройдено. Удачи — впереди волны и финальная битва!|Tutorial complete. Good luck with the waves and the final battle!
как задумано|as designed
Походы героев|Hero Expeditions
Постоянные характеристики · соло и с друзьями|Permanent stats · solo or with friends
Арена чемпионов|Champions' Arena
Дуэли один на один|One-on-one duels
Великий поход|Grand Expedition
Школа тактики|Tactical School
11 задач · изучите сильные стороны героев|11 puzzles · explore hero strengths
Шесть рубежей · один герой|Six frontiers · one hero
Дуэль с другом|Friendly duel
Испытание друзей|Friend challenge
Один бой · одинаковый старт · сравни результат|Same battle · equal start · compare scores
Лига и друзья|League & friends
12 испытаний · равный старт · сравни результат|12 trials · equal start · compare scores
С другом или офлайн · равные условия|Friend or offline · fair start
Играть с друзьями|Play with Friends
Комната на 2–4 игрока|Room for 2–4 players
Журнал Бастиона|Bastion Journal
История и личный рейтинг|History and personal rankings
Настройки|Settings
Графика, звук и игра|Graphics, sound, and gameplay
здоровье|health
До 100 опыта за успешный поход.|Up to 100 XP for a successful expedition.
До 115 опыта за успешный поход.|Up to 115 XP for a successful expedition.
+ урон атаки|+ attack damage
броня и скорость атак|armor and attack speed
мана и сила умений|mana and spell power
Перераспределить очки|Reset attributes
+20 опыта за 5-ю волну, +25 за 10-ю, +55 за победу (на сложном и в Аду +70). Одна награда за этап в каждом походе.|+20 XP for wave 5, +25 for wave 10, +55 for victory (+70 on Hard and Hell). Each milestone pays once per expedition.
Браузер не сохранил изменения.|The browser could not save your changes.
Сейв похода не удалось открыть.|The saved expedition could not be opened.
Удалить только текущий соло-поход? Постоянный герой и его очки сохранятся.|Discard only the current solo expedition? Your hero and permanent points will be kept.
Это не резервная копия героев.|This is not a hero backup.
Копия загружена. Имеющийся прогресс не уменьшился.|Backup imported. Existing progress was not reduced.
Не удалось прочитать или сохранить копию.|Could not read or save the backup.
Удар по соседу пробивает стойку.|Hit an adjacent foe through their guard.
Удар слабее, зато прикрывает от ответа.|A lighter hit, but protects you from the counterattack.
Стрела и шаг назад, если есть место.|Fire and step back if there is room.
Удар сильнее и дальше, но без отскока.|A stronger, longer shot without retreating.
Атакует соседа и защищается.|Attack an adjacent foe and guard.
Подставляет щит: сильнее бьёт в ответ на атаку.|Raise your shield to hit back harder if attacked.
Разряд достаёт на три клетки.|The spark reaches up to three tiles.
Пробивает стойку с двух клеток.|Breaks guard from two tiles away.
Выбери свободную клетку: дракон бьёт рядом два хода.|Choose an empty tile. The dragon attacks adjacent foes for two turns.
Выбери клетку рядом с врагом: одна вспышка вместо призыва.|Choose a tile near your foe. A single blast instead of a summon.
Быстрый удар|Quick Strike
Тяжёлый удар|Heavy Strike
Уйдёт в защиту|Will Guard
Шагнёт вперёд|Will Advance
Отступит|Will Retreat
Выбери подсвеченную клетку.|Choose a highlighted tile.
Шаг назад выведет тебя из дальности удара.|Step back to move out of attack range.
Тяжёлый удар: защита режет урон пополам.|Heavy strike coming. Guard halves the damage.
Враг приближается. Шагни навстречу или восстанови силы в защите.|The foe is advancing. Move in or guard to recover stamina.
Враг прикроется. Можно восстановить силы или сменить дистанцию.|The foe will guard. Recover stamina or change distance.
Подойди ближе, чтобы достать врага.|Get closer to reach your foe.
Ты в дальности. Выбери удар или защити себя от ответа.|You're in range. Attack or guard against a counter.
Слишком далеко|Out of range
Не хватает сил|Not enough stamina
Вперёд|Advance
на 1 клетку|1 tile
Назад|Back
Защита|Guard
½ урона, +1 выносл.|½ damage, +1 stamina
Отменить прицел|Cancel targeting
Дракончик уже в бою|The dragon is already in play
3 силы|3 stamina
Семь клеток арены|Seven arena tiles
Выносливость|Stamina
Победа|Victory
Поражение|Defeat
Ничья|Draw
Жетоны и мастерство не потеряны.|No tokens or mastery were lost.
Надето|Equipped
Реванш|Rematch
Начать дуэль|Start Duel
Турнир пройден|Tournament complete
Испытай другого героя: у каждого отдельное снаряжение и мастерство.|Try another hero. Each has their own gear and mastery.
Тренировка: повторить пройденный бой|Practice: replay a duel
Любой побеждённый соперник, без наград и изменения турнирного прогресса.|Fight a defeated opponent again without rewards or tournament changes.
Покупка заменяет вещь в том же слоте.|Purchases replace gear in the same slot.
Тренировка · без наград|Practice · no rewards
Последний бастион · отдельный режим|Last Bastion · standalone mode
На 100 откроется второй стиль|Second style unlocks at 100 mastery
Доступны два стиля. Нажми «Стиль», чтобы сменить приём до дуэли.|Two styles available. Select Style to switch moves before a duel.
Браузер не даёт сохранить прогресс. Не закрывай вкладку.|The browser won't save your progress. Keep this tab open.
Ломает стойку|Breaks guard
Держит дистанцию|Keeps distance
Атакует из стойки|Attacks from guard
Бьёт разрядом издали|Uses ranged lightning
Контролирует клетки|Controls tiles
Болотный стрелок|Marsh Archer
Рунный дозорный|Rune Sentinel
Чемпион рубежа|Frontier Champion
Сближается, чередует тяжёлые удары и защиту.|Closes in and alternates heavy strikes with guard.
Отступает от тех, кто подходит вплотную.|Steps back from opponents who get too close.
Бьёт на две клетки и прикрывается стойкой.|Attacks from two tiles away and can guard.
На половине здоровья усиливает удары и бьёт дальше.|At half health, attacks hit harder and reach farther.
Выстрел с отскоком|Retreating Shot
Прицельный выстрел|Aimed Shot
Щитовой выпад|Shield Lunge
Стойка с ответом|Counter Stance
Дальняя искра|Long Spark
Пробойный разряд|Piercing Bolt
Огненная искра|Fire Spark
Пробой|Guard Break
Клинок караула|Guard Blade
Секира героя|Hero's Axe
Стёганка|Quilted Armor
Панцирь чемпиона|Champion's Armor
Печать равновесия|Seal of Balance
Медальон рубежа|Frontier Medallion
Дуэль началась. Читай намерение соперника перед ходом.|Duel started. Check your opponent's intent before acting.
Стойка: меньше урона, больше сил.|Guard: less damage taken, more stamina.
Искра взорвалась.|The spark exploded.
Дракончик занял клетку.|The dragon took its tile.
Враг не достал.|The enemy couldn't reach you.
Удар дракончика.|The dragon struck.
Дистанция изменилась.|Distance changed.
Движение врага остановлено.|Enemy movement stopped.
Тяжёлый удар прерван.|Heavy attack interrupted.
Тренировочная победа, без наград.|Practice victory, no rewards.
`);
export const enFragments=pairs(`
Хрустальные хранители|Crystal Wardens
титаны v20|titans v20
Второй стиль на арене через|Second Arena style in
В меню|Main Menu
Волна|Wave
волна|wave
Боссы|Bosses
последняя|final wave
врагов|enemies
Ферма|Farm
На бастион напали!|The Bastion is under attack!
Сила рощи|Grove Power
версия|version
не более|up to
на характеристику|per attribute
Сила|Strength
Ловкость|Agility
Интеллект|Intelligence
СИЛ|STR
ЛОВ|AGI
ИНТ|INT
собрать из деталей|craft from components
составной|crafted
легендарный|legendary
мифический|mythic
божественный|divine
первородный|primordial
солнечный|solar
базовый|basic
из:|from:
аура брони|armor aura
бег|move speed
скорость только от лучшей пары|only the fastest boots affect movement
огонь: поджог|fire: burns
яд: долгий урон|poison: damage over time
лёд: замедление|ice: slows
мороз: шанс заморозить|frost: chance to freeze
микро-баш|mini-stun
Активный|Active
Свиток возврата|Return Scroll
Укрепление|Fortification
К бастиону за|Return to the Bastion in
Движение и урон прерывают|Movement and damage interrupt
до|up to
в стопке|per stack
Сохранённый забег|Saved run
сделан в прошлой версии игры — продолжить его нельзя|was saved in an incompatible version
Копировать ссылку|Copy link
броня и скорость атак|armor and attack speed
мана и сила умений|mana and spell power
уровня целиком|full levels
остаётся|remaining
на эту волну|this wave
уровня · осталось|of a level · remaining
При ≤|At ≤
купит|buys
за|for
Работает издалека, не чаще раза в|Works remotely, at most once every
Вы пока один|You are alone
Скажите другу код комнаты или пришлите ссылку|Send a friend the room code or invite link
Если он нажал, а здесь его нет|If they joined but aren't listed here
Выберите героя и нажмите «Готов» — игра начнётся сама, когда все готовы|Pick a hero and select Ready. The match starts when everyone is ready
подключение к комнате|connecting to room
причина|reason
неизвестна|unknown
связь|connection
у него свёрнута игра или слабая связь|game minimized or connection slow
Скопировано|Copied
На бастион напали|The Bastion is under attack
здоровье|health
Качество|Quality
Снаряжение|Gear
Мастерство|Mastery
Кампания|Campaign
Арена|Arena
Турнир · бой|Tournament · Match
Дуэль|Duel
из 4|of 4
Ход|Turn
дистанция|distance
Выносливость|Stamina
Враг|Enemy
дальность|range
награда|reward
шанс оглушить|stun chance
оглушение|stun
по оглушённым|against stunned foes
рикошет наносит|ricochet deals
шанс крита|critical chance
скорость атаки|attack speed
соло v11|solo v11
соло v12|solo v12
соло v14|solo v14
регион v15|region v15
тактика v16|tactics v16
отряд v13|party v13
походы v7|expedition v7
походы v6|expedition v6
походы v5|expedition v5
походы v4|expedition v4
походы v3|expedition v3
походы v2|expedition v2
регенерация здоровья|health regen
броня Бастиона|Bastion armor
Пассивное.|Passive.
снарядов|projectiles
снаряд|projectile
лечащая|healing
опасная|damage
зона|zone
урон по площади|splash damage
радиус площади|splash radius
урона|damage
урон|damage
союзники получают 60% лечения|allied heroes receive 60% healing
следующая атака|next attack
метка:|mark:
по цели|to target
невидимость|stealth
призыв|summon
лечение|heal
ремонт Бастиона|Bastion repair
неуязвим|invulnerable
проклятие|curse
брони|armor
броня|armor
магический вампиризм|spell lifesteal
вампиризм|lifesteal
сила умений|spell power
перезарядка|cooldown
скор. атаки|attack speed
атаки бьют по площади|attacks splash
усиление|buff
мана|mana
крит|crit
максимум|max
расходник|consumable
активный|active
пассивный|passive
расстояние|range
в радиусе|within radius
замедление|slow
скорость|speed
лечащая зона|healing zone
опасная зона|damage zone
через|after
Кузница|Forge
Таверна магов|Mage Tavern
Лавка|Shop
Предметы|Items
План экипировки|Gear plan
Надето|Equipped
В рюкзаке|In backpack
Цель|Goal
Инвентарь|Inventory
Рюкзак|Backpack
без бонусов|no bonuses
Быстрая покупка|Quick Buy
Для героя|For this hero
Великие книги|Greater Tomes
Том опыта|XP Tome
при замене|if replaced
собрать|craft
для рецепта|for recipe
куплено|purchased
скидка|discount
Авторемонт|Auto-repair
Голем-защитник|Guardian Golem
Башни на площади|Plaza Towers
Улучшить башни|Upgrade towers
урон и прочность|damage and health
Прочность|Health
ОЗ|HP
ОЗ/с|HP/sec
очков|points
мс|ms
кадров/с|FPS
к/с|FPS
Сейчас|Current
Количество|Quantity
ур.|Lv.
жет.|tokens
жетонов|tokens
побед|wins
игрока|players
Игроков|Players
Игрок|Player
игрок|player
ведущий|host
локально|local
напрямую|direct
не готов|not ready
готов|ready
в лобби|in lobby
бесконечный|endless
Нажмите|Press
Нажми|Press
Продолжить|Continue
Загрузка|Loading
Проход|Run
Опыт|XP
Свободно|Available
Высший уровень|Max level
Уворот|Dodge
Золото|Gold
Бастион|Bastion
Пролог|Prologue
Эпилог|Epilogue
Вложить очко|Spend a point
не изучено|not learned
★ основная|★ primary
Сохранённые очки|Unspent points
за волну|for wave
проценты|interest
ранний вызов|early call
босс|boss
воин|warrior
с|sec
м|m
з.|g
мин|min
`);
export const uiPatterns: [RegExp,string][]=[
 [/^Основная характеристика: (.+)$/u,'Primary stat: $1'],
 [/^До нового очка: (.+) опыта$/u,'XP until next point: $1'],
 [/^Цель баланса: около (.+)% побед\.$/u,'Balance target: about $1% wins.'],
 [/^Цель для новых героев: около (.+)% побед\.$/u,'Target for fresh heroes: about $1% wins.'],
 [/^Боссы ждут · подойдите на (.+) м$/u,'Bosses are waiting · approach within $1 m'],
 [/^Ферма · \+(.+) за врага$/u,'Farm · +$1 per enemy'],
 [/^Группа через (.+) с$/u,'Next group in $1 sec'],
 [/^Авторемонт: бастион (.+)% · −(.+) з\.$/u,'Auto-repair: Bastion at $1% · −$2 g'],
 [/^Подключаюсь к комнате (.+)$/u,'Joining room $1'],
 [/^Приглашение в комнату (.+)\. Нажмите «Войти»\.$/u,'Invite to room $1. Select Join.'],
 [/^Все готовы — старт через (.+) с$/u,'Everyone ready · starting in $1 sec'],
 [/^Рекорд: волна (.+)$/u,'Record: wave $1'],
 [/^Продолжить: (.+) · волна (.+)$/u,'Continue: $1 · wave $2'],
 [/^Возрождение (.+) с$/u,'Respawn in $1 sec'],
 [/^Герой пал\. Возрождение через (.+) с$/u,'Hero defeated. Respawn in $1 sec'],
 [/^Новый уровень! Изучите умение \(\+\)$/u,'Level up! Learn a skill (+)'],
 [/^Уровень (.+)! Изучите умение \(\+\)$/u,'Level $1! Learn a skill (+)'],
 [/^Уровень походов (.+) · свободно очков: (.+)$/u,'Expedition level $1 · available points: $2'],
 [/^Навык (.+)$/u,'Skill $1'],
 [/^Турнир · бой (.+) из (.+)$/u,'Tournament · Match $1 of $2'],
 [/^Контратака: −(.+) ОЗ тебе\.$/u,'Counterattack: $1 damage to you.'],
 [/^Лечение: \+(.+) ОЗ\.$/u,'Healing: +$1 HP.'],
 [/^Враг теряет силы: −(.+)\.$/u,'Enemy loses $1 stamina.'],
 [/^Потеря сил: −(.+) выносливости\.$/u,'Drained $1 stamina.'],
 [/^Ты: −(.+) ОЗ врагу\.$/u,'You dealt $1 damage.'],
 [/^Враг: −(.+) ОЗ тебе\.$/u,'The enemy dealt $1 damage.'],
 [/^Свиток возврата к бастиону, осталось (.+)$/u,'Return scroll: $1 remaining'],
 [/^До «(.+)»: (.+) ОМ$/u,'Until “$1”: $2 Mastery XP'],
 [/^Лагерь зачищен: \+(.+) золота\. Сила рощи: \+25% урона и скорости атаки на (.+) с$/u,'Camp cleared: +$1 gold. Grove Power: +25% damage and attack speed for $2 sec.'],
];
