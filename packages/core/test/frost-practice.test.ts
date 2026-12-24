import {recordTrialWin,parseAdventureLedger,FL_ADVENTURE_LEDGER_KEY} from '../src/forgottenAdventureLedger';
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createFrostPractice,frostPracticeAvailable,FROST_PRACTICE_LIMIT,type FrostPracticeAction} from '../src/forgottenFrostPractice';
import {flCreateFrostMountains,type FlFrostHero,type FlFrostMountainsCombatSnapshot} from '../src/forgottenFrostMountainsCombat';
const raw=readFileSync(new URL('fixtures/frost-practice-natural.json',import.meta.url),'utf8');
const fixtures=JSON.parse(raw) as {hero:FlFrostHero;local:FlFrostMountainsCombatSnapshot}[];
const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
describe('Frost practice (natural completed-region fixtures)',()=>{
 it('rejects unfinished, forged, incomplete hero and active raid',()=>{
  const f=fixtures[0];expect(frostPracticeAvailable(flCreateFrostMountains())).toBe(false);
  const forged=structuredClone(f.local);forged.kills.frostDragon=0;expect(frostPracticeAvailable(forged)).toBe(false);
  const raid=structuredClone(f.local);raid.raidActive=true;expect(frostPracticeAvailable(raid)).toBe(false);
  expect(createFrostPractice(f.local,{...f.hero,unlockedSlots:3})).toBeNull();
 });
 for(const f of fixtures){
  it('runs actual boss combat on '+f.hero.unlockedSlots+' earned weapons, independent of original world',()=>{
   const original=JSON.stringify(f);let raw='{"v":1,"stealth":{"west":56}}',writes=0,calls=0;const originalRaw=raw,store={getItem:(k:string)=>k===FL_ADVENTURE_LEDGER_KEY?raw:null,setItem:(k:string,v:string)=>{expect(k).toBe(FL_ADVENTURE_LEDGER_KEY);raw=v;writes++;}},win=()=>{calls++;recordTrialWin(store,'frost-dragon',true);};const run=createFrostPractice(f.local,f.hero,win)!;
   let s=run.snapshot();expect(s.status).toBe('playing');expect(s.bossHp).toBe(2400);
   const copy=run.snapshot();copy.hero.x=99;copy.slots.length=0;expect(run.snapshot()).toEqual(s);
   for(let i=0;i<5;i++)s=run.step();expect(JSON.stringify(f)).toBe(original);
   while(s.status==='playing')s=run.step();
   expect(s.status).toBe('lost');expect(s.tick).toBeLessThan(FROST_PRACTICE_LIMIT);expect(s.bossHp).toBeGreaterThan(0);
   expect(run.step({kind:'potion'})).toEqual(s);expect(JSON.stringify(f)).toBe(original);
   expect(raw).toBe(originalRaw);expect(calls).toBe(0);const replay=createFrostPractice(f.local,f.hero,win)!;s=replay.snapshot();let actions=0,warnings=0;
   while(s.status==='playing'){
    let action:FrostPracticeAction|undefined;
    const opts=[{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}].map(d=>({...d,p:{x:s.hero.x+d.dx,y:s.hero.y+d.dy},p2:{x:s.hero.x+d.dx*2,y:s.hero.y+d.dy*2}})).filter(d=>s.walkable.some(p=>dist(p,d.p)===0));
    const unsafe=(p:{x:number;y:number})=>s.pending?.cells.some(q=>dist(p,q)===0);
    if(s.pending&&unsafe(s.hero)){
     warnings++;const d=opts.filter(o=>!unsafe(o.p)).sort((a,b)=>dist(a.p,s.boss)-dist(b.p,s.boss))[0];
     if(d&&s.moveReady)action={kind:'move',dx:d.dx,dy:d.dy};
     else if(!s.dodgeCd){const d2=opts.find(o=>s.walkable.some(p=>dist(p,o.p2)===0)&&!unsafe(o.p2));if(d2)action={kind:'dash',dx:d2.dx,dy:d2.dy};}
    }else if(s.hp<s.maxHp*.5&&s.pots)action={kind:'potion'};
    else if(s.moveReady&&dist(s.hero,s.boss)>1){const d=opts.filter(o=>!unsafe(o.p)).sort((a,b)=>dist(a.p,s.boss)-dist(b.p,s.boss))[0];if(d&&dist(d.p,s.boss)<dist(s.hero,s.boss))action={kind:'move',dx:d.dx,dy:d.dy};}
    if(action)actions++;
    s=replay.step(action);expect(s.walkable.some(p=>dist(p,s.hero)===0)||s.status==='lost').toBe(true);
   }
   expect(s.status).toBe('won');expect(actions).toBeGreaterThan(0);expect(warnings).toBeGreaterThan(0);
   expect(s.hp).toBeGreaterThan(0);expect(replay.step()).toEqual(s);expect(calls).toBe(1);expect(writes).toBe(1);expect(JSON.parse(raw)).toEqual({v:3,stealth:{west:56},caravan:{},trials:{'frost-dragon':true}});expect(parseAdventureLedger(raw).ok).toBe(true);expect(JSON.stringify(f)).toBe(original);
  });
 }
});
