import {expect,it} from 'vitest';
import {CURSED_MARSH_MAP} from '../src/forgottenCursedMarshMap';
import {marshGoalLabel,marshHudModel} from '../../debug-view/src/forgottenMarshHud';
const en=(_r:string,e:string)=>e,ru=(r:string,_e:string)=>r;
it('describes each actual map object, landmark and spawn in both languages without inventing coordinates',()=>{
 const before=JSON.stringify(CURSED_MARSH_MAP);
 for(const o of CURSED_MARSH_MAP.objects)for(const f of [en,ru])expect(marshGoalLabel({kind:'object',id:o.id},f)).toContain(f(o.name,o.en));
 for(const o of CURSED_MARSH_MAP.sites)for(const f of [en,ru])expect(marshGoalLabel({kind:'site',id:o.id},f)).toContain(f(o.name,o.en));
 for(const m of CURSED_MARSH_MAP.spawns)for(const f of [en,ru])expect(marshGoalLabel({kind:'mob',id:m.id},f)).toMatch(/^(Defeat: |Победи: ).+/);
 expect(JSON.stringify(CURSED_MARSH_MAP)).toBe(before);
});
it('only explicit validated active progress yields a guide; no fake claim or unlock',()=>{
 const goal={kind:'object' as const,id:'marsh:lostScout' as const};
 expect(marshHudModel(goal,{active:false,completed:false},en).enabled).toBe(false);
 expect(marshHudModel(goal,{active:true,completed:false},en)).toMatchObject({detail:'Rescue: Stranded scout',enabled:true});
 expect(marshHudModel({kind:'mob',id:'marsh:necromancer'},{active:true,completed:false,done:1,need:2},en)).toMatchObject({detail:'Defeat: Necromancer · 1/2',enabled:true});
 expect(marshHudModel(goal,{active:true,completed:false,done:8,need:2},ru).detail).toBe('Спаси: Заблудившийся разведчик');
 expect(marshHudModel({kind:'site',id:'marsh:lostScout'},{active:true,completed:false},en).enabled).toBe(false);
 expect(marshHudModel({kind:'mob',id:'marsh:missing'},{active:true,completed:true},en).enabled).toBe(false);
 expect(marshHudModel(null,{active:true,completed:true},en)).toMatchObject({guide:'Map',enabled:true});
 expect(marshHudModel(null,{active:true,completed:false},en).enabled).toBe(false);
});
