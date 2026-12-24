import * as THREE from 'three';
import type {MapDef} from '@lb/content';
import {housePos,lanterns} from '@lb/core';
/** Cosmetic shared uniforms; no per-tick geometry or gameplay state. */
export function livingBastion(map:MapDef,time:{value:number}){
 const g=new THREE.Group();g.name='living-bastion';if(map.trainingArena)return g;
 const flame:{x:number;y:number;z:number;w:number;h:number}[]=[];
 for(const s of [-1,1])flame.push({x:map.bastion.x+s*1.5+.15,y:2.69,z:map.bastion.y+map.bastion.radius+.78,w:.54,h:.62});
 for(const l of lanterns(map))flame.push({x:l.x+.17,y:2.7,z:l.y+.17,w:.34,h:.47});
 const smoke:number[]=[];
 for(const shop of map.shops){if(shop.id!=='forge')continue;const p=housePos(shop),a=Math.atan2(-p.x,-p.y),co=Math.cos(a),si=Math.sin(a);
   const local=(x:number,y:number,z:number)=>({x:p.x+co*x+si*z,y,z:p.y-si*x+co*z});
   flame.push({...local(2.9,.68,1.84),w:.65,h:.65});
   const at=local(1.2,5.42,-.8);for(let i=0;i<14;i++)smoke.push(at.x,at.y,at.z);
 }
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,uniforms:{uTime:time},
 vertexShader:`varying vec2 vUv;varying float vSeed;void main(){vUv=uv;vSeed=instanceMatrix[3].x*.89+instanceMatrix[3].z*1.7;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform float uTime;varying vec2 vUv;varying float vSeed;void main(){float y=vUv.y,x=vUv.x*2.0-1.0;float t=uTime*8.0+vSeed;float sway=(sin(t+y*7.0)*.12+sin(t*.62+y*12.0)*.075)*y;float width=pow(max(.01,1.0-y),.8)*.63;float body=(1.0-smoothstep(width*.31,width+.10,abs(x-sway)))*smoothstep(0.0,.17,y)*(1.0-smoothstep(.78,1.0,y+sin(t*.7)*.07));float hot=1.0-smoothstep(width*.08,width*.67,abs(x-sway));vec3 colour=mix(vec3(.94,.21,.035),vec3(1.0,.94,.41),hot*(1.0-y*.54));gl_FragColor=vec4(colour,body*(.76+.18*sin(t*.75)));}`});
 const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,flame.length),mx=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/4),position=new THREE.Vector3(),scale=new THREE.Vector3();
 flame.forEach((p,i)=>{mx.compose(position.set(p.x,p.y,p.z),q,scale.set(p.w,p.h,1));mesh.setMatrixAt(i,mx);});mesh.computeBoundingSphere();g.add(mesh);
 if(smoke.length){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(smoke,3));geo.setAttribute('aPhase',new THREE.Float32BufferAttribute(Array.from({length:smoke.length/3},(_,i)=>(i%14)/14),1));
 const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:time,uS:{value:Math.min(1.5,typeof devicePixelRatio==='number'?devicePixelRatio:1)}},vertexShader:`uniform float uTime,uS;attribute float aPhase;varying float vAlpha;void main(){float t=fract(uTime*.21+aPhase);vec3 p=position+vec3(.34*t+sin(t*5.0+aPhase*10.0)*.18*t,2.4*t,.27*t+cos(t*5.0+aPhase*12.0)*.15*t);vAlpha=smoothstep(0.0,.09,t)*(1.0-t)*.34;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);gl_PointSize=(4.0+11.0*t)*uS;}`,fragmentShader:`varying float vAlpha;void main(){float d=length(gl_PointCoord-.5);float a=(1.0-smoothstep(.12,.5,d))*vAlpha;gl_FragColor=vec4(.74,.72,.67,a);}`});const mist=new THREE.Points(geo,sm);mist.frustumCulled=false;g.add(mist);}
 return g;
}
export function bastionFlag(time:{value:number}){
 const geo=new THREE.PlaneGeometry(1.8,1.1,10,3).translate(.9,0,0);
 const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,toneMapped:false,uniforms:{uTime:time},vertexShader:`uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;float strength=uv.x*uv.x;p.z+=strength*(sin(uTime*2.8-uv.x*7.0)*.23+sin(uTime*4.3-uv.x*13.0)*.055);p.y-=strength*.09*(1.0+sin(uTime*2.1-uv.x*4.0));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,fragmentShader:`varying vec2 vUv;void main(){vec2 uv=vUv;vec3 blue=vec3(.12,.32,.65),gold=vec3(1.0,.77,.30);float border=min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y));vec2 d=abs(uv-vec2(.53,.50));float crest=1.0-smoothstep(.20,.23,d.x+d.y*.83);float trim=(1.0-smoothstep(.035,.055,border));vec3 c=mix(blue,gold,max(trim,crest));c*=.90+.10*sin(uv.x*17.0);gl_FragColor=vec4(c,1.0);}`});
 return new THREE.Mesh(geo,mat);
}
