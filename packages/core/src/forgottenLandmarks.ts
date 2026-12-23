import type {FlState} from './forgottenLands';
export const FL_LANDMARKS=[
{id:'green.haven',p:{x:23,y:18},name:'Последний бастион',en:'Last Bastion',description:'Последний безопасный очаг долины. Старейшина координирует дозор, кузнец снабжает защитников.',descEn:'The valley’s last safe hearth. The elder coordinates the watch; the smith supplies its defenders.'},
{id:'green.wolves',p:{x:12,y:9},name:'Волчья роща',en:'Wolf grove',description:'Охотники дозора знают здесь следы волков. Серебряный след встречается редко.',descEn:'Watch hunters know the wolves’ tracks here. Silver tracks are rare.'},
{id:'green.lake',p:{x:8,y:7},name:'Берег старого озера',en:'Old lake shore',description:'До набегов здесь проходила дорога к маленькой пристани. Берег помнит потерянные вещи жителей.',descEn:'Before the raids, a road led to a small landing. The shore remembers the villagers’ lost possessions.'},
{id:'green.spring',p:{x:11,y:19},name:'Целебный источник',en:'Healing fountain',description:'Разведчики возвращаются сюда после долгого пути. Вода источника восстанавливает силы.',descEn:'Scouts return here after long journeys. The spring restores their strength.'},
{id:'green.boars',p:{x:10,y:27},name:'Кабаньи угодья',en:'Boar grove',description:'Лесорубы проложили тропы между деревьями. Кабаны заняли опустевшие угодья.',descEn:'Woodcutters carved paths between the trees. Boars have claimed the abandoned grounds.'},
{id:'green.mine',p:{x:38,y:9},name:'Восточный рудник',en:'Eastern mine',description:'Руда кормит кузницу Бастиона, но лесные духи не покидают старые выработки.',descEn:'Ore feeds Bastion’s forge, but forest sprites still haunt the old workings.'},
{id:'green.camp',p:{x:38,y:25},name:'Гоблинский лагерь',en:'Goblin camp',description:'Налётчики заняли южные тропы и вынуждают жителей искать укрытие у Бастиона.',descEn:'Raiders hold the southern paths, forcing villagers to shelter at Bastion.'},
{id:'green.return',p:{x:38,y:20},name:'Камень возврата',en:'Return stone',description:'Древний путевой камень связывает восточный берег с Бастионом. Его нужно активировать.',descEn:'An old waystone links the east bank to Bastion. Activate it before use.'},
{id:'green.ruins',p:{x:42,y:26},name:'Ворота руин',en:'Ruins gate',description:'Старые стены стали рубежом гоблинского войска. За воротами скрывается крепость короля.',descEn:'Old walls became the goblin army’s frontier. The king’s stronghold lies beyond.'},
{id:'green.secret',p:{x:12,y:30},name:'Покинутое поселение',en:'Abandoned camp',description:'Тайный ход вывел к поселению, забытому после набегов. Здесь лес отвоевал старые жилища.',descEn:'A hidden passage leads to a camp forgotten after the raids. The forest has reclaimed its homes.'},
] as const;
export type FlLandmarkId=typeof FL_LANDMARKS[number]['id'];
export function flLandmarkAvailable(s:FlState,id:FlLandmarkId){return id==='green.ruins'?s.quest>=3:id==='green.secret'?s.claimed.includes('secretGate'):true;}
