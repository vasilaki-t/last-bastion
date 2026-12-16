// Procedural low-poly models: each is a few primitives merged into one geometry with baked vertex colours,
// so a whole enemy type is one InstancedMesh (one draw call). Original designs, no external assets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
  switch (type) {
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
export function heroModel(cls: string, color: number): THREE.BufferGeometry {
  const skin = 0xf0d0b0, steel = 0xdfe7ee, gold = 0xf2c14e, wood = 0x6a4a2a, dark = new THREE.Color(color).multiplyScalar(0.55).getHex();
  const base: Part[] = [[at(cyl(0.5, 0.7, 1.4, 7), 0, 0.7, 0), color], [at(new THREE.IcosahedronGeometry(0.42, 0), 0, 1.75, 0), skin],
    [at(new THREE.BoxGeometry(1.1, 1.1, 0.08), 0, 1.05, -0.45), dark]]; // cape
  switch (cls) {
    case 'archer': return build([...base, [at(new THREE.ConeGeometry(0.5, 0.6, 6), 0, 2.15, -0.05), dark],
      [at(new THREE.TorusGeometry(0.75, 0.05, 4, 10, Math.PI), 0.6, 1.1, 0.4).rotateY(0), wood]]);
    case 'mage': return build([...base, [at(new THREE.ConeGeometry(0.5, 1.1, 6), 0, 2.45, 0), dark], [at(cyl(0.05, 0.05, 2.2, 4), 0.7, 1.1, 0.2), wood],
      [at(new THREE.OctahedronGeometry(0.25, 0), 0.7, 2.3, 0.2), 0x8fc0ff]]);
    case 'assassin': return build([...base, [at(new THREE.ConeGeometry(0.48, 0.55, 6), 0, 2.1, -0.05), 0x2a2a3a],
      [at(new THREE.BoxGeometry(0.06, 0.06, 0.7), -0.55, 0.95, 0.4), steel], [at(new THREE.BoxGeometry(0.06, 0.06, 0.7), 0.55, 0.95, 0.4), steel]]);
    case 'paladin': return build([...base, [at(new THREE.ConeGeometry(0.46, 0.4, 6), 0, 2.1, 0), gold],
      [at(cyl(0.05, 0.05, 1.2, 4), 0.65, 1.0, 0.35), wood], [at(new THREE.BoxGeometry(0.45, 0.35, 0.35), 0.65, 1.6, 0.35), steel],
      [at(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 8).rotateX(Math.PI / 2), -0.65, 1.0, 0.35), gold]]);
    case 'necromancer': return build([...base, [at(new THREE.ConeGeometry(0.5, 0.7, 6), 0, 2.2, -0.05), 0x1a1a1a], [at(cyl(0.05, 0.05, 2.3, 4), 0.7, 1.1, 0.2), 0x2a2a2a],
      [at(rotZ(new THREE.ConeGeometry(0.08, 0.9, 4), Math.PI / 2), 0.35, 2.25, 0.2), 0xc0c8c0]]);
    default: return build([...base, [at(new THREE.ConeGeometry(0.46, 0.35, 6), 0, 2.05, 0), steel], [at(new THREE.BoxGeometry(0.1, 0.1, 1.3), 0.65, 1.0, 0.55), steel],
      [at(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 8).rotateX(Math.PI / 2), -0.65, 1.0, 0.3), 0x8a6a2a]]); // warrior: sword + shield
  }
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
export function heroRig(cls: string, color: number): HeroRig {
  const skin = 0xf0d0b0, steel = 0xdfe7ee, gold = 0xf2c14e, wood = 0x6a4a2a, dark = new THREE.Color(color).multiplyScalar(0.55).getHex();
  const hats: Record<string, Part> = {
    warrior: [at(new THREE.ConeGeometry(0.42, 0.35, 6), 0, 2.15, 0), steel], archer: [at(new THREE.ConeGeometry(0.46, 0.6, 6), 0, 2.25, -0.05), dark],
    mage: [at(new THREE.ConeGeometry(0.46, 1.1, 6), 0, 2.55, 0), dark], assassin: [at(new THREE.ConeGeometry(0.44, 0.55, 6), 0, 2.2, -0.05), 0x2a2a3a],
    paladin: [at(new THREE.ConeGeometry(0.42, 0.4, 6), 0, 2.2, 0), gold], necromancer: [at(new THREE.ConeGeometry(0.46, 0.7, 6), 0, 2.3, -0.05), 0x1a1a1a],
    berserk: [at(new THREE.ConeGeometry(0.42, 0.3, 6), 0, 2.15, 0), 0x8a8f9a], shaman: [at(cyl(0.42, 0.42, 0.12, 8), 0, 2.15, 0), 0x2aa8a0],
    engineer: [at(cyl(0.44, 0.44, 0.18, 8), 0, 2.12, 0), 0x6a4a2a], druid: [at(new THREE.ConeGeometry(0.45, 0.5, 6), 0, 2.2, -0.05), 0x3a6a2a],
    huntress: [at(new THREE.ConeGeometry(0.46, 0.6, 6), 0, 2.25, -0.05), 0x6a4a2a], chronist: [at(cyl(0.3, 0.45, 0.9, 6), 0, 2.5, 0), 0x2a2a6a],
  };
  const torso = build([[at(cyl(0.42, 0.55, 1.0, 7), 0, 1.15, 0), color], [at(new THREE.IcosahedronGeometry(0.38, 0), 0, 1.92, 0), skin],
    [at(new THREE.BoxGeometry(0.95, 1.0, 0.06), 0, 1.15, -0.42), dark], hats[cls] ?? hats.warrior]);
  const weapons: Record<string, Part[]> = {
    warrior: [[at(new THREE.BoxGeometry(0.1, 0.1, 1.2), 0, -0.55, 0.55), steel]], archer: [[at(new THREE.TorusGeometry(0.6, 0.04, 4, 10, Math.PI).rotateY(Math.PI / 2), 0, -0.5, 0.2), wood]],
    mage: [[at(cyl(0.04, 0.04, 2.0, 4), 0, -0.4, 0.15), wood], [at(new THREE.OctahedronGeometry(0.22, 0), 0, 0.65, 0.15), 0x8fc0ff]],
    assassin: [[at(new THREE.BoxGeometry(0.06, 0.06, 0.65), 0, -0.55, 0.35), steel]],
    paladin: [[at(cyl(0.04, 0.04, 1.1, 4), 0, -0.5, 0.3), wood], [at(new THREE.BoxGeometry(0.4, 0.3, 0.3), 0, 0.05, 0.3), steel]],
    necromancer: [[at(cyl(0.04, 0.04, 2.1, 4), 0, -0.4, 0.15), 0x2a2a2a], [at(rotZ(new THREE.ConeGeometry(0.07, 0.8, 4), Math.PI / 2), -0.3, 0.6, 0.15), 0xc0c8c0]],
    berserk: [[at(cyl(0.04, 0.04, 1.0, 4), 0, -0.6, 0.3), wood], [at(new THREE.BoxGeometry(0.06, 0.45, 0.4), 0, -0.2, 0.45), steel]],
    shaman: [[at(cyl(0.04, 0.04, 2.0, 4), 0, -0.4, 0.15), wood], [at(new THREE.OctahedronGeometry(0.22, 0), 0, 0.65, 0.15), 0x7affff]],
    engineer: [[at(new THREE.BoxGeometry(0.1, 0.1, 0.8), 0, -0.65, 0.3), steel], [at(new THREE.TorusGeometry(0.14, 0.05, 4, 8), 0, -0.65, 0.72), steel]],
    druid: [[at(cyl(0.05, 0.06, 2.0, 5), 0, -0.4, 0.15), 0x7a5a2a], [at(new THREE.IcosahedronGeometry(0.2, 0), 0, 0.65, 0.15), 0x7ae07a]],
    huntress: [[at(cyl(0.035, 0.035, 2.2, 4), 0, -0.3, 0.2), wood], [at(new THREE.ConeGeometry(0.09, 0.35, 4), 0, 0.9, 0.2), steel]],
    chronist: [[at(cyl(0.04, 0.04, 2.0, 4), 0, -0.4, 0.15), gold], [at(new THREE.ConeGeometry(0.16, 0.25, 6), 0, 0.55, 0.15), 0x9ae0ff], [at(new THREE.ConeGeometry(0.16, 0.25, 6).rotateX(Math.PI), 0, 0.78, 0.15), 0x9ae0ff]],
  };
  const offhand: Record<string, Part[]> = {
    warrior: [[at(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 8).rotateZ(Math.PI / 2), -0.1, -0.5, 0.15), 0x8a6a2a]],
    paladin: [[at(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 8).rotateZ(Math.PI / 2), -0.1, -0.5, 0.15), gold]],
    assassin: [[at(new THREE.BoxGeometry(0.06, 0.06, 0.65), 0, -0.55, 0.35), steel]],
    berserk: [[at(cyl(0.04, 0.04, 1.0, 4), 0, -0.6, 0.3), wood], [at(new THREE.BoxGeometry(0.06, 0.45, 0.4), 0, -0.2, 0.45), steel]],
  };
  const arm = (side: number, extra: Part[]) => {
    const pivot = new THREE.Group(); pivot.position.set(0.52 * side, 1.55, 0);
    pivot.add(new THREE.Mesh(build([[at(cyl(0.11, 0.1, 0.75, 5), 0, -0.35, 0), color], [at(new THREE.IcosahedronGeometry(0.12, 0), 0, -0.75, 0), skin], ...extra]), vc()));
    return pivot;
  };
  const leg = (side: number) => {
    const pivot = new THREE.Group(); pivot.position.set(0.2 * side, 0.68, 0);
    pivot.add(new THREE.Mesh(build([[at(cyl(0.13, 0.11, 0.65, 5), 0, -0.32, 0), dark], [at(new THREE.BoxGeometry(0.22, 0.1, 0.32), 0, -0.64, 0.06), 0x3a2a1a]]), vc()));
    return pivot;
  };
  const root = new THREE.Group();
  root.add(new THREE.Mesh(torso, vc()));
  const armR = arm(1, weapons[cls] ?? weapons.warrior), armL = arm(-1, offhand[cls] ?? []), legR = leg(1), legL = leg(-1);
  root.add(armR, armL, legR, legL);
  const mats: THREE.Material[] = [];
  root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) mats.push(m); });
  return { root, legL, legR, armL, armR, mats };
}
function vc() { return new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), transparent: true }); }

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
          float k = (hip - transformed.y) / hip;
          transformed.z += sin(uTime * 11.0 + aWalk.x) * side * pair * k * 0.45 * aWalk.y;
        }
        // Arms/weapons (outside the torso, at chest height) swing opposite to the legs.
        if (aWalk.y > 0.0 && abs(transformed.x) > 0.72 && transformed.y > 0.8 && transformed.y < 1.7) {
          float side2 = transformed.x >= 0.0 ? 1.0 : -1.0;
          transformed.z -= sin(uTime * 11.0 + aWalk.x) * side2 * 0.25 * aWalk.y;
        }`;
function injectWalk(m: THREE.Material, time: { value: number }, extra = '') {
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aWalk;\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WALK_GLSL + extra);
  };
}
export function walkMaterial(opts: THREE.MeshToonMaterialParameters, time: { value: number }) {
  const m = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), ...opts });
  injectWalk(m, time);
  return m;
}
/** Dark contour (inverted hull): the mesh drawn again, back faces only, pushed out along normals. */
export function outlineMaterial(time: { value: number }, thickness = 0.05) {
  const m = new THREE.MeshBasicMaterial({ color: 0x1c140c, side: THREE.BackSide });
  injectWalk(m, time, `\n        transformed += normalize(normal) * ${thickness.toFixed(3)};`);
  return m;
}

/** Summoned unit models by kind (index = core SUMMON_TYPES). */
export function summonModel(kind: string): THREE.BufferGeometry {
  switch (kind) {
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
