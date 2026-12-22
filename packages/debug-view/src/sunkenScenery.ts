import * as THREE from 'three';

type Block=[number,number,number,number,number,number,number?];
const stone=0x65787b, worn=0x415d60, gold=0xffbd69;
/** Landmark geometry only; the map's island and bridge data own collision. */
export function addSunkenScenery(group:THREE.Group,cutaway:(material:THREE.Material)=>THREE.Material=m=>m):void {
  const blocks:Block[]=[], moss:Block[]=[], lights:Block[]=[], waters:Block[]=[];
  const block=(x:number,z:number,w:number,h:number,d:number,base=0,yaw=0)=>blocks.push([x,base+h/2,z,w,h,d,yaw]);
  const cap=(x:number,z:number,w:number,h:number,d:number,base=0,yaw=0)=>moss.push([x,base+h/2,z,w,h,d,yaw]);
  const lamp=(x:number,z:number)=>{
    block(x,z,.28,1.65,.28);
    cap(x,z,.48,.15,.48,1.56);
    lights.push([x,1.91,z,.45,.48,.45]);
    cap(x,z,.65,.16,.65,2.10);
  };
  const pillar=(x:number,z:number,h:number,yaw=0)=>{
    cap(x,z,2.6,.27,2.6,0,yaw);
    for(let y=.27,k=0;y<h-.27;y+=.61,k++)block(x+.045*(k%2),z,1.64-.075*k,.56,1.64-.075*k,y,yaw+.025*(k%3));
    cap(x,z,1.86,.23,1.86,h-.23,yaw);
  };
  const brokenWall=(x:number,z:number,n:number,yaw:number)=>{
    for(let i=0;i<n;i++){
      const a=(i-(n-1)/2)*1.34,xx=x+a*Math.cos(yaw),zz=z-a*Math.sin(yaw);
      block(xx,zz,1.44,.48,.72,0,yaw);
      if(i%4!==1)block(xx-.09,zz,1.2,.43,.68,.45,yaw+.05);
      if(i%5===0||i===n-1)cap(xx,zz,1.28,.26,.77,.89,yaw-.04);
    }
  };
  // Northern sluice: two gantries with gaps between them rather than one fake wall.
  pillar(-16,-52,4.6,.04);pillar(.5,-53,3.7,.08);
  brokenWall(-14,-58,6,Math.PI/2);brokenWall(1.5,-59,5,Math.PI/2);
  lamp(-13,-46);lamp(1,-46);
  // East: silhouette of the broken watchtower set off the actual road.
  pillar(52,-12,6);pillar(57,-12,4);pillar(56,-8,2.6);
  brokenWall(57,-14,6,.10);cap(52,-12,2.9,.20,2.9,5.93);lamp(51,-7);
  // Southern court: walls and a ruined colonnade on the outer bank, well behind the gate.
  brokenWall(11,64,12,-.05);
  pillar(4,59,3.2);pillar(8,60,4.7);pillar(17,60,3.5);pillar(21,57,2.2);
  lamp(2,53);lamp(20,52);
  // Old quay and refuge. Small walls are illustrative, placed outside bridge mouths.
  brokenWall(-58,19,8,-.20);pillar(-60,17,2.3);lamp(-46,15);
  brokenWall(-36,50,7,.04);pillar(-39,47,2.2);lamp(-36,42);
  // Shore lights identify the crossings in motion without brightening the entire map.
  for(const [x,z] of [[-9,-20],[-1,-20],[22,0],[21,7],[3,20],[10,19],[-22,2],[-22,9]])lamp(x,z);
  for(const [x,z,l,w] of [[-25,-28,9,.2],[23,-29,7,.16],[27,22,8,.13],[-24,24,7,.14],[39,-27,6,.15],[-29,-51,5,.12],[40,44,7,.18],[-47,-20,8,.15],[34,-38,6,.12]]){
    waters.push([x,-.104,z,l,.012,w,.07]);
  }
  const batch=(name:string,data:Block[],material:THREE.Material)=>{
    const b=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,data.length);
    b.name=name;
    const d=new THREE.Object3D();
    data.forEach(([x,y,z,w,h,l,yaw=0],i)=>{
      d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,yaw,0);d.updateMatrix();
      b.setMatrixAt(i,d.matrix);
    });
    b.instanceMatrix.needsUpdate=true;group.add(b);
  };
  batch('Sunken Keep: ruin masonry',blocks,cutaway(new THREE.MeshStandardMaterial({color:stone,roughness:.95})));
  batch('Sunken Keep: moss and coping',moss,cutaway(new THREE.MeshStandardMaterial({color:worn,roughness:.94})));
  batch('Sunken Keep: crossing beacons',lights,new THREE.MeshBasicMaterial({color:gold}));
  batch('Sunken Keep: pale ripples',waters,new THREE.MeshBasicMaterial({color:0xa0c5be,transparent:true,opacity:.18,depthWrite:false}));
}
