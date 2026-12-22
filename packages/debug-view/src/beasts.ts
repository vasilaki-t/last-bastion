// Bosses, beasts and summons: stylized procedural models in the same kit as chibi.ts (original designs).
// Model space: unit size, +Z forward. Walk shader bends everything below y = 0.56 (legs; quadrupeds use
// z >= 0.2 / z <= -0.2 as front/back pairs) and swings arms placed at |x| > 0.72 between y 0.8 and 1.7.
import * as THREE from 'three';
import { merge, type Part } from './chibi';

const T = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const S = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.scale(x, y, z);
const RX = (g: THREE.BufferGeometry, a: number) => g.rotateX(a);
const RY = (g: THREE.BufferGeometry, a: number) => g.rotateY(a);
const RZ = (g: THREE.BufferGeometry, a: number) => g.rotateZ(a);
const sph = (r: number, q = 12) => new THREE.SphereGeometry(r, q, Math.max(6, Math.round(q * 0.7)));
const cap = (r: number, len: number, q = 8) => new THREE.CapsuleGeometry(r, len, 3, q);
const cyl = (a: number, b: number, h: number, q = 10) => new THREE.CylinderGeometry(a, b, h, q);
const cone = (r: number, h: number, q = 8) => new THREE.ConeGeometry(r, h, q);
const dark = (c: number, k = 0.65) => new THREE.Color(c).multiplyScalar(k).getHex();
const eyes = (x: number, y: number, z: number, r: number, col = 0xffe24a): Part[] => [-1, 1].map(s => [T(sph(r, 8), s * x, y, z), col] as Part);

interface Quad { fur: number; belly: number; mane?: number; eye: number; ears: 'point' | 'round'; big?: number; spikes?: number; glow?: number }
/** Four-legged animal: barrel body, chest, head with snout, ears, tail, four legs with paws. */
function quadruped(o: Quad): THREE.BufferGeometry {
  const b = o.big ?? 1, d = dark(o.fur);
  const p: Part[] = [
    [T(S(RX(cap(0.38 * b, 0.7, 12), Math.PI / 2), 1, 0.95, 1), 0, 0.95, -0.05), o.fur],
    [T(S(sph(0.36 * b, 10), 1.05, 0.8, 1.1), 0, 0.82, 0), o.belly],
    [T(sph(0.4 * b, 12), 0, 1.05, 0.45), o.mane ?? o.fur],
    [T(sph(0.3 * b, 12), 0, 1.32, 0.82), o.fur],
    [T(S(sph(0.17 * b, 10), 1, 0.8, 1.3), 0, 1.22, 1.08), o.belly],
    [T(sph(0.06, 8), 0, 1.27, 1.28), 0x1a1410],
    ...eyes(0.13, 1.42, 1.04, 0.055, o.eye),
    [T(RX(cap(0.07, 0.55, 6), -0.9), 0, 1.15, -0.85), o.fur],
  ];
  if (o.ears === 'point') for (const s of [-1, 1]) p.push([T(RZ(cone(0.1, 0.3, 5), s * -0.25), s * 0.15, 1.62, 0.72), d]);
  else for (const s of [-1, 1]) p.push([T(S(sph(0.1, 8), 1, 1, 0.5), s * 0.22, 1.58, 0.74), d]);
  if (o.spikes !== undefined) for (let i = 0; i < 4; i++) p.push([T(RX(cone(0.07, 0.3, 5), -0.5), 0, 1.38 - i * 0.04, 0.4 - i * 0.28), o.spikes]);
  if (o.glow !== undefined) p.push([T(S(sph(0.2, 8), 1, 0.6, 1), 0, 1.2, 0.45), o.glow]);
  for (const [x, z] of [[-0.24, 0.45], [0.24, 0.45], [-0.24, -0.45], [0.24, -0.45]]) {
    p.push([T(cap(0.1 * b, 0.4, 6), x * b, 0.36, z), d], [T(S(sph(0.12 * b, 8), 1, 0.6, 1.3), x * b, 0.06, z + 0.05), dark(o.fur, 0.45)]);
  }
  return merge(p);
}

/** Two arms hanging at |x| = ax with fists/weapons; parts below are in arm-local space (shoulder at origin). */
function arms(ax: number, ay: number, parts: (s: number) => Part[]): Part[] {
  return [-1, 1].flatMap(s => parts(s).map(([g, c]) => [T(g, s * ax, ay, 0), c] as Part));
}

/** Distinct boss-only silhouettes layered onto the humanoid rig. All parts share its merged draw call. */
export function variantAdornment(type:string):THREE.BufferGeometry|null{
  if(type==='siege_breaker'){
    const iron=0x7f91a4,darkIron=0x344357,heat=0xffae50;
    const p:Part[]=[];
    for(const s of [-1,1]){
      p.push([T(S(new THREE.DodecahedronGeometry(.43,0),1.10,.62,1),s*.80,1.86,0),iron],
        [T(RZ(cone(.14,.55,5),s*-.40),s*1.05,2.10,-.08),darkIron]);
      // Reinforced steel banding at the hip, keyed to the molten weak-point colour.
      p.push([T(new THREE.BoxGeometry(.35,.13,.10),s*.37,1.10,.52),heat]);
    }
    p.push([T(RX(new THREE.TorusGeometry(.28,.048,6,16),0),0,1.37,.55),heat],
      [T(new THREE.BoxGeometry(.08,.30,.08),0,1.37,.58),heat]);
    return merge(p);
  }
  if(type==='bog_matron'){
    const wood=0x4c6241,leaf=0x8aa84b,spore=0xc2ec60;
    const p:Part[]=[];
    for(const s of [-1,1]){
      p.push([T(RZ(cap(.10,.57,7),s*-.67),s*.56,1.54,-.41),wood]);
      for(let i=0;i<3;i++){
        const x=s*(.34+i*.23),y=1.86-i*.24,z=-.48-i*.08;
        p.push([T(S(sph(.28,8),1,.50,.85),x,y,z),leaf],
          [T(cone(.10,.31,6),x,y-.20,z),wood],
          [T(sph(.10,7),x,y+.15,z),spore]);
      }
    }
    p.push([T(S(sph(.34,10),1,.34,1),0,1.57,-.59),leaf],
      [T(new THREE.OctahedronGeometry(.15,0),0,1.67,.57),spore]);
    return merge(p);
  }
  if(type==='storm_regent'){
    const brass=0xd8a14d,cyan=0x91f4ff,blue=0x354c78;
    const p:Part[]=[
      [T(RX(new THREE.TorusGeometry(.66,.045,6,24),Math.PI/2+.16),0,2.74,0),brass],
      [T(new THREE.OctahedronGeometry(.16,0),0,2.90,.16),cyan],
      [T(new THREE.OctahedronGeometry(.19,0),0,1.46,.58),cyan],
    ];
    for(const s of [-1,1]){
      p.push([T(RZ(cone(.24,.62,5),s*-.40),s*.78,1.99,-.08),blue],
        [T(RZ(cone(.08,.38,5),s*-.40),s*.87,2.28,-.08),brass],
        [T(new THREE.OctahedronGeometry(.14,0),s*.87,2.48,-.08),cyan]);
    }
    return merge(p);
  }
  return null;
}
export function bossModel(type: string, color: number): THREE.BufferGeometry | null {
  switch (type) {
    case 'hound': return quadruped({ fur: color, belly: 0xf0c890, mane: dark(color, 0.75), eye: 0xffe24a, ears: 'point', spikes: 0x3a2a1a });
    case 'guardian': { // mossy stone colossus with glowing runes
      const stone = color, moss = 0x5a8a3a, rune = 0xff9a3a;
      return merge([
        [T(S(new THREE.DodecahedronGeometry(0.85, 1), 1.1, 0.95, 0.85), 0, 1.25, 0), stone],
        [T(S(sph(0.5, 10), 1.3, 0.5, 1), 0, 1.95, -0.05), moss],
        [T(new THREE.DodecahedronGeometry(0.38, 1), 0, 2.2, 0.3), dark(stone, 0.85)],
        ...eyes(0.14, 2.22, 0.63, 0.07, rune),
        [T(new THREE.BoxGeometry(0.4, 0.08, 0.05), 0, 1.3, 0.78), rune], [T(new THREE.BoxGeometry(0.08, 0.35, 0.05), 0, 1.3, 0.79), rune],
        ...[-1, 1].map(s => [T(S(new THREE.DodecahedronGeometry(0.42, 0), 1, 0.8, 1), s * 0.78, 1.85, 0), moss] as Part),
        ...arms(0.98, 1.55, () => [[T(cap(0.2, 0.55, 8), 0, -0.35, 0.05), dark(stone, 0.85)], [T(new THREE.DodecahedronGeometry(0.34, 0), 0, -0.85, 0.15), stone]]),
        ...[-1, 1].map(s => [T(cap(0.22, 0.25, 8), s * 0.38, 0.32, 0), dark(stone, 0.7)] as Part),
        ...[-1, 1].map(s => [T(S(sph(0.26, 8), 1, 0.5, 1.3), s * 0.38, 0.08, 0.08), dark(stone, 0.55)] as Part),
      ]);
    }
    case 'swarm_queen': { // giant insect queen: abdomen, thorax, crowned head, wings, six legs
      const shell = color, d = dark(color, 0.6), wing = 0xe8d8ff, gold = 0xf2c14e;
      const legs: Part[] = [];
      for (const z of [0.45, 0, -0.45]) for (const s of [-1, 1]) legs.push([T(RZ(cap(0.06, 0.6, 6), s * 0.9), s * 0.55, 0.62, z), d], [T(RZ(cap(0.05, 0.5, 6), s * -0.25), s * 0.85, 0.28, z), d]);
      return merge([
        [T(S(sph(0.7, 14), 0.95, 0.85, 1.2), 0, 1.05, -0.75), shell],
        ...[0, 1, 2].map(i => [T(RX(new THREE.TorusGeometry(0.55 - i * 0.08, 0.05, 5, 16), Math.PI / 2 - 0.3), 0, 1.15, -0.45 - i * 0.35), gold] as Part),
        [T(S(sph(0.42, 12), 1, 0.95, 1.1), 0, 1.15, 0.15), d],
        [T(sph(0.36, 12), 0, 1.45, 0.65), shell],
        ...eyes(0.18, 1.55, 0.9, 0.11, 0xff4a6a),
        ...[-1, 1].map(s => [T(RY(RX(cone(0.05, 0.4, 5), Math.PI / 2), s * 0.5), s * 0.12, 1.25, 1.0), 0x2a1a2a] as Part),
        ...[-0.2, 0, 0.2].map(x => [T(cone(0.07, 0.28, 5), x, 1.9, 0.6), gold] as Part),
        ...[-1, 1].flatMap(s => [[T(RY(RZ(S(sph(0.6, 10), 1.3, 0.08, 0.6), s * 0.5), s * 0.4), s * 0.75, 1.85, -0.1), wing] as Part, [T(RY(RZ(S(sph(0.5, 10), 1.2, 0.08, 0.5), s * 0.2), s * 0.7), s * 0.65, 1.6, -0.5), wing] as Part]),
        ...legs,
      ]);
    }
    case 'rift_lord': case 'void_herald': { // horned warlord of the rift / hooded void wraith
      const herald = type === 'void_herald', robe = color, d = dark(color, 0.55), glow = herald ? 0x9a6aff : 0xff4a8a, bone = 0xe8dcc0;
      const prof = [[0, 0.05], [0.85, 0.08], [0.6, 0.7], [0.55, 1.3], [0.7, 1.75], [0.35, 2.0], [0, 2.02]].map(([x, y]) => new THREE.Vector2(x, y));
      const p: Part[] = [
        [new THREE.LatheGeometry(prof, 12), robe],
        [T(cyl(0.58, 0.58, 0.12, 12), 0, 1.25, 0), d],
        [T(new THREE.OctahedronGeometry(0.26, 0), 0, 1.5, 0.55), glow],
        [T(sph(0.42, 12), 0, 2.25, 0.05), herald ? 0x1a0a2a : d],
        ...eyes(0.15, 2.28, 0.4, 0.075, glow),
        ...arms(0.92, 1.6, s => [[T(cap(0.16, 0.5, 8), 0, -0.3, 0.05), d], [T(sph(0.18, 8), 0, -0.7, 0.1), herald ? glow : bone]]),
        ...[-1, 1].map(s => [T(RZ(cone(0.32, 0.5, 6), s * -0.5), s * 0.72, 1.95, 0), d] as Part),
      ];
      if (herald) {
        p.push([T(S(new THREE.SphereGeometry(0.55, 12, 8, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8, 0, Math.PI * 0.7), 1, 1.15, 1), 0, 2.25, 0), robe]);
        p.push([T(RX(new THREE.TorusGeometry(0.9, 0.04, 5, 24), Math.PI / 2), 0, 1.0, 0), glow], [T(RX(new THREE.TorusGeometry(0.62, 0.03, 5, 20), Math.PI / 2 + 0.3), 0, 2.7, 0), glow]);
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.push([T(RZ(cone(0.08, 0.9 - i * 0.15, 5), s * (-1.0 - i * 0.3)), s * (0.75 + i * 0.12), 2.2 - i * 0.1, -0.45), d]);
      } else {
        for (const s of [-1, 1]) p.push([T(RZ(cone(0.12, 0.8, 6), s * -0.55), s * 0.4, 2.75, 0), bone], [T(RZ(cone(0.08, 0.35, 5), s * -1.3), s * 0.75, 2.95, 0), bone]);
        for (let i = 0; i < 3; i++) p.push([T(RY(new THREE.OctahedronGeometry(0.18, 0), i), Math.cos(i * 2.1) * 1.25, 2.4 + (i % 2) * 0.3, Math.sin(i * 2.1) * 1.25), glow]);
        p.push([T(new THREE.BoxGeometry(0.08, 0.9, 0.04), 0, 0.7, 0.72), glow]);
      }
      return merge(p);
    }
    case 'frost_titan': { // crystalline ice giant with icicle crown and frozen clubs
      const ice = color, deep = 0x5a9ac8, snow = 0xf0faff;
      return merge([
        [T(S(new THREE.IcosahedronGeometry(0.8, 1), 1.1, 1.05, 0.9), 0, 1.3, 0), ice],
        [T(S(sph(0.55, 12), 1.4, 0.45, 1.1), 0, 1.95, -0.05), snow],
        [T(new THREE.IcosahedronGeometry(0.4, 1), 0, 2.3, 0.2), deep],
        ...eyes(0.15, 2.35, 0.55, 0.07, 0x9ae0ff),
        ...[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => [T(cone(0.08, 0.35 + (i % 2 ? 0.1 : 0.3), 5), x, 2.75, 0.15), snow] as Part),
        ...[0, 1, 2, 3].map(i => [T(RZ(new THREE.OctahedronGeometry(0.28, 0), i), Math.cos(i * 1.6) * 0.65, 1.1 + i * 0.12, Math.sin(i * 1.6) * 0.5 - 0.2), deep] as Part),
        ...arms(1.0, 1.65, s => [[T(cap(0.2, 0.5, 8), 0, -0.3, 0.05), deep], [T(new THREE.OctahedronGeometry(0.4, 0), 0, -0.85, 0.2), ice], [T(cone(0.12, 0.45, 5), s * 0.2, -0.85, 0.55).rotateX(0), snow]]),
        ...[-1, 1].map(s => [T(cap(0.24, 0.25, 8), s * 0.42, 0.32, 0), deep] as Part),
        ...[-1, 1].map(s => [T(S(sph(0.28, 8), 1, 0.5, 1.3), s * 0.42, 0.08, 0.08), snow] as Part),
      ]);
    }
    default: return null;
  }
}

/** Summons by kind (core SUMMON_TYPES); null = caller's own model. */
export function summonGeo(kind: string): THREE.BufferGeometry | null {
  switch (kind) {
    case 'skeleton': {
      const bone = 0xeae4d2, d = 0x2a2a2a;
      return merge([
        [T(S(sph(0.36, 12), 1, 0.95, 1), 0, 1.75, 0), bone], [T(S(sph(0.22, 10), 1, 0.6, 1), 0, 1.5, 0.08), bone],
        ...eyes(0.13, 1.76, 0.3, 0.085, d), [T(new THREE.BoxGeometry(0.16, 0.04, 0.05), 0, 1.5, 0.3), d],
        [T(cyl(0.04, 0.04, 0.6, 5), 0, 1.0, 0), bone], [T(RZ(cyl(0.045, 0.045, 1.5, 5), Math.PI / 2), 0, 1.35, 0), bone],
        ...[0, 1, 2].map(i => [T(S(new THREE.TorusGeometry(0.22 - i * 0.03, 0.035, 4, 12), 1, 1, 0.8).rotateX(Math.PI / 2), 0, 1.2 - i * 0.13, 0), bone] as Part),
        [T(S(sph(0.2, 8), 1.2, 0.5, 0.8), 0, 0.7, 0), bone],
        ...arms(0.75, 1.35, s => [[T(cap(0.05, 0.45, 5), 0, -0.3, 0), bone], [T(sph(0.08, 6), 0, -0.6, 0), bone],
          ...(s > 0 ? [[T(new THREE.BoxGeometry(0.07, 0.05, 0.75), 0, -0.6, 0.4), 0x9a8a7a] as Part] : [[T(RZ(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 10), Math.PI / 2), -0.06, -0.55, 0.12), 0x6a4a2a] as Part])]),
        ...[-1, 1].map(s => [T(cap(0.055, 0.42, 5), s * 0.15, 0.3, 0), bone] as Part),
        ...[-1, 1].map(s => [T(S(sph(0.09, 6), 1, 0.5, 1.5), s * 0.15, 0.04, 0.05), bone] as Part),
      ]);
    }
    case 'wolf': return quadruped({ fur: 0x9fd8ff, belly: 0xe8f8ff, mane: 0xc8ecff, eye: 0x2a8aff, ears: 'point', glow: 0xe0f8ff });
    case 'beast': return quadruped({ fur: 0x8a5a3a, belly: 0xc89a6a, mane: 0x6a4028, eye: 0x1a1410, ears: 'round', big: 1.15 });
    case 'golem': { // engineer's clockwork golem
      const iron = 0x8a8f9a, d = 0x4a4f5a, brass = 0xd8a040, eye = 0xff8a3a;
      return merge([
        [T(new THREE.BoxGeometry(1.05, 0.9, 0.75), 0, 1.2, 0), iron], [T(new THREE.BoxGeometry(1.1, 0.12, 0.8), 0, 1.2, 0), brass],
        [T(RX(cyl(0.22, 0.22, 0.1, 12), Math.PI / 2), 0, 1.3, 0.4), brass], [T(RX(cyl(0.12, 0.12, 0.12, 10), Math.PI / 2), 0, 1.3, 0.44), eye],
        [T(new THREE.BoxGeometry(0.5, 0.4, 0.45), 0, 1.85, 0.05), d], [T(new THREE.BoxGeometry(0.36, 0.08, 0.05), 0, 1.88, 0.29), eye],
        [T(cyl(0.03, 0.03, 0.35, 5), 0.15, 2.2, -0.05), d], [T(sph(0.06, 6), 0.15, 2.4, -0.05), eye],
        [T(RX(cyl(0.12, 0.15, 0.3, 8), 0), -0.3, 1.8, -0.4), d],
        ...arms(0.82, 1.55, () => [[T(sph(0.2, 8), 0, 0, 0), brass], [T(new THREE.BoxGeometry(0.24, 0.6, 0.24), 0, -0.4, 0.05), d], [T(new THREE.BoxGeometry(0.34, 0.3, 0.34), 0, -0.85, 0.1), iron]]),
        ...[-1, 1].map(s => [T(new THREE.BoxGeometry(0.26, 0.5, 0.3), s * 0.3, 0.3, 0), d] as Part),
        ...[-1, 1].map(s => [T(new THREE.BoxGeometry(0.32, 0.12, 0.45), s * 0.3, 0.06, 0.06), iron] as Part),
      ]);
    }
    case 'treant': { // walking tree with a bark face and leafy crown
      const bark = 0x7a5a32, d = 0x5a3e22, leaf = 0x3f9a3f, leaf2 = 0x6ac04a;
      return merge([
        [T(cyl(0.42, 0.55, 1.4, 9), 0, 1.15, 0), bark],
        ...eyes(0.15, 1.5, 0.45, 0.07, 0xffe066), [T(S(sph(0.12, 8), 1.4, 0.6, 0.5), 0, 1.2, 0.46), 0x2a1a0a],
        ...[[0, 2.25, 0, 0.7], [-0.45, 2.0, 0.1, 0.45], [0.45, 2.05, -0.05, 0.5], [0.1, 2.0, -0.4, 0.45]].map(([x, y, z, r], i) => [T(new THREE.IcosahedronGeometry(r, 1), x, y, z), i % 2 ? leaf2 : leaf] as Part),
        ...arms(0.8, 1.5, s => [[T(RZ(cap(0.1, 0.6, 6), s * 0.3), 0, -0.3, 0.05), d], [T(new THREE.IcosahedronGeometry(0.2, 0), s * -0.1, -0.7, 0.1), leaf]]),
        ...[-1, 1].map(s => [T(cap(0.16, 0.3, 6), s * 0.3, 0.32, 0), d] as Part),
        ...[-1, 1].flatMap(s => [-0.15, 0.15].map(z => [T(RX(cone(0.07, 0.3, 5), Math.PI / 2 + Math.sign(z) * 0.4), s * 0.3, 0.06, z * 1.8), d] as Part)),
      ]);
    }
    case 'turret': {
      const stone = 0x8a8478, iron = 0x5a5f6a, brass = 0xd8a040;
      return merge([
        [T(cyl(0.7, 0.85, 0.45, 10), 0, 0.22, 0), stone], [T(cyl(0.72, 0.72, 0.08, 10), 0, 0.46, 0), brass],
        [T(cyl(0.4, 0.5, 0.45, 10), 0, 0.72, 0), iron],
        [T(S(sph(0.45, 12), 1, 0.75, 1), 0, 1.05, 0), iron], [T(RX(new THREE.TorusGeometry(0.45, 0.04, 5, 16), Math.PI / 2), 0, 1.0, 0), brass],
        [T(RX(cyl(0.11, 0.14, 1.0, 10), Math.PI / 2), 0, 1.08, 0.7), 0x3a3a3a], [T(RX(cyl(0.16, 0.16, 0.12, 10), Math.PI / 2), 0, 1.08, 1.18), brass],
        [T(new THREE.BoxGeometry(0.3, 0.25, 0.3), 0.45, 1.0, -0.25), 0x7a5a32], [T(sph(0.07, 6), 0, 1.4, -0.1), 0xff5a2a],
      ]);
    }
    default: return null;
  }
}
