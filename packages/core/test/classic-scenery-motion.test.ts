/// <reference lib="dom" />
import {expect,it} from 'vitest';
import * as THREE from 'three';
import {maps,academyCourt} from '@lb/content';
import {livingBastion,bastionFlag} from '../../debug-view/src/classicSceneryMotion';
it('all seven maps build bounded, finite and disposable ambient geometry without mutating map definitions',()=>{
 const time={value:0};
 for(const map of Object.values(maps)){const before=JSON.stringify(map),g=livingBastion(map,time);expect(g.children).toHaveLength(2);
  const flame=g.children[0] as THREE.InstancedMesh,smoke=g.children[1] as THREE.Points;
  expect(flame.count).toBe(7);expect(smoke.geometry.attributes.position.count).toBe(14);expect(Array.from(flame.instanceMatrix.array).every(Number.isFinite)).toBe(true);expect(Array.from(smoke.geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
  time.value+=1;expect((flame.material as THREE.ShaderMaterial).uniforms.uTime.value).toBe(time.value);expect((smoke.material as THREE.ShaderMaterial).uniforms.uTime.value).toBe(time.value);expect(JSON.stringify(map)).toBe(before);
  flame.geometry.dispose();(flame.material as THREE.Material).dispose();smoke.geometry.dispose();(smoke.material as THREE.Material).dispose();
 }
 expect(livingBastion(academyCourt(3),time).children).toHaveLength(0);
 const flag=bastionFlag(time);expect(flag.geometry.index!.count/3).toBe(60);expect((flag.material as THREE.ShaderMaterial).uniforms.uTime).toBe(time);flag.geometry.computeBoundingBox();expect(flag.geometry.boundingBox!.min.x).toBeCloseTo(0);flag.geometry.dispose();flag.material.dispose();
});
