import {boonDef,type EquipmentStyle} from '@lb/core';
export const AUTO_BOON_KEY='lb_auto_boon_v1';
export type BoonReason='bastion'|'survival'|'spell'|'attack'|'economy'|'fortification'|'balanced';
export type BoonContext={primary:'str'|'agi'|'int';style:EquipmentStyle;heroHp:number;bastionHp:number;towers:number;wave:number;lastWave:number};
export type BoonRecommendation={index:number;id:string;reason:BoonReason};
const base:Record<string,number>={fury:10,swift:9,vigor:9,leech:9,eye:7,arcane:10,thunder:9,thorns:5,mason:8,towers:5,greed:6,wisdom:6,phoenix:4,source:8};
export function chooseBoon(options:readonly string[],c:BoonContext):BoonRecommendation|undefined{
 const values=options.map((id,index)=>{let score=base[id]??-Infinity,reason:BoonReason='balanced';
 const add=(n:number,r:BoonReason)=>{if(n>0){score+=n;reason=r;}};
 if(!boonDef(id))return {index,id,reason,score:-Infinity};
 if(c.primary==='int'){if(id==='arcane')add(12,'spell');if(id==='source')add(6,'spell');}
 else if(['fury','swift','eye','thunder'].includes(id))add(c.primary==='agi'?9:7,'attack');
 if(c.style==='assault'&&['fury','swift','arcane','thunder','eye'].includes(id))add(4,c.primary==='int'?'spell':'attack');
 if(c.style==='guardian'&&['vigor','leech','mason','source','thorns'].includes(id))add(8,'survival');
 if(c.heroHp<.55&&['vigor','leech','source'].includes(id))add(18,'survival');
 if(c.towers>0&&id==='towers')add(c.style==='guardian'?12:6,'fortification');
 if(c.bastionHp<.75&&id==='mason')add(c.bastionHp<.45?100:36,'bastion');
 else if(c.bastionHp<.75&&id==='towers'&&c.towers>0)add(20,'fortification');
 if(c.wave<c.lastWave*.6&&['greed','wisdom'].includes(id))add(4,'economy');
 else if(c.wave>=c.lastWave*.8&&['greed','wisdom'].includes(id))score-=10;
 return {index,id,reason,score};}).filter(x=>Number.isFinite(x.score));
 const x=values.sort((a,b)=>b.score-a.score||a.index-b.index)[0];return x?{index:x.index,id:x.id,reason:x.reason}:undefined;
}
