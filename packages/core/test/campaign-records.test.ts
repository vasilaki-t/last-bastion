import {expect,it} from 'vitest';
import {campaignRecordId,campaignCleanCount,campaignStageRecords,improveCampaignRecord,mergeCampaignRecords,readCampaignRecords,STORY_CAMPAIGN_RECORD_KEY} from '../../debug-view/src/campaignRecords';
import {exportBackup,planBackup,readBackup,applyBackup,type BackupStore} from '../../debug-view/src/profileBackup';
import type {FifthCheckpoint} from '../../debug-view/src/fifthStrike';
const p:FifthCheckpoint={version:1,hero:'archer',seed:41,stage:0,smith:false,healer:false};
it('records actual rescue and route variants, counts only unique flawless stages',()=>{
 expect(campaignRecordId(p)).toBeNull();
 const both=campaignRecordId(p,true,true)!;
 const a=improveCampaignRecord({},both,{falls:0,ms:10000})!;
 const short=campaignRecordId({...p,stage:2,smith:true,healer:true,path:'short'})!;
 const sheltered=campaignRecordId({...p,stage:2,smith:true,healer:true,path:'sheltered'})!;
 const b=improveCampaignRecord(improveCampaignRecord(a,short,{falls:0,ms:20000})!,sheltered,{falls:0,ms:30000})!;
 expect(campaignCleanCount(b,'archer',0,3)).toBe(2);
 expect(campaignStageRecords(b,'archer',2).map(r=>r.variant)).toEqual(['short','sheltered']);
 expect(improveCampaignRecord(b,short,{falls:1,ms:1000})).toBeNull();
 expect(readCampaignRecords(JSON.stringify({version:1,scores:{...b,'archer:0:short':{falls:0,ms:1},'fake:3:same':{falls:0,ms:1}}}))).toEqual(b);
});
it('merges independent campaign records without replacing the story checkpoint or repeating rewards',()=>{
 const key='archer:3:same',local={[key]:{falls:1,ms:3000}},remote={[key]:{falls:0,ms:35000}};
 expect(mergeCampaignRecords(local,remote)).toEqual(remote);
 const mem=():BackupStore=>{const data=new Map<string,string>();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v);},removeItem:k=>{data.delete(k);}};};
 const a=mem(),b=mem();
 a.setItem(STORY_CAMPAIGN_RECORD_KEY,JSON.stringify({version:1,scores:remote}));
 b.setItem(STORY_CAMPAIGN_RECORD_KEY,JSON.stringify({version:1,scores:local}));
 const backup=readBackup(JSON.stringify(exportBackup(a,1).backup))!;
 expect(applyBackup(b,planBackup(b,backup))).toBe('ok');
 expect(readCampaignRecords(b.getItem(STORY_CAMPAIGN_RECORD_KEY))).toEqual(remote);
 expect(planBackup(b,backup).changes).toEqual([]);
});
