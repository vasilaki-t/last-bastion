import { content } from '@lb/content';
import { Game, type Carry } from '@lb/core';

export const FIFTH_KEY='lb_fifth_strike_v1';
export type Rescue='smith'|'healer';
type Point={x:number;y:number};
export const stages=[
  {ru:'Колокол в лесу',en:'Bell in the Forest'},
  {ru:'Ночь у ворот',en:'Night at the Gates'},
  {ru:'Караван на перевале',en:'Caravan at the Pass'},
  {ru:'Хранитель перевала',en:'Keeper of the Pass'},
] as const;
export type FifthCheckpoint={
  version:1; hero:string; seed:number; stage:number; smith:boolean; healer:boolean; path?:'short'|'sheltered'; carry?:Carry[];
};
export function readFifth(raw:string|null):FifthCheckpoint|null {
  try{
    const p=JSON.parse(raw??'null') as FifthCheckpoint|null;
    if(!p||p.version!==1||!Object.hasOwn(content.heroes,p.hero)||!Number.isInteger(p.seed)||
      !Number.isInteger(p.stage)||p.stage<0||p.stage>stages.length||typeof p.smith!=='boolean'||typeof p.healer!=='boolean'||(p.path!==undefined&&p.path!=='short'&&p.path!=='sheltered'))return null;
    if(p.stage>0&&(!p.carry?.[0]||p.carry[0].heroClass!==p.hero||!Array.isArray(p.carry[0].hero?.items)||
      !Array.isArray(p.carry[0].hero?.backpack)))return null;
    return p;
  }catch{return null;}
}
type EnemyRef={id:number;gen:number};
type RescueSpot=Point&{key:Rescue;guards:EnemyRef[];rescued:boolean};
const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const xy=(p:readonly number[]):Point=>({x:p[0],y:p[1]});
const safeDefense=[{x:-16,y:0},{x:0,y:16},{x:17,y:0}];
export type Marker=Point&{label:'smith'|'healer'|'wagon'|'boss';color:string};
export class FifthBattle {
  readonly g:Game;
  readonly chapter:number;
  readonly spots:RescueSpot[]=[];
  readonly route:Point[]=[];
  readonly wagon:Point={x:0,y:0};
  readonly routeName:'short'|'sheltered'|'ridge';
  smith:boolean; healer:boolean; result:'won'|'lost'|null=null;
  wave=0; wait=0; clock=125; wagonLeg=0; waveGuards:EnemyRef[]=[];
  boss:EnemyRef|null=null;
  private startedEscort=false;
  constructor(readonly checkpoint:FifthCheckpoint){
    const {stage,hero,seed,carry}=checkpoint;
    this.smith=checkpoint.smith;this.healer=checkpoint.healer;
    this.chapter=stage<2?1:2;
    this.routeName=this.smith&&this.healer&&checkpoint.path?checkpoint.path:this.smith?'short':this.healer?'sheltered':'ridge';
    this.g=new Game(seed+stage*104729,hero,undefined,{chapter:this.chapter,carry,endless:false,adaptive:false,waves:5,difficulty:'easy'});
    const g=this.g;
    g.nextWaveIn=3600; // handcrafted encounters only, independent of the campaign wave schedule.
    if (stage===0) {
      this.spots.push({key:'smith',...xy(g.c.map.gates[1].road[3]),guards:[],rescued:false},
        {key:'healer',...xy(g.c.map.gates[3].road[3]),guards:[],rescued:false});
      for(const spot of this.spots) spot.guards=this.encounter(spot,['raider',spot.key==='smith'?'crossbow':'hound'],0.76);
    } else if(stage===1){
      this.wait=7;
      if(this.smith)g.gold+=350;
    } else if(stage===2){
      const points=g.c.map.gates[this.routeName==='short'?1:this.routeName==='sheltered'?0:2].road;
      const first=this.routeName==='short'?3:2;
      this.route.push(...points.slice(first,-1).map(xy));
      Object.assign(this.wagon,this.route[0]);
      const h=g.heroId;
      g.w.x[h]=this.wagon.x>0?this.wagon.x-3:this.wagon.x+3;g.w.y[h]=this.wagon.y;
      if(this.smith)g.gold+=250;
    } else this.wait=7;
  }
  private spawn(type:string,x:number,y:number,scale:number):EnemyRef {
    const g=this.g,id=g.spawnEnemyAt(type,x,y),w=g.w;
    w.hp[id]=w.maxHp[id]=Math.max(10,Math.round(w.maxHp[id]*scale));
    w.dmg[id]*=Math.min(1,scale+0.12);
    return {id,gen:w.gen[id]};
  }
  private encounter(p:Point,types:string[],scale:number){
    return types.map((type,i)=>this.spawn(type,p.x+((i&1)?1:-1)*(2+i),p.y+(i%3)-1,scale));
  }
  alive(e:EnemyRef){return this.g.w.alive[e.id]===1&&this.g.w.gen[e.id]===e.gen;}
  remaining(){return this.waveGuards.filter(e=>this.alive(e)).length;}
  supports(){return Number(this.smith)+Number(this.healer);}
  evacuate(){if(this.checkpoint.stage===0&&(this.supports()>0||this.clock<=105)&&!this.result)this.result='won';}
  update(){
    if(this.result)return this.result;
    const g=this.g,dt=g.dt,w=g.w,h=g.heroId,hero={x:w.x[h],y:w.y[h]},stage=this.checkpoint.stage;
    if(g.state==='lost'){this.result='lost';return this.result;}
    if(stage===0){
      for(const s of this.spots)if(!s.rescued&&w.alive[h]&&d(s,hero)<=3&&!s.guards.some(e=>this.alive(e))){
        s.rescued=true;this[s.key]=true;
      }
      this.clock=Math.max(0,this.clock-dt);
      if(this.supports()===2)this.result='won';
      else if(this.clock===0)this.result='won';
    }else if(stage===2){
      if(!w.alive[h])return null;
      if(this.healer&&d(this.wagon,hero)<8)w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*0.025*dt);
      if(!this.startedEscort&&d(this.wagon,hero)<7){
        this.startedEscort=true;
        this.waveGuards=this.encounter(this.wagon,['hound','raider'],0.27);
      }
      if(this.startedEscort&&!this.remaining()&&d(this.wagon,hero)<8){
        const next=this.route[this.wagonLeg+1];
        if(!next){this.result='won';return this.result;}
        const length=d(this.wagon,next),step=(this.routeName==='short'?4.1:3.3)*dt;
        if(length<=step){
          Object.assign(this.wagon,next);this.wagonLeg++;
          this.waveGuards=this.encounter(next,this.routeName==='short'?['crossbow','raider']:['hound','raider','crossbow'],0.31);
        }else{
          this.wagon.x+=(next.x-this.wagon.x)*step/length;
          this.wagon.y+=(next.y-this.wagon.y)*step/length;
        }
      }
    }else{
      if(this.healer&&w.alive[h]&&d(hero,{x:w.x[g.bastionId],y:w.y[g.bastionId]})<15)
        w.hp[h]=Math.min(w.maxHp[h],w.hp[h]+w.maxHp[h]*0.018*dt);
      if(this.remaining())return null;
      const count=stage===1?2:3;
      if(this.wave===count){this.result='won';return this.result;}
      this.wait=Math.max(0,this.wait-dt);
      if(this.wait===0){
        this.wave++;g.wave=this.wave;
        this.wait=5;
        if(stage===3&&this.wave===count){
          const x=12,y=9;
          this.boss=this.spawn('frost_titan',x,y,0.12);
          // A chapter boss encounter, not the much larger stock campaign finale.
          const boss=this.boss.id;
          w.hp[boss]=w.maxHp[boss]=Math.max(700,w.maxHp[boss]*0.68);
          w.xp[boss]=350; w.gold[boss]=450;
          this.waveGuards=[this.boss,...this.encounter({x:15,y:9},['hound','crossbow'],0.32)];
        }else this.waveGuards=this.encounter(safeDefense[this.wave-1],this.wave===1?['raider','hound','crossbow']:['raider','raider','hound','crossbow'],stage===1?0.85:0.37);
      }
    }
    return this.result;
  }
  markers():Marker[]{
    if(this.checkpoint.stage===0)return this.spots.filter(s=>!s.rescued).map(({x,y,key})=>({x,y,label:key,color:'#ffcc69'}));
    if(this.checkpoint.stage===2)return [{...this.wagon,label:'wagon',color:'#f4da89'}];
    if(this.boss&&this.alive(this.boss))return [{x:this.g.w.x[this.boss.id],y:this.g.w.y[this.boss.id],label:'boss',color:'#f398e6'}];
    return [];
  }
  nextCheckpoint():FifthCheckpoint|null{
    if(this.result!=='won')return null;
    const carry=this.g.carryOut();
    // Gear and attributes carry; a fallen fortress does not poison the next checkpoint.
    for(const s of carry) s.bastionDamage=0;
    return {...this.checkpoint,stage:this.checkpoint.stage+1,smith:this.smith,healer:this.healer,carry};
  }
}
