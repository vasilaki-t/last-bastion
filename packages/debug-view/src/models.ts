// Procedural low-poly models: each is a few primitives merged into one geometry with baked vertex colours,
// so a whole enemy type is one InstancedMesh (one draw call). Original designs, no external assets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {HUNT_BOSS_NAMES,CRYSTAL_WARDEN_NAMES} from '@lb/content';
import { bossModel, summonGeo, variantAdornment } from './beasts';
import { buildMerged, buildRig, ENEMY_LOOKS, HERO_LOOKS } from './chibi';

type Part = [THREE.BufferGeometry, number];
function paint(g: THREE.BufferGeometry, color: number) {
  const geo = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k);
  return geo;
}
export function build(parts: Part[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts.map(([geo, col]) => paint(geo, col)))!;
  g.computeVertexNormals();
  return g;
}
const cyl = (rt: number, rb: number, h: number, seg = 9) => new THREE.CylinderGeometry(rt, rb, h, seg);
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const rotX = (g: THREE.BufferGeometry, a: number) => g.rotateX(a);
const rotZ = (g: THREE.BufferGeometry, a: number) => g.rotateZ(a);

/** Unit-size enemy models (about 1 m radius); +Z is forward. */
export function enemyModel(type: string, color: number): THREE.BufferGeometry {
  const dark = new THREE.Color(color).multiplyScalar(0.6).getHex(), bone = 0xe8dcc0, iron = 0x7a7f88, wood = 0x6a4a2a;
  const legs: Part[] = [[at(cyl(0.16, 0.13, 0.55, 5), -0.27, 0.27, 0), dark], [at(cyl(0.16, 0.13, 0.55, 5), 0.27, 0.27, 0), dark]];
  const body: Part[] = [[at(cyl(0.55, 0.7, 1.05), 0, 1.07, 0), color], [at(new THREE.IcosahedronGeometry(0.48, 0), 0, 1.85, 0.05), dark], ...legs];
  const eyes: Part[] = [[at(new THREE.BoxGeometry(0.12, 0.08, 0.05), -0.16, 1.93, 0.44), 0xffe24a], [at(new THREE.BoxGeometry(0.12, 0.08, 0.05), 0.16, 1.93, 0.44), 0xffe24a]];
  if (ENEMY_LOOKS[type]) {
    const hunt=(HUNT_BOSS_NAMES[type as keyof typeof HUNT_BOSS_NAMES]??CRYSTAL_WARDEN_NAMES[type as keyof typeof CRYSTAL_WARDEN_NAMES]);const base=buildMerged(ENEMY_LOOKS[type],9), detail=hunt?build([[-.46,0,.46].map(x=>[at(new THREE.OctahedronGeometry(.17,0),x,2.85-Math.abs(x)*.30,0),hunt.color] as Part)].flat()):variantAdornment(type);
    if(!detail)return base;
    const combined=mergeGeometries([base,detail])!;base.dispose();detail.dispose();return combined;
  }
  const bm = bossModel(type, color); if (bm) return bm;
  switch (type) {
    case 'catapult': { // a siege engine on four wheels: frame, throwing arm with a sling bucket, counterweight
      const w2 = 0x7a5432, w3 = 0x5a3c22;
      const wheels: Part[] = [-0.75, 0.75].flatMap(x => [-0.8, 0.8].map(z => [at(rotX(cyl(0.38, 0.38, 0.16, 10), 0).rotateZ(Math.PI / 2), x, 0.38, z), w3] as Part));
      return build([...wheels, [at(new THREE.BoxGeometry(1.3, 0.22, 2.1), 0, 0.62, 0), w2], [at(new THREE.BoxGeometry(0.14, 1.3, 0.14), -0.45, 1.3, 0.2), w2], [at(new THREE.BoxGeometry(0.14, 1.3, 0.14), 0.45, 1.3, 0.2), w2],
        [at(new THREE.BoxGeometry(1.0, 0.12, 0.12), 0, 1.9, 0.2), w3], [at(rotX(new THREE.BoxGeometry(0.16, 0.16, 2.4), -0.55), 0, 1.75, -0.1), w2],
        [at(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 2.4, -1.15), w3], [at(new THREE.DodecahedronGeometry(0.22, 0), 0, 2.45, -1.15), 0x8a8580],
        [at(new THREE.BoxGeometry(0.6, 0.5, 0.5), 0, 1.15, 0.95), iron], [at(new THREE.BoxGeometry(0.08, 0.08, 0.6), 0, 0.85, 1.35), iron]]); }
    case 'hound': return build([[at(rotX(cyl(0.4, 0.45, 1.5), Math.PI / 2), 0, 0.6, 0), color], [at(new THREE.ConeGeometry(0.35, 0.7, 5).rotateX(Math.PI / 2), 0, 0.85, 0.95), dark],
      [at(new THREE.ConeGeometry(0.12, 0.35, 4), -0.18, 1.15, 0.75), dark], [at(new THREE.ConeGeometry(0.12, 0.35, 4), 0.18, 1.15, 0.75), dark],
      ...[[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]].map(([x, z]) => [at(cyl(0.09, 0.07, 0.55, 4), x, 0.27, z), dark] as Part)]);
    case 'crossbow': return build([...body, ...eyes, [at(new THREE.BoxGeometry(1.3, 0.1, 0.1), 0, 1.3, 0.55), wood], [at(new THREE.BoxGeometry(0.1, 0.1, 0.8), 0, 1.3, 0.5), iron]]);
    case 'plate': return build([...body, ...eyes, [at(new THREE.BoxGeometry(1.0, 1.2, 0.15), 0, 1.15, 0.7), iron], [at(new THREE.ConeGeometry(0.5, 0.4, 6), 0, 2.25, 0.05), iron]]);
    case 'healer': return build([[at(new THREE.ConeGeometry(0.75, 1.6, 6), 0, 0.8, 0), color], [at(new THREE.IcosahedronGeometry(0.42, 0), 0, 1.75, 0), bone],
      [at(cyl(0.05, 0.05, 2.0, 4), 0.6, 1.0, 0.2), wood], [at(new THREE.OctahedronGeometry(0.22, 0), 0.6, 2.1, 0.2), 0x7dff9a]]);
    case 'warlock': return build([[at(new THREE.ConeGeometry(0.75, 1.6, 6), 0, 0.8, 0), color], [at(new THREE.IcosahedronGeometry(0.42, 0), 0, 1.75, 0), dark],
      [at(new THREE.ConeGeometry(0.45, 0.9, 6), 0, 2.4, 0), 0x2a1a4a], [at(new THREE.OctahedronGeometry(0.2, 0), 0.55, 1.2, 0.5), 0xff8a3a]]);
    case 'bomber': return build([...body, ...eyes, [at(rotZ(cyl(0.4, 0.4, 0.8, 8), Math.PI / 2), 0, 1.35, -0.55), wood], [at(cyl(0.03, 0.03, 0.4, 4), 0, 1.85, -0.55), 0xff5a2a]]);
    case 'guardian': return build([[at(cyl(0.22, 0.2, 0.55, 5), -0.4, 0.27, 0), dark], [at(cyl(0.22, 0.2, 0.55, 5), 0.4, 0.27, 0), dark], [at(new THREE.DodecahedronGeometry(0.9, 0), 0, 1.15, 0), color], [at(new THREE.DodecahedronGeometry(0.5, 0), 0, 2.1, 0.1), dark],
      [at(new THREE.DodecahedronGeometry(0.45, 0), -1.0, 1.2, 0), dark], [at(new THREE.DodecahedronGeometry(0.45, 0), 1.0, 1.2, 0), dark], [at(new THREE.BoxGeometry(0.5, 0.15, 0.1), 0, 2.15, 0.55), 0xff9a3a]]);
    case 'swarm_queen': return build([[at(new THREE.SphereGeometry(0.8, 7, 5), 0, 1.0, -0.4), color], [at(new THREE.SphereGeometry(0.5, 7, 5), 0, 1.3, 0.5), dark],
      [at(rotZ(new THREE.PlaneGeometry(1.6, 0.8), 0.4), -0.9, 1.8, 0), 0xe0c8ff], [at(rotZ(new THREE.PlaneGeometry(1.6, 0.8), -0.4), 0.9, 1.8, 0), 0xe0c8ff],
      [at(new THREE.ConeGeometry(0.25, 0.5, 5), 0, 1.95, 0.5), 0xf2c14e]]);
    case 'rift_lord': case 'void_herald': return build([[at(cyl(0.2, 0.17, 0.55, 5), -0.35, 0.27, 0), dark], [at(cyl(0.2, 0.17, 0.55, 5), 0.35, 0.27, 0), dark], [at(cyl(0.6, 0.9, 1.5, 7), 0, 1.3, 0), color], [at(new THREE.IcosahedronGeometry(0.55, 0), 0, 2.15, 0), dark],
      [at(rotZ(new THREE.ConeGeometry(0.15, 0.9, 5), 0.6), -0.45, 2.6, 0), bone], [at(rotZ(new THREE.ConeGeometry(0.15, 0.9, 5), -0.6), 0.45, 2.6, 0), bone],
      [at(new THREE.OctahedronGeometry(0.35, 0), 0, 1.3, 0.75), type === 'void_herald' ? 0x9a6aff : 0xff4a8a]]);
    case 'frost_titan': return build([[at(cyl(0.25, 0.22, 0.55, 5), -0.45, 0.27, 0), 0xb8e0f0], [at(cyl(0.25, 0.22, 0.55, 5), 0.45, 0.27, 0), 0xb8e0f0], [at(new THREE.DodecahedronGeometry(1.0, 0), 0, 1.25, 0), color], [at(new THREE.ConeGeometry(0.4, 1.0, 5), 0, 2.5, 0), 0xe8f8ff],
      [at(new THREE.ConeGeometry(0.3, 0.8, 5), -0.8, 2.0, 0), 0xe8f8ff], [at(new THREE.ConeGeometry(0.3, 0.8, 5), 0.8, 2.0, 0), 0xe8f8ff]]);
    default: return build([...body, ...eyes, [at(rotZ(new THREE.ConeGeometry(0.1, 0.4, 4), 0.5), -0.3, 2.25, 0), bone], [at(rotZ(new THREE.ConeGeometry(0.1, 0.4, 4), -0.5), 0.3, 2.25, 0), bone],
      [at(new THREE.BoxGeometry(0.1, 0.1, 0.9), 0.6, 1.15, 0.45), iron]]); // raider: horns + blade
  }
}

/** Hero models: body colour per class plus a recognisable weapon set. */
export function heroModel(cls: string, _color?: number): THREE.BufferGeometry {
  return buildMerged(HERO_LOOKS[cls] ?? HERO_LOOKS.warrior, 10);
}
export function skeletonModel(): THREE.BufferGeometry {
  const bone = 0xe8e2d0;
  return build([[at(cyl(0.08, 0.07, 0.55, 4), -0.15, 0.27, 0), bone], [at(cyl(0.08, 0.07, 0.55, 4), 0.15, 0.27, 0), bone], [at(cyl(0.25, 0.3, 0.8, 5), 0, 0.95, 0), bone], [at(new THREE.IcosahedronGeometry(0.38, 0), 0, 1.6, 0), bone],
    [at(new THREE.BoxGeometry(0.1, 0.08, 0.05), -0.13, 1.5, 0.34), 0x2a2a2a], [at(new THREE.BoxGeometry(0.1, 0.08, 0.05), 0.13, 1.5, 0.34), 0x2a2a2a],
    [at(new THREE.BoxGeometry(0.08, 0.08, 0.9), 0.45, 0.8, 0.4), 0x9a9a9a]]);
}

/** Hero rig with moving limbs: body (torso, head, cape, hat), two arms (weapon in the right, shield/off-hand
 *  in the left) and two legs. Pivots sit at shoulders and hips so rotating them swings the limb. */
export interface HeroRig { root: THREE.Group; legL: THREE.Object3D; legR: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; mats: THREE.Material[] }
export function heroRig(cls: string, _color?: number): HeroRig {
  return buildRig(HERO_LOOKS[cls] ?? HERO_LOOKS.warrior, vc, 22); // heroes: smoother, more detailed than crowds
}
function vc() { return withRim(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: heroRamp(), transparent: true })); }
/** Softer four-step ramp for heroes: gentle shadows on faces and cloth instead of hard dark bands. */
let hramp: THREE.DataTexture | null = null;
function heroRamp(): THREE.DataTexture {
  if (hramp) return hramp;
  hramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 175, 175, 175, 255, 220, 220, 220, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
  hramp.minFilter = hramp.magFilter = THREE.NearestFilter; hramp.needsUpdate = true;
  return hramp;
}

/** Walk animation on the GPU for instanced units: vertices below the hips (y < 0.56 in model space)
 *  swing forward/back; left and right legs (and a hound's front/back pairs) move in opposite phase.
 *  Per-instance attribute aWalk = (phase, amplitude); amplitude 0 = standing. */
/** Three-step toon ramp shared by all characters (stylized mobile-strategy look). */
let ramp: THREE.DataTexture | null = null;
export function toonGradient(): THREE.DataTexture {
  if (ramp) return ramp;
  ramp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 235, 235, 235, 255]), 3, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  return ramp;
}
const WALK_GLSL = `
        float hip = 0.56;
        if (transformed.y < hip && aWalk.y > 0.0) {
          float side = transformed.x >= 0.0 ? 1.0 : -1.0;
          float pair = transformed.z >= 0.2 ? 1.0 : (transformed.z <= -0.2 ? -1.0 : 1.0);
          float k = (hip - transformed.y) / hip * smoothstep(0.03, 0.16, abs(transformed.x));
          transformed.z += sin(uTime * 8.0 * aWalk.y + aWalk.x) * side * pair * k * 0.45 * min(aWalk.y, 1.0);
        }
        // Arms/weapons (outside the torso, at chest height) swing opposite to the legs.
        if (aWalk.y > 0.0 && abs(transformed.x) > 0.72 && transformed.y > 0.8 && transformed.y < 1.7) {
          float side2 = transformed.x >= 0.0 ? 1.0 : -1.0;
          transformed.z -= sin(uTime * 8.0 * aWalk.y + aWalk.x) * side2 * 0.25 * min(aWalk.y, 1.0);
        }
        // Attack (aWalk.z = progress 0..1): arms and weapon rise in a wind-up, then slash forward and down.
        if (aWalk.z > 0.0 && abs(transformed.x) > 0.6 && transformed.y > 0.7) {
          float a = aWalk.z, up = a < 0.4 ? a / 0.4 : 1.0 - smoothstep(0.4, 0.62, a);
          float fw = smoothstep(0.38, 0.6, a) * (1.0 - smoothstep(0.7, 1.0, a));
          float reach = clamp((transformed.y - 0.7) / 0.9, 0.0, 1.4);
          transformed.y += up * 0.38 * reach - fw * 0.25 * reach;
          transformed.z += -up * 0.22 * reach + fw * 0.75 * reach;
        }`;
function injectWalk(m: THREE.Material, time: { value: number }, extra = '') {
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aWalk;\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WALK_GLSL + extra);
  };
}
/** Soft warm rim light on character materials: silhouettes stand out from the ground (cheap, in the fragment shader). */
const RIM_GLSL = `
  { vec3 vd = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vViewPosition);
    float rimF = 1.0 - clamp(dot(normalize(normal), vd), 0.0, 1.0);
    outgoingLight += vec3(1.0, 0.93, 0.8) * smoothstep(0.55, 1.0, rimF) * 0.32; }
#include <opaque_fragment>`;
export function withRim(m: THREE.Material) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prev?.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', RIM_GLSL); };
  return m;
}
export function walkMaterial(opts: THREE.MeshToonMaterialParameters, time: { value: number }) {
  const m = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), ...opts });
  injectWalk(m, time);
  return withRim(m);
}
/** Dark contour (inverted hull): the mesh drawn again, back faces only, pushed out along normals. */
export function outlineMaterial(time: { value: number }, thickness = 0.05) {
  const m = new THREE.MeshBasicMaterial({ color: 0x1c140c, side: THREE.BackSide });
  injectWalk(m, time, `\n        transformed += normalize(normal) * ${thickness.toFixed(3)};`);
  return m;
}

/** Summoned unit models by kind (index = core SUMMON_TYPES). */
export function summonModel(kind: string): THREE.BufferGeometry {
  const sg = summonGeo(kind); if (sg) return sg;
  switch (kind) {
    case 'tower': { // a stone tower: plinth, shaft, crenellated top, a banner pole and a crystal (sparks show its element)
      const st = 0xb8b0a0, dk = 0x8a8478;
      const cren: Part[] = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; cren.push([at(new THREE.BoxGeometry(0.28, 0.32, 0.28), Math.cos(a) * 0.82, 3.35, Math.sin(a) * 0.82), st]); }
      return build([[at(cyl(1.15, 1.25, 0.5, 10), 0, 0.25, 0), dk], [at(cyl(0.85, 1.0, 2.6, 10), 0, 1.8, 0), st], [at(cyl(1.0, 0.9, 0.25, 10), 0, 3.1, 0), dk], ...cren,
        [at(new THREE.BoxGeometry(0.3, 0.5, 0.1), 0, 1.6, 0.97), 0x3a2a1a], [at(cyl(0.04, 0.04, 1.3, 5), 0.4, 3.9, 0), 0x5a3a22], [at(new THREE.BoxGeometry(0.5, 0.32, 0.03), 0.66, 4.35, 0), 0x2a5aa8],
        [at(new THREE.OctahedronGeometry(0.28, 0), 0, 3.75, 0), 0xf2c14e]]); }
    case 'drake': { // a small dragon: scaled body, horned head, wings, tail; hovers (lifted by the renderer)
      const red = 0xc83a2a, dk = 0x8a2218, belly = 0xf2b84a;
      return build([[at(new THREE.SphereGeometry(0.42, 12, 9).scale(0.85, 0.8, 1.3), 0, 0.9, 0), red], [at(new THREE.SphereGeometry(0.28, 10, 8).scale(0.8, 0.6, 1.1), 0, 0.82, 0.12), belly],
        [at(new THREE.SphereGeometry(0.26, 10, 8).scale(0.9, 0.85, 1.2), 0, 1.25, 0.6), red], [at(new THREE.ConeGeometry(0.14, 0.32, 6).rotateX(Math.PI / 2), 0, 1.18, 0.88), dk],
        [at(new THREE.ConeGeometry(0.05, 0.25, 5).rotateX(-0.6), -0.12, 1.45, 0.5), 0xe8dcc0], [at(new THREE.ConeGeometry(0.05, 0.25, 5).rotateX(-0.6), 0.12, 1.45, 0.5), 0xe8dcc0],
        [at(new THREE.SphereGeometry(0.045, 6, 5), -0.11, 1.3, 0.8), 0xffe24a], [at(new THREE.SphereGeometry(0.045, 6, 5), 0.11, 1.3, 0.8), 0xffe24a],
        [at(new THREE.ConeGeometry(0.16, 0.9, 6).rotateX(-Math.PI / 2 - 0.25), 0, 0.85, -0.8), red], [at(new THREE.ConeGeometry(0.08, 0.2, 4).rotateX(-Math.PI / 2), 0, 0.78, -1.3), dk],
        ...[-1, 1].flatMap(sx => [[at(new THREE.BoxGeometry(0.95, 0.03, 0.55).rotateZ(sx * 0.35).rotateY(sx * 0.25), sx * 0.62, 1.2, -0.05), dk], [at(new THREE.BoxGeometry(0.5, 0.025, 0.35).rotateZ(sx * 0.7), sx * 1.1, 1.42, -0.15), red]] as Part[])]); }
    case 'wolf': case 'beast': {
      const c = kind === 'wolf' ? 0x9fd8ff : 0x8a5a3a, d = new THREE.Color(c).multiplyScalar(0.7).getHex();
      return build([[at(rotX(cyl(0.4, 0.45, 1.4), Math.PI / 2), 0, 0.75, 0), c], [at(new THREE.ConeGeometry(0.33, 0.7, 5).rotateX(Math.PI / 2), 0, 0.95, 0.9), d],
        [at(new THREE.ConeGeometry(0.12, 0.35, 4), -0.16, 1.25, 0.7), d], [at(new THREE.ConeGeometry(0.12, 0.35, 4), 0.16, 1.25, 0.7), d],
        ...[[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.45], [0.25, -0.45]].map(([x, z]) => [at(cyl(0.09, 0.07, 0.55, 4), x, 0.27, z), d] as Part)]);
    }
    case 'turret': return build([[at(cyl(0.7, 0.85, 0.6, 6), 0, 0.3, 0), 0x6a6a6a], [at(cyl(0.45, 0.5, 0.6, 6), 0, 0.9, 0), 0x8a8f9a],
      [at(rotX(cyl(0.12, 0.12, 1.2, 6), Math.PI / 2), 0, 1.0, 0.6), 0x3a3a3a], [at(new THREE.BoxGeometry(0.3, 0.2, 0.3), 0, 1.3, 0), 0xf2c14e]]);
    case 'golem': return build([[at(cyl(0.22, 0.2, 0.55, 5), -0.35, 0.27, 0), 0x5a5a62], [at(cyl(0.22, 0.2, 0.55, 5), 0.35, 0.27, 0), 0x5a5a62],
      [at(new THREE.BoxGeometry(1.1, 1.0, 0.8), 0, 1.05, 0), 0x8a8f9a], [at(new THREE.BoxGeometry(0.5, 0.4, 0.45), 0, 1.75, 0.05), 0x6a6f7a],
      [at(new THREE.BoxGeometry(0.3, 0.9, 0.3), -0.75, 1.0, 0.1), 0x5a5a62], [at(new THREE.BoxGeometry(0.3, 0.9, 0.3), 0.75, 1.0, 0.1), 0x5a5a62], [at(new THREE.BoxGeometry(0.3, 0.08, 0.05), 0, 1.8, 0.3), 0xff8a3a]]);
    case 'treant': return build([[at(cyl(0.2, 0.25, 0.55, 5), -0.3, 0.27, 0), 0x6a4a2a], [at(cyl(0.2, 0.25, 0.55, 5), 0.3, 0.27, 0), 0x6a4a2a],
      [at(cyl(0.45, 0.55, 1.2, 6), 0, 1.1, 0), 0x7a5a32], [at(new THREE.IcosahedronGeometry(0.75, 0), 0, 2.05, 0), 0x3a8a3a],
      [at(rotZ(cyl(0.1, 0.12, 0.8, 4), 0.9), -0.65, 1.3, 0), 0x6a4a2a], [at(rotZ(cyl(0.1, 0.12, 0.8, 4), -0.9), 0.65, 1.3, 0), 0x6a4a2a]]);
    default: return skeletonModel();
  }
}
