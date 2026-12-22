import {expect,it} from 'vitest';
import {TACTIC_PUZZLES,TACTIC_KEY,readTactics,emptyTactics,playTactic,awardTactic,mergeTactics,tacticEnemy,tacticStart} from '../../debug-view/src/tacticPuzzles';
import {DUEL_ACTIONS,friendlyAllowed,resolveFriendly} from '../../debug-view/src/friendlyDuel';
import {exportBackup,readBackup,planBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
import type {ArenaAction} from '../../debug-view/src/arena';
const solutions:Record<string,ArenaAction[]>={'step-away':['retreat'],'break-guard':['skill'],interrupt:['skill'],recover:['guard'],'two-turn':['guard','skill'],dragon:['skill','quick'],root:['skill'],heal:['skill'],drain:['skill'],'long-shot':['skill'],spacing:['heavy','retreat']};
it('all 11 puzzles have a genuine solution and a genuine failed legal attempt, with actual duel engine outcomes',()=>{
 expect(new Set(TACTIC_PUZZLES.map(x=>x.id)).size).toBe(11);
 for(const d of TACTIC_PUZZLES){
  const solution=solutions[d.id],initial=tacticStart(d);let state=initial;
  for(const [i,a] of solution.entries()){
    const e=tacticEnemy(d,state,i)!;
    expect(friendlyAllowed(state,0,a)).toBe(true);expect(friendlyAllowed(state,1,e)).toBe(true);state=resolveFriendly(state,[a,e]);
  }
  expect(playTactic(d,solution)?.solved,d.id).toBe(true);expect(playTactic(d,solution)?.states.at(-1)).toEqual(state);
  const candidates:ArenaAction[][]=DUEL_ACTIONS.flatMap(a=>d.script.length===1?[[a]]:DUEL_ACTIONS.map(b=>[a,b]));
  expect(candidates.some(m=>{const r=playTactic(d,m);return r?.ended&&!r.solved;}),d.id).toBe(true);
 }
});
it('marks only completed correct attempts, no duplicate award, no state mutation and malformed moves rejected',()=>{
 let p=emptyTactics();for(const d of TACTIC_PUZZLES){
  expect(awardTactic(p,d,[])).toBe(p);const next=awardTactic(p,d,solutions[d.id]);
  expect(next).not.toBe(p);expect(awardTactic(next,d,solutions[d.id])).toBe(next);expect(playTactic(d,[...solutions[d.id],'guard'])).toBeUndefined();p=next;
 }
 expect(Object.keys(p.solved)).toHaveLength(11);
 expect(readTactics(JSON.stringify(p))).toEqual(p);
 expect(readTactics('{"version":1,"solved":{"step-away":false}}')).toBeNull();
 expect(readTactics('{"version":1,"solved":[]}')).toBeNull();
});
it('backup merges solved marks without overwriting other device progress or granting ranked currencies',()=>{
 class Mem implements BackupStore{m=new Map<string,string>();getItem(k:string){return this.m.get(k)??null;}setItem(k:string,v:string){this.m.set(k,v);}removeItem(k:string){this.m.delete(k);}}
 const a=awardTactic(emptyTactics(),TACTIC_PUZZLES[0],solutions[TACTIC_PUZZLES[0].id]),b=awardTactic(emptyTactics(),TACTIC_PUZZLES[1],solutions[TACTIC_PUZZLES[1].id]);
 const src=new Mem(),dst=new Mem();src.setItem(TACTIC_KEY,JSON.stringify(a));dst.setItem(TACTIC_KEY,JSON.stringify(b));
 const backup=readBackup(JSON.stringify(exportBackup(src,1).backup))!;
 expect(Object.keys(backup.sections)).toEqual([TACTIC_KEY]);const plan=planBackup(dst,backup);
 expect(applyBackup(dst,plan)).toBe('ok');expect(readTactics(dst.getItem(TACTIC_KEY))).toEqual(mergeTactics(b,a));
 expect(planBackup(dst,backup).changes).toEqual([]);expect(dst.m.size).toBe(1);
});
