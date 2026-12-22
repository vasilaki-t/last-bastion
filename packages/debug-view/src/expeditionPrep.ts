import {readEquipmentStyle,type Command,type ContractId,type EquipmentStyle} from '@lb/core';
export const PREP_KEY='lb_expedition_prep_v1';
export type ExpeditionPrep={repair:boolean;gear:boolean;builder:boolean;reserve:0|1|2};
export const manualPrep=():ExpeditionPrep=>({repair:false,gear:false,builder:false,reserve:0});
export const recommendedPrep=():ExpeditionPrep=>({repair:true,gear:true,builder:false,reserve:1});
export function readPrep(raw:string|null):ExpeditionPrep|null{
 if(!raw||raw.length>300)return null;
 try{const x=JSON.parse(raw);if(x?.version!==1||typeof x.repair!=='boolean'||typeof x.gear!=='boolean'||typeof x.builder!=='boolean'||![0,1,2].includes(x.reserve))return null;
 return {repair:x.repair,gear:x.gear,builder:x.builder,reserve:x.reserve};}catch{return null;}
}
export function prepStyle(hero:string,style:EquipmentStyle|undefined):EquipmentStyle{
 return readEquipmentStyle(style)??(['warrior','assassin'].includes(hero)?'guardian':'balanced');
}
/** Normal recorded game commands. Do not change an active run or any multiplayer game. */
export function prepCommands(p:ExpeditionPrep,hero:string,style:EquipmentStyle|undefined,contract?:ContractId):Command[]{
 const cmds:Command[]=[];
 if(p.repair)cmds.push({t:'autoRepair',on:true});
 if(p.builder&&contract==='fortifier')cmds.push({t:'autoBuilder',on:true});
 if(p.gear)cmds.push({t:'autoGear',config:{style:prepStyle(hero,style),reserve:p.reserve}});
 return cmds;
}
