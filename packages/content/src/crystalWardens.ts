import type {EnemyDef} from './index';
/** New Crystal Pass fights are versioned; the ordinary and Titan hunt rosters stay unchanged. */
export const CRYSTAL_WARDEN_IDS=['prism_sentinel','mirror_weaver','glacier_lancer','amethyst_oracle'] as const;
export type CrystalWardenId=typeof CRYSTAL_WARDEN_IDS[number];
export const CRYSTAL_WARDEN_NAMES:Record<CrystalWardenId,{ru:string;en:string;color:number;hintRu:string;hintEn:string}>={
 prism_sentinel:{ru:'Призменный страж',en:'Prism Sentinel',color:0x64d6ee,hintRu:'Обходи кристальный щит и выходи из топота.',hintEn:'Flank its crystal shield and leave the stomp.'},
 mirror_weaver:{ru:'Зеркальная ткачиха',en:'Mirror Weaver',color:0xd9a4fa,hintRu:'Прерывай призыв стрелков, выходи из отмеченного круга.',hintEn:'Interrupt the crossbow summons and leave the marked circle.'},
 glacier_lancer:{ru:'Ледниковый копейщик',en:'Glacier Lancer',color:0xb7ecff,hintRu:'Береги уворот от выпада; уходи с ледяной метки.',hintEn:'Save your dodge for its lunge and leave the icy mark.'},
 amethyst_oracle:{ru:'Аметистовый оракул',en:'Amethyst Oracle',color:0x9266e8,hintRu:'Устрани лекарей и не стой в области снаряда.',hintEn:'Eliminate healers and leave the projectile area.'}
};
export const CRYSTAL_WARDEN_REPLACEMENT:Record<string,CrystalWardenId>={rift_lord:'prism_sentinel',swarm_queen:'mirror_weaver',storm_regent:'mirror_weaver',frost_titan:'glacier_lancer',void_herald:'amethyst_oracle'};
export function crystalWardenRoster(base:Record<string,EnemyDef>):Record<CrystalWardenId,EnemyDef>{
 const make=(id:CrystalWardenId,src:string,patch:Partial<EnemyDef>):EnemyDef=>({...base[src],...patch,name:CRYSTAL_WARDEN_NAMES[id].ru,fromWave:99,weight:0});
 return {
  prism_sentinel:make('prism_sentinel','rift_lord',{element:'ice',abilities:[{type:'stomp',every:11,radius:4.2,stun:.8,damageMult:.5},{type:'harden',every:13,armor:10,duration:3}]}),
  mirror_weaver:make('mirror_weaver','swarm_queen',{element:'ice',abilities:[{type:'marked_strike',every:9,range:10,radius:3.4,windup:1.65,damageMult:.65},{type:'summon',every:18,unit:'crossbow',count:2}]}),
  glacier_lancer:make('glacier_lancer','frost_titan',{element:'ice',abilities:[{type:'leap',every:10,range:8,minRange:3,damageMult:.35},{type:'marked_strike',every:12,range:9,radius:3.2,windup:1.65,damageMult:.55,slow:.28}]}),
  amethyst_oracle:make('amethyst_oracle','void_herald',{element:'ice',abilities:[{type:'summon',every:20,unit:'healer',count:2},{type:'fireball',every:10,range:11,radius:3.2,damage:65},{type:'marked_strike',every:13,range:10,radius:3.5,windup:1.6,damageMult:.5}]})
 };
}
export function crystalWardenReplacement(canonical:string,roster:Record<string,EnemyDef>){const id=CRYSTAL_WARDEN_REPLACEMENT[canonical];return id&&roster[id]?.boss?id:undefined;}
/** Fixed difficulty-specific curve for the wardens. No adjustment based on live player behavior. */
export function crystalWardenPressure(p:{enemyHp:number;enemyDmg:number},difficulty:string,wave:number,hero?:string){
 const tier=({easy:1.06,normal:.995,hard:.975,hell:.995} as Record<string,number>)[difficulty]??1;
 const kit=({alchemist:.95,frostwitch:.95,lera:.95,mage:.96,druid:.98,chronist:1.045,niva:1.085,stoneguard:1.045,roma:1.035,lancer:1.035} as Record<string,number>)[hero??'']??1;
 const easyKit=difficulty==='easy'?(hero==='alchemist'?.94:hero==='mage'?.96:1):1;
 const factor=tier*kit*easyKit;
 const k=1+(factor-1)*Math.min(1,Math.max(0,(wave-3)/7));
 return {enemyHp:p.enemyHp*k,enemyDmg:p.enemyDmg*k};
}
export function crystalWardenBossScale(difficulty:string):readonly[number,number]{
 return difficulty==='easy'?[1.15,1.10]:difficulty==='normal'?[1.115,1.08]:difficulty==='hard'?[1.14,1.08]:[1.035,1.025];
}
