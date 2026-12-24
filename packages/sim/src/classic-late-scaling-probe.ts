import {Game} from '@lb/core';
for(const difficulty of ['easy','normal','hard','hell'])for(const wave of [1,15,30,39,44,50]) {
 const rows=[];
 for(let chapter=1;chapter<=5;chapter++){
  const g=new Game(1801,'warrior',undefined,{chapter,waves:50,difficulty,campaignHeroTuning:true,campaignDifficultyRevision:true,campaignSoloV5:true,campaignSoloV6:true});g.wave=wave;
  const id=g.spawnEnemyAt('raider',0,40),hp=g.w.maxHp[id],dmg=g.w.dmg[id],wall=g.w.maxHp[g.bastionId];
  g.gold=100000;const old=g.gold;if(!g.upgradeBastion('hp',true))throw Error('actual HP upgrade failed');
  rows.push({chapter,hp,dmg,armor:g.w.armor[id],diffHP:g.diff.enemyHp,diffDmg:g.diff.enemyDmg,chapterHP:g.chapter.hpMult??1,chapterDmg:g.chapter.dmgMult??1,wallBase:wall,wallGain:g.w.maxHp[g.bastionId]-wall,wallGainPct:100*(g.w.maxHp[g.bastionId]-wall)/wall,paid:old-g.gold});
 }
 const base=rows[0];for(const r of rows)if(Math.abs(r.hp/base.hp-r.chapterHP)>1e-4||Math.abs(r.dmg/base.dmg-r.chapterDmg)>1e-4)throw Error('unexpected double scaling');console.log(JSON.stringify({difficulty,wave,rows}));
}
