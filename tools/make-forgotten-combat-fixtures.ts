// QA-only isolated combat snapshots. No user saves are read or modified.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {newForgottenLands,serializeForgottenLands,readForgottenLands} from '../packages/core/src/forgottenLands';
const out=process.argv[2];if(!out)throw Error('Usage: node --import tsx tools/make-forgotten-combat-fixtures.ts <QA directory>');mkdirSync(out,{recursive:true});
for(const id of ['king','hidden','wolf0']){
 const s=newForgottenLands();for(const m of s.mobs)if(m.id!==id)m.hp=0;
 if(id==='wolf0'){s.owned.push('staff');s.slots[0]='staff';s.hero={x:17,y:15};s.mobs.find(m=>m.id===id)!.p={x:21,y:15};}
 else{s.quest=4;s.claimed.push('secretGate');s.hero=id==='king'?{x:44,y:29}:{x:12,y:31};s.weaponCd[0]=5;}
 const raw=serializeForgottenLands(s);if(!readForgottenLands(raw))throw Error(id);writeFileSync(join(out,id+'-fixture.json'),raw);
}
