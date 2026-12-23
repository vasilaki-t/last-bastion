import type {ExpeditionRouteId} from './expeditionRoutes';
export type FrontierFormation='rush'|'armor'|'archers'|'healers'|'warlocks';
export type WaveObjective=FrontierFormation|'siege';
export type FrontierOrder={wave:number;formation:FrontierFormation;enemy:string;count:number};
const formation={
 rush:{enemy:'hound',count:3},armor:{enemy:'plate',count:3},archers:{enemy:'crossbow',count:3},
 healers:{enemy:'healer',count:2},warlocks:{enemy:'warlock',count:2},
} satisfies Record<FrontierFormation,{enemy:string;count:number}>;
const schedule:Record<ExpeditionRouteId,readonly [FrontierFormation,FrontierFormation,FrontierFormation]>={
 meadow:['armor','healers','archers'],winter:['armor','rush','warlocks'],ash:['archers','armor','warlocks'],
 swamp:['archers','healers','armor'],desert:['rush','archers','warlocks'],sunken:['armor','healers','armor'],crystal:['archers','rush','healers'],
};
export function frontierOrder(route:ExpeditionRouteId|undefined,wave:number):FrontierOrder|undefined{
 const slot=[4,7,9].indexOf(wave);if(slot<0)return;const f=schedule[route??'meadow']?.[slot];if(!f)return;
 return {wave,formation:f,...formation[f]};
}
/** Stable gate from currently eligible authored roads; no consumption of combat RNG. */
export function frontierGate(seed:number,wave:number,open:readonly number[]):number|undefined{
 if(!open.length)return;const key=(Math.imul(seed|0,0x45d9f3b)^Math.imul(wave,0x9e3779b9))>>>0;
 return open[key%open.length];
}

// A paid, single-use obstacle at an eligible gate, before a non-boss wave.
export const FIELD_WORK_COST=130, FIELD_WORK_COUNT=6, FIELD_WORK_SLOW=.45, FIELD_WORK_SECONDS=8;
