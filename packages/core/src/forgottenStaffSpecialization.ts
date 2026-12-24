/** Experimental earned rank-five staff choice; absent means neutral legacy. */
export type FlStaffSpecialization='focus'|'reach';
export type FlStaffChoice='neutral'|FlStaffSpecialization;
export function flStaffChoice(id:string,level:number,raw:unknown):FlStaffChoice{
 return id==='staff'&&level===5&&(raw==='focus'||raw==='reach')?raw:'neutral';
}
export function flStaffPowerFactor(id:string,level:number,raw:unknown){
 const mode=flStaffChoice(id,level,raw);return mode==='focus'?1.2:mode==='reach'?.85:1;
}
export function flStaffRange(id:string,level:number,raw:unknown,base:number){
 const mode=flStaffChoice(id,level,raw);return mode==='focus'?3:mode==='reach'?5:base;
}
export function flStaffSpecializationValid(raw:unknown,level:number,owned:boolean){
 return raw===undefined||owned&&level===5&&(raw==='focus'||raw==='reach');
}
export type FlStaffOwner={owned:readonly string[];weaponLevels:Partial<Record<'staff',number>>;staffSpecialization?:FlStaffSpecialization};
export function flChooseStaffSpecialization(h:FlStaffOwner,choice:FlStaffChoice,atSmith:boolean,raidActive:boolean){
 if(atSmith!==true||raidActive!==false||!h.owned.includes('staff')||h.weaponLevels.staff!==5||!['neutral','focus','reach'].includes(choice))return false;
 const value=choice==='neutral'?undefined:choice;
 if(h.staffSpecialization===value)return false;
 if(value===undefined)delete h.staffSpecialization;else h.staffSpecialization=value;
 return true;
}
