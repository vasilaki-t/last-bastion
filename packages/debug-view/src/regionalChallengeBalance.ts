// Fixed, reproducible per-hero challenge scaling. Practice and all other modes are unchanged.
export const REGIONAL_TIERS=['practice','easy','normal','hard','hell'] as const;
export type RegionalTier=typeof REGIONAL_TIERS[number];
export function regionalTier(v:unknown):RegionalTier|undefined{return REGIONAL_TIERS.find(t=>t===v);}
// Calibrated from fixed-input full tactical bot fights across all eight actual boss archetypes.
const factors:Record<string,readonly [number,number,number,number]>={
 warrior: [2.2,2.3,2.5,2.7],
 archer: [1.9,2.1,2.3,2.5],
 mage: [2.4,2.6,2.9,3.0],
 assassin: [2.1,2.4,2.7,2.8],
 paladin: [3.2,3.5,4.0,4.5],
 necromancer: [2.3,2.5,2.7,3.0],
 berserk: [2.7,3.2,3.3,3.4],
 shaman: [3.2,3.7,4.4,5.1],
 engineer: [2.3,2.5,2.7,2.8],
 druid: [3.6,3.9,4.2,4.3],
 huntress: [4.4,4.8,5.0,5.1],
 chronist: [4.4,4.7,5.0,5.3],
 lancer: [2.4,2.6,2.8,2.9],
 frostwitch: [2.1,2.4,2.6,2.8],
 stoneguard: [1.9,2.0,2.3,2.7],
 roma: [2.5,2.6,2.7,2.9],
 lera: [2.3,2.6,2.9,3.0],
 ravna: [2.5,2.6,2.7,2.9],
 mirra: [2.9,3.1,3.3,3.6],
 vera: [2.1,2.3,2.4,2.6],
 sokol: [2.9,3.3,3.7,3.8],
 niva: [3.7,4.0,4.9,5.1],
 alchemist:[2.9,3.5,4.1,5.0],
 saira:[3.55,3.8,4.05,4.5],
};
export function regionalScaling(hero:string,tier:RegionalTier){const i=REGIONAL_TIERS.indexOf(tier)-1,hp=i<0?1:factors[hero]?.[i]??1;return {hp,damage:Math.round((.9*hp+.1)*100)/100};}
