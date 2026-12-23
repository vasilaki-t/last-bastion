// Dossiers come from the actual content definitions, not a second bestiary roster.
import {content,huntBossRoster,crystalWardenRoster,type EnemyAbility,type EnemyDef} from '@lb/content';
type Copy={ru:string;en:string};
const txt=(ru:string,en:string):Copy=>({ru,en});
export const codexRoster:Record<string,EnemyDef>={...content.enemies,...huntBossRoster(content.enemies),...crystalWardenRoster(content.enemies)};
export const codexEntries=()=>Object.entries(codexRoster).sort((a,b)=>Number(!!b[1].boss)-Number(!!a[1].boss)||a[1].fromWave-b[1].fromWave);
export function codexRole(d:EnemyDef):Copy{
 if(d.boss)return txt('Босс','Boss');
 if(d.siege||d.buildingsOnly)return txt('Осадный','Siege');
 if(d.abilities?.some(a=>a.type==='heal_allies'))return txt('Лекарь','Healer');
 return d.range>3?txt('Дальний бой','Ranged'):txt('Ближний бой','Melee');
}
const pct=(n:number)=>Math.round(n*100)+'%';
export function codexAbility(a:EnemyAbility,boss:boolean):Copy{
 switch(a.type){
  case 'heal_allies':return txt('Лечит союзников в радиусе '+a.radius+' каждые '+a.every+' с. Устрани лекаря первым.','Heals allies within '+a.radius+' every '+a.every+' s. Eliminate the healer first.');
  case 'fireball':return txt('Огненный снаряд с радиусом взрыва '+a.radius+'. Не стой рядом с целью.','Fireball with explosion radius '+a.radius+'. Do not crowd near its target.');
  case 'explode':return txt('Взрывается при гибели (радиус '+a.radius+'). Добивай издали.','Explodes on death (radius '+a.radius+'). Finish from range.');
  case 'stomp':return txt('Топот: радиус '+a.radius+', оглушение '+a.stun+' с. Уходи из зоны.', 'Stomp: radius '+a.radius+', stun '+a.stun+' s. Leave the danger area.');
  case 'summon':return txt('Вызывает подкрепление ×'+a.count+'. '+(boss?'Прерывай отмеченный призыв или уничтожай помощников.':'Уничтожь источник призыва.'),'Summons ×'+a.count+'. '+(boss?'Interrupt a marked summon or eliminate the adds.':'Eliminate the summoner.'));
  case 'spit':return txt('Плевок замедляет на '+pct(a.slow)+' на '+a.duration+' с. Держи дистанцию.','Spit slows by '+pct(a.slow)+' for '+a.duration+' s. Keep your distance.');
  case 'fire_ring':return txt('Огненное кольцо радиусом '+a.radius+'. Уходи из красной зоны.','Fire ring radius '+a.radius+'. Leave the red area.');
  case 'summon_at_hp':return txt('При '+pct(a.hp)+' ОЗ вызывает подкрепление ×'+a.count+'. Сохрани массовое умение.','At '+pct(a.hp)+' HP summons ×'+a.count+' adds. Save an area ability.');
  case 'enrage':return txt('При '+pct(a.hp)+' ОЗ ускоряет атаки. Добивай, не стой под ударами.','Enrages at '+pct(a.hp)+' HP. Finish quickly, avoid standing in its attacks.');
  case 'leap':return txt('Прыжок с дистанции до '+a.range+'. Береги уворот.','Leaps from up to '+a.range+' away. Save your dodge.');
  case 'harden':return txt('Броня +'+a.armor+' на '+a.duration+' с. Пережди усиление или атакуй умениями.','Gains '+a.armor+' armor for '+a.duration+' s. Wait out the buff or use skills.');
  case 'marked_strike':return txt('Отмеченный удар: подготовка '+a.windup+' с, радиус '+a.radius+'. Уйди с метки до удара.','Marked strike: '+a.windup+' s windup, radius '+a.radius+'. Leave the marker before impact.');
 }
}
export function codexAdvice(d:EnemyDef):Copy[]{
 const out=(d.abilities??[]).map(a=>codexAbility(a,!!d.boss));
 if(d.buildingsOnly||d.siege)out.unshift(txt('Цель — здания. Перехвати до подхода к Бастиону.','Targets structures. Intercept before it reaches the Bastion.'));
 if(d.boss)out.unshift(txt('В походах некоторые атаки открывают окно уязвимости; бей в этот момент.','In expeditions some attacks open a vulnerability window; strike then.'));
 if(!out.length)out.push(d.range>3?txt('Сократи дистанцию или атакуй издали.','Close the distance or attack from range.'):txt('Перехватывай на дороге к Бастиону.','Intercept on the road to the Bastion.'));
 return out;
}
