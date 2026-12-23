import type {ChallengeRecord,ChallengeScore} from './friendChallenge';
/** Permanent v2 challenges. Each fixture reached its listed gold threshold in an actual v21 engine simulation. */
export const HERO_LEAGUE_TRIALS=[
 {code:'v2.stoneguard.easy.winter.927031',tier:'easy',gold:85},
 {code:'v2.ravna.easy.meadow.927031',tier:'easy',gold:80},
 {code:'v2.niva.easy.sunken.927031',tier:'easy',gold:85},
 {code:'v2.berserk.easy.meadow.927031',tier:'easy',gold:80},
 {code:'v2.warrior.easy.swamp.927031',tier:'easy',gold:85},
 {code:'v2.assassin.easy.winter.927431',tier:'easy',gold:85},
 {code:'v2.archer.normal.meadow.925333',tier:'normal',gold:85},
 {code:'v2.mirra.normal.desert.927431',tier:'normal',gold:80},
 {code:'v2.huntress.normal.ash.926001',tier:'normal',gold:95},
 {code:'v2.lera.normal.swamp.925333',tier:'normal',gold:85},
 {code:'v2.necromancer.normal.sunken.927031',tier:'normal',gold:85},
 {code:'v2.vera.normal.desert.927031',tier:'normal',gold:85},
 {code:'v2.roma.hard.ash.927031',tier:'hard',gold:85},
 {code:'v2.engineer.hard.desert.927031',tier:'hard',gold:95},
 {code:'v2.paladin.hard.sunken.927431',tier:'hard',gold:95},
 {code:'v2.mage.hard.winter.927031',tier:'hard',gold:85},
 {code:'v2.sokol.hard.swamp.927031',tier:'hard',gold:85},
 {code:'v2.frostwitch.hard.ash.927431',tier:'hard',gold:85},
 {code:'v2.shaman.hell.sunken.927431',tier:'hell',gold:85},
 {code:'v2.lancer.hell.swamp.927031',tier:'hell',gold:75},
 {code:'v2.chronist.hell.meadow.927031',tier:'hell',gold:85},
 {code:'v2.druid.hell.winter.927431',tier:'hell',gold:75},
 {code:'v2.alchemist.easy.desert.927610',tier:'easy',gold:85},
 {code:'v2.saira.easy.ash.927710',tier:'easy',gold:80},
 ] as const;
export function heroLeagueTrial(code:string){return HERO_LEAGUE_TRIALS.find(t=>t.code===code);}
export function heroLeagueMedal(code:string,score:ChallengeScore|undefined){
 const trial=heroLeagueTrial(code);if(!trial||!score)return 0;return score.won?(score.wall>=trial.gold?3:2):score.wave>=7?1:0;
}
export function heroLeagueProgress(rows:ChallengeRecord[]){return HERO_LEAGUE_TRIALS.map(t=>heroLeagueMedal(t.code,rows.find(r=>r.code===t.code)?.score));}
