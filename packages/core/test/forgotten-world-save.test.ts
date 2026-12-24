import {expect,it} from 'vitest';
import {newForgottenLands,flStep,flMove,flInteract,flPath,FL_OBJECTS,flSpendSoul,readForgottenLands,serializeForgottenLands,FL_HOME,type FlState} from '../src/forgottenLands';
import {flContractBoard,flAcceptContract} from '../src/forgottenLandsContracts';
import {flMigrateGreenSave,flReadGreenWorldSave,flRestoreGreenState,flSerializeGreenWorldSave,flCanLeaveGreen,flGreenRouteStatus,FL_WORLD_HERO_KEYS} from '../src/forgottenWorldSave';
it('splits actual current Green game into one hero and one region without losing any field',()=>{
 const s=newForgottenLands();
 flMove(s,{x:s.hero.x+1,y:s.hero.y});flStep(s);
 const before=serializeForgottenLands(s),world=flMigrateGreenSave(before)!;
 expect(world.activeRegion).toBe('green');expect(world.hero.xp).toBe(s.xp);expect(world.regions.green.hero).toEqual(s.hero);
 expect(world.regions.green.contracts).toEqual(s.contracts);
 expect(world.regions.green.landmarks).toEqual(s.landmarks);
 expect(world.regions.green.fort).toEqual(s.fort);
 for(const key of FL_WORLD_HERO_KEYS)expect(world.regions.green).not.toHaveProperty(key);
 expect(flRestoreGreenState(world)).toEqual(s);
 expect(flReadGreenWorldSave(JSON.stringify(world))).toEqual(world);
 expect(serializeForgottenLands(s)).toBe(before);
});
it('older v1 migrations use the canonical reader, preserve paid upgrades and all region progress',()=>{
 const s=newForgottenLands();s.souls=10;
 expect(flSpendSoul(s,'moveSpeed')).toBe(true);expect(flSpendSoul(s,'armor')).toBe(true);
 const legacy=JSON.parse(serializeForgottenLands(s));
 for(const k of ['rewardAttribution','contracts','landmarks','watchQuest','dodgeCd','patrolRaids'])delete legacy[k];
 const raw=JSON.stringify(legacy),expected=readForgottenLands(raw)!;
 expect(flRestoreGreenState(flMigrateGreenSave(raw)!)).toEqual(expected);
 expect(flRestoreGreenState(flMigrateGreenSave(raw)!)?.stats.moveSpeed).toBe(1);
 expect(flReadGreenWorldSave(flSerializeGreenWorldSave(s))).not.toBeNull();
});
it('rejects fake, duplicated or unsupported region progress; locked region cannot activate',()=>{
 const s=newForgottenLands(),encoded=flSerializeGreenWorldSave(s)!;
 expect(flReadGreenWorldSave(encoded)).not.toBeNull();expect(flMigrateGreenSave(null)).toBeNull();expect(flMigrateGreenSave('{}')).toBeNull();
 const parse=()=>JSON.parse(encoded);
 let broken=parse();broken.hero.gold=-1;expect(flReadGreenWorldSave(JSON.stringify(broken))).toBeNull();
 broken=parse();broken.regions.green.gold=99999;expect(flReadGreenWorldSave(JSON.stringify(broken))).toBeNull();
 broken=parse();broken.activeRegion='deadforest';expect(flReadGreenWorldSave(JSON.stringify(broken))).toBeNull();
 broken=parse();broken.regions.deadforest={};expect(flReadGreenWorldSave(JSON.stringify(broken))).toBeNull();
 broken=parse();broken.hero.slots[1]='staff';expect(flReadGreenWorldSave(JSON.stringify(broken))).toBeNull();
 expect(flGreenRouteStatus(s,'deadforest')).toBe('unfinished');
 expect(flCanLeaveGreen(s)).toBe('unfinished');
 const eligibility={...s,completed:true,quest:6,defense:3,kills:{...s.kills,king:1}} as FlState;
 expect(flCanLeaveGreen(eligibility)).toBe('ready');expect(flGreenRouteStatus(eligibility,'deadforest')).toBe('ready');
 expect(flCanLeaveGreen({...eligibility,raidActive:true})).toBe('raid');
 expect(flCanLeaveGreen({...eligibility,hero:{x:FL_HOME.x+2,y:FL_HOME.y}})).toBe('bastion');
});

it('preserves liberated Eastwood coordinate, claimed chest, codex and active catalog contract in region snapshot',()=>{
 // Completed-story fixture follows the real final turn-in; all new annex actions are real.
 const s=newForgottenLands();s.quest=5;s.defense=3;s.kills.king=1;s.unlockedSlots=2;s.hero={x:21,y:18};
 expect(flInteract(s,'elder')).toBe(true);expect(s.completed).toBe(true);
 const contract=flContractBoard(s,s.contracts)[0];expect(flAcceptContract(s,s.contracts,contract.id)).toBe(true);
 const cache=FL_OBJECTS.find(o=>o.id==='eastCache')!;
 for(const p of flPath(s,s.hero,cache.p,1))expect(flMove(s,p)).toBe(true);
 expect(flInteract(s,'eastCache')).toBe(true);expect(s.hero.x).toBeGreaterThan(47);
 const v2=flReadGreenWorldSave(flSerializeGreenWorldSave(s))!;
 expect(v2.regions.green.contracts.active?.id).toBe(contract.id);
 expect(v2.regions.green.claimed).toContain('eastCache');expect(v2.regions.green.landmarks).toEqual(s.landmarks);
 expect(v2.regions.green.mobs.filter(m=>m.id.startsWith('east'))).toHaveLength(4);
 const restored=flRestoreGreenState(v2)!;
 expect(restored).toEqual(s);expect(flInteract(restored,'eastCache')).toBe(false);
 expect(flCanLeaveGreen(restored)).toBe('bastion');expect(flGreenRouteStatus(restored,'deadforest')).toBe('bastion');
});
