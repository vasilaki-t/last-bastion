import {Game} from '@lb/core';
import {track,persist,store,clearSave} from '../../debug-view/src/save';
import {writeFileSync} from 'node:fs';
for(const [hero,chapter] of [['warrior',1],['warrior',2],['mage',5]] as const){
 const meta={seed:1541,difficulty:'normal' as const,waves:50,endless:false,adaptive:false,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true,hero,chapter};
 const g=new Game(meta.seed,hero,undefined,meta);g.gold=1e7;
 // Controlled test fixture, not earned campaign progression.
 const m={...meta,carry:g.carryOut()};const restore=new Game(meta.seed,hero,undefined,m);track(restore,m);persist(true);
 writeFileSync('research/'+hero+'-ch'+chapter+'.json',store().getItem('lb_run_v1')!);clearSave();
}
