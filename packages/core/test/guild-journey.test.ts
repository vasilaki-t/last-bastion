import {expect,it} from 'vitest';
import {content} from '@lb/content';
import {guildJourney} from '../../debug-view/src/guildJourney';
import {readArena} from '../../debug-view/src/arena';
import {freshProfile,awardCampaign} from '../../debug-view/src/mastery';
it('guild goals use unique real hero mastery and all three primary schools without affecting hero stats',()=>{
 let p=freshProfile();const a=readArena(null),empty=guildJourney(p,a);expect(empty.roster).toHaveLength(Object.keys(content.heroes).length);expect(empty.completed).toBe(0);
 const ids=['str','agi','int'].map(stat=>Object.keys(content.heroes).find(id=>content.heroes[id].primary===stat)!);
 for(const id of ids)p=awardCampaign(p,id,1,20).profile;
 const g=guildJourney(p,a);expect(g.active).toBe(3);expect(g.goals[0].complete).toBe(true);expect(g.goals[1].count).toBe(3);expect(g.completed).toBe(1);expect(g.total).toBe(315);
 const repeated=awardCampaign(p,ids[0],1,20).profile;expect(guildJourney(repeated,a)).toEqual(g);
 expect(g.goals[1].candidates).toHaveLength(3);expect(g.goals[1].candidates.every(c=>!ids.includes(c.id)&&c.remaining===100)).toBe(true);
});
