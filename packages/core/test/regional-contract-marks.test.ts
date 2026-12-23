import {expect,it} from 'vitest';
import {evaluateContract,contractSeals} from '../src';
import {emptyExpedition,awardContract,heroBuild,parseExpedition,mergeExpedition,regionalContractCount,regionalContractTotal,regionalContractEligible} from '../../debug-view/src/expeditionProfile';
const facts={cleared:10,won:true,lost:false,deaths:0,camps:1,bastionHealth:1};
const w=(tier:1|2|3|4)=>evaluateContract('warden',tier,facts);
it('new map marks are independent per hero and route, monotonic, no duplicate global seals or XP',()=>{
 let p=emptyExpedition();let a=awardContract(p,'warrior',w(4),'meadow');expect(a.gain).toBe(4);expect(a.regionalGain).toBe(4);p=a.profile;
 const b=awardContract(p,'warrior',w(2),'winter');expect(b.gain).toBe(0);expect(b.regionalGain).toBe(2);p=b.profile;
 const h=heroBuild(p,'warrior');expect(contractSeals(h.medals!)).toBe(4);expect(h.xp).toBe(0);expect(h.bonus).toEqual({str:0,agi:0,int:0});
 expect(h.regionalMedals).toEqual({meadow:{warden:4},winter:{warden:2}});
 expect(regionalContractCount(h)).toBe(2);expect(regionalContractCount(h,'winter')).toBe(1);
 expect(awardContract(p,'warrior',w(1),'winter').profile).toBe(p);expect(awardContract(p,'warrior',w(4),'meadow').profile).toBe(p);
 expect(awardContract(p,'warrior',evaluateContract('warden',4,{...facts,won:false}),'ash').profile).toBe(p);
 expect(heroBuild(p,'mage').regionalMedals).toBeUndefined();
 expect(parseExpedition(JSON.stringify(p))).toEqual(p);
});
it('champion is global-unlocked but region-specific; campus-free map never offers impossible camp goals',()=>{
 let p=emptyExpedition();for(const id of ['warden','undying','scout'] as const)p=awardContract(p,'warrior',evaluateContract(id,1,facts)).profile;
 p=awardContract(p,'warrior',evaluateContract('champion',2,facts),'winter').profile;
 expect(heroBuild(parseExpedition(JSON.stringify(p))!,'warrior').regionalMedals).toEqual({winter:{champion:2}});
 expect(regionalContractEligible('sunken','scout')).toBe(false);expect(regionalContractEligible('sunken','champion')).toBe(false);
 expect(regionalContractEligible('sunken','warden')).toBe(true);expect(regionalContractTotal()).toBe(74);expect(regionalContractTotal('sunken')).toBe(8);
 expect(awardContract(p,'warrior',evaluateContract('scout',1,facts),'sunken').regionalGain).toBe(0);
});
it('merges only best legal regional rank, rejects unknown or supra-global ranks, leaves old profiles intact',()=>{
 const a=awardContract(emptyExpedition(),'warrior',w(1),'meadow').profile;
 const b=awardContract(awardContract(emptyExpedition(),'warrior',w(3),'meadow').profile,'warrior',w(2),'ash').profile;
 const merged=mergeExpedition(a,b);expect(heroBuild(merged,'warrior').regionalMedals).toEqual({meadow:{warden:3},ash:{warden:2}});
 expect(mergeExpedition(merged,merged)).toEqual(merged);
 const forged={...merged,heroes:{warrior:{...heroBuild(merged,'warrior'),regionalMedals:{meadow:{warden:4,raid:1},unknown:{warden:3},sunken:{scout:1}}}}};
 expect(heroBuild(parseExpedition(JSON.stringify(forged))!,'warrior').regionalMedals).toBeUndefined();
 const old=awardContract(emptyExpedition(),'warrior',w(4)).profile;expect(parseExpedition(JSON.stringify(old))).toEqual(old);expect(heroBuild(old,'warrior').regionalMedals).toBeUndefined();
});
