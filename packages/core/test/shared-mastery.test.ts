import { describe, expect, it } from 'vitest';
import { Game, TEAM, FLAG } from '../src/index';
import { freshArena, readArena, beginDuel, combatStats } from '../../debug-view/src/arena';
import { awardCampaign, campaignXp, freshProfile, mastery, readProfile } from '../../debug-view/src/mastery';

describe('shared hero mastery',()=>{
  it('keeps genuine wave clears, distinguishes them from just starting a wave',()=>{
    const g=new Game(11,'warrior');
    g.push({t:'callWave'});
    const events=g.run(1);
    expect(g.wave).toBe(1);
    expect(g.clearedWave).toBe(0);
    expect(events.some(x=>x.t==='waveCleared')).toBe(false);
    // Strong test hero so that every spawned opponent dies deterministically once it enters the map.
    let cleared=0;
    for(let i=0;i<500&&cleared===0;i++){
      for(let j=0;j<g.w.n;j++) if(g.w.alive[j] && g.w.team[j]===TEAM.enemies && !(g.w.flags[j]&FLAG.neutral)) {
        // Only the wave enemies matter; use the public damage entry point.
        g.damage(j,1e9,g.heroId,false);
      }
      const ev=g.run(1).find(x=>x.t==='waveCleared');
      if(ev?.t==='waveCleared')cleared=ev.wave;
    }
    expect(cleared).toBe(1);
    expect(g.clearedWave).toBe(1);
  });
  it('rewards milestones and chapter wins once, independent per hero and chapter',()=>{
    const a=awardCampaign(freshProfile(),'lera',1,5);
    const b=awardCampaign(a.profile,'lera',1,20);
    const c=awardCampaign(b.profile,'lera',1,20,true);
    expect([a.earned,b.earned,c.earned]).toEqual([30,75,90]);
    const saved=readProfile(JSON.stringify(c.profile));
    expect(awardCampaign(saved,'lera',1,20,true).earned).toBe(0);
    expect(awardCampaign(saved,'lera',1,10).earned).toBe(0);
    expect(awardCampaign(saved,'lera',2,5).earned).toBe(30);
    expect(campaignXp(saved,'mage')).toBe(0);
    expect(campaignXp(saved,'lera')).toBe(195);
  });
  it('combines both sources, retaining the style in a resumed Arena duel without modifying stats',()=>{
    const old=freshArena();
    old.heroes.lera.wins=2;
    old.heroes.lera.xp=90;
    old.heroes.lera.alt=true;
    old.heroes.lera=beginDuel('lera',old.heroes.lera);
    const {profile}=awardCampaign(freshProfile(),'lera',1,5);
    const fresh=readArena(JSON.stringify(old),id=>campaignXp(profile,id));
    expect(readArena(JSON.stringify(old)).heroes.lera.alt).toBe(false);
    expect(fresh.heroes.lera.alt).toBe(true);
    expect(fresh.heroes.lera.fight).toEqual(old.heroes.lera.fight);
    expect(combatStats('lera',fresh.heroes.lera)).toEqual(combatStats('lera',old.heroes.lera));
    expect(mastery(profile,fresh,'lera')).toMatchObject({xp:120,level:2,campaign:30,duel:90});
    expect(fresh.heroes.lera.xp).toBe(90);
  });
  it('keeps old Arena XP, rejects malformed profile data and allows campaign-only heroes',()=>{
    const old=freshArena();old.heroes.warrior.wins=4;old.heroes.warrior.alt=true;
    expect(mastery(freshProfile(),readArena(JSON.stringify(old)),'warrior').xp).toBe(255);
    expect(readProfile('{broken')).toEqual(freshProfile());
    const a=awardCampaign(freshProfile(),'mage',1,20,true);
    expect(mastery(a.profile,old,'mage')).toMatchObject({xp:195,duel:0});
    expect(awardCampaign(a.profile,'__proto__',1,100,true).earned).toBe(0);
  });
});
