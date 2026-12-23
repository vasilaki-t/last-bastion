import type {SkillKey} from './game';
export type FeatMetric='intercepts'|'skillKills'|'directKills'|'summonKills'|'sustain'|'shield'|'wallHeal';
export type HeroFeatFacts=Record<FeatMetric,number>&{casts:Record<SkillKey,number>;openingHits:number;openingBosses:number};
export function emptyFeatFacts():HeroFeatFacts{return {intercepts:0,skillKills:0,directKills:0,summonKills:0,sustain:0,shield:0,wallHeal:0,casts:{Q:0,W:0,E:0,R:0},openingHits:0,openingBosses:0};}
export type HeroSignature={skill:SkillKey;metric:FeatMetric;required:number};
export const HERO_SIGNATURES:Record<string,HeroSignature>={
 warrior:{skill:'Q',metric:'intercepts',required:100},archer:{skill:'Q',metric:'intercepts',required:115},
 mage:{skill:'Q',metric:'skillKills',required:135},assassin:{skill:'Q',metric:'directKills',required:110},
 paladin:{skill:'R',metric:'wallHeal',required:700},necromancer:{skill:'Q',metric:'summonKills',required:75},
 berserk:{skill:'W',metric:'sustain',required:30000},shaman:{skill:'W',metric:'sustain',required:4500},
 engineer:{skill:'E',metric:'wallHeal',required:400},druid:{skill:'R',metric:'summonKills',required:23},
 huntress:{skill:'Q',metric:'summonKills',required:65},chronist:{skill:'W',metric:'sustain',required:20000},
 lancer:{skill:'Q',metric:'intercepts',required:100},frostwitch:{skill:'Q',metric:'skillKills',required:135},
 stoneguard:{skill:'E',metric:'summonKills',required:5},roma:{skill:'Q',metric:'intercepts',required:110},
 lera:{skill:'W',metric:'summonKills',required:28},ravna:{skill:'W',metric:'shield',required:10000},
 mirra:{skill:'Q',metric:'skillKills',required:125},vera:{skill:'W',metric:'sustain',required:30000},
 sokol:{skill:'Q',metric:'intercepts',required:120},niva:{skill:'W',metric:'sustain',required:25000},alchemist:{skill:'W',metric:'skillKills',required:100},saira:{skill:'W',metric:'shield',required:11000},
};
export function evaluateHeroFeats(hero:string,f:HeroFeatFacts,won:boolean){
 const def=HERO_SIGNATURES[hero];
 return {signature:!!def&&won&&f.casts[def.skill]>=(def.skill==='R'?1:3)&&f[def.metric]>=def.required,counter:won&&f.openingBosses>=2};
}
