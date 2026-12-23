// Stylized "chibi" character kit: big round head with a face, shaped torso, belt, pauldrons, cape,
// capsule limbs with hands and boots, detailed weapons. All original procedural designs.
// Parts are merged per rigid group with baked vertex colours (one draw call per group / per instanced type).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Part = [THREE.BufferGeometry, number];
function paint(g: THREE.BufferGeometry, color: number) {
  const geo = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k);
  return geo;
}
export function merge(parts: Part[]): THREE.BufferGeometry {
  // Keep each primitive's own normals: spheres and capsules stay round (recomputing on split triangles made
  // every head and body look faceted); boxes keep their crisp edges.
  return mergeGeometries(parts.map(([geo, col]) => paint(geo, col)))!;
}
const T = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const S = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.scale(x, y, z);
const RX = (g: THREE.BufferGeometry, a: number) => g.rotateX(a);
const RY = (g: THREE.BufferGeometry, a: number) => g.rotateY(a);
const RZ = (g: THREE.BufferGeometry, a: number) => g.rotateZ(a);
const sph = (r: number, q: number) => new THREE.SphereGeometry(r, q, Math.max(6, Math.round(q * 0.75)));
const cap = (r: number, len: number, q: number) => new THREE.CapsuleGeometry(r, len, 3, q);
const cyl = (a: number, b: number, h: number, q: number, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(a, b, h, q, hs, open, t0, tl);
const hoodG = (r: number, q: number) => new THREE.SphereGeometry(r, q, Math.max(5, Math.round(q * 0.5)), Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.66);
const dome = (r: number, q: number, k = 0.5) => new THREE.SphereGeometry(r, q, Math.max(4, Math.round(q * 0.4)), 0, Math.PI * 2, 0, Math.PI * k);

export interface Look {
  skin: number; body: number; trim: number; accent: number; hair: number; boots?: number;
  head: 'helmet' | 'hood' | 'wizard' | 'horned' | 'crest' | 'band' | 'goggles' | 'antlers' | 'tall' | 'hair' | 'skullhood' | 'bandana';
  weapon: 'sword' | 'bow' | 'staff' | 'daggers' | 'hammer' | 'scythe' | 'axes' | 'wrench' | 'spear' | 'hourglass' | 'anchor' | 'none';
  offhand?: 'shield' | 'kite' | 'dagger' | 'axe' | 'none';
  cape?: number; pauldron?: number; beard?: number; robe?: boolean; back?: 'quiver' | 'pack'; eye?: number;
  /** Optional details (hero looks follow the owner's portraits). */
  fringe?: boolean; long?: boolean; braid?: boolean; elf?: boolean; fur?: number; helm?: number; horn?: number; brim?: number;
  shield?: number; emblem?: number; metal?: number; hem?: number; apron?: number; sleeves?: boolean; pet?: 'drake'; feather?: number;
}

/** Face, hair and headgear on a head centred at (0, hy, 0). q = sphere quality. */
function headParts(L: Look, hy: number, q: number, big = 0.46): Part[] {
  const p: Part[] = [[T(sph(big, q), 0, hy, 0), L.skin]];
  const eye = Math.max(6, q - 6), ez = big * 0.86;
  for (const s of [-1, 1]) {
    // Big anime-style eyes: white, coloured iris, dark pupil, two highlights.
    p.push([T(S(sph(0.085, eye), 1, 1.3, 0.5), s * 0.16, hy + 0.02, ez - 0.01), 0xf8f4ee]);
    p.push([T(S(sph(0.066, eye), 1, 1.28, 0.5), s * 0.16, hy + 0.01, ez + 0.01), L.eye ?? 0x4a7ab0]);
    p.push([T(S(sph(0.038, eye), 1, 1.25, 0.5), s * 0.16, hy + 0.005, ez + 0.025), 0x120c08]);
    p.push([T(sph(0.022, 6), s * 0.16 + 0.03, hy + 0.06, ez + 0.045), 0xffffff], [T(sph(0.011, 5), s * 0.16 - 0.025, hy - 0.035, ez + 0.045), 0xffffff]);
    p.push([T(RZ(new THREE.BoxGeometry(0.15, 0.035, 0.04), s * -0.18), s * 0.16, hy + 0.15, ez - 0.02), L.hair]);
  }
  p.push([T(sph(0.05, 6), 0, hy - 0.06, big * 0.95), new THREE.Color(L.skin).multiplyScalar(0.9).getHex()]);
  for (const s of [-1, 1]) p.push(L.elf ? [T(RZ(S(new THREE.ConeGeometry(0.08, 0.34, 6), 1, 1, 0.45), s * -1.05), s * (big + 0.1), hy + 0.06, 0.0), new THREE.Color(L.skin).multiplyScalar(0.94).getHex()]
    : [T(S(sph(0.09, 8), 0.6, 1, 0.8), s * big * 0.98, hy - 0.02, 0.02), new THREE.Color(L.skin).multiplyScalar(0.94).getHex()]); // ears
  p.push([T(new THREE.TorusGeometry(0.06, 0.014, 4, 10, Math.PI).rotateZ(Math.PI), 0, hy - 0.13, ez - 0.02), 0x7a2a2a]); // smile
  for (const s of [-1, 1]) p.push([T(S(sph(0.06, 8), 1, 0.6, 0.4), s * 0.25, hy - 0.07, ez - 0.05), 0xf08a80]); // rosy cheeks
  if (L.beard) p.push([T(S(sph(0.3, q - 2), 1, 0.8, 0.7), 0, hy - 0.28, big * 0.45), L.beard]);
  const hairCap: Part = [T(dome(big * 1.04, q, 0.52), 0, hy + 0.02, -0.02), L.hair];
  if (L.fringe) for (let i = -2; i <= 2; i++) { // bangs framing the face under a hood or helmet
    const x = i * 0.12, y = 0.33 - Math.abs(i) * 0.05, z = Math.sqrt(Math.max(0.01, (big * 1.02) ** 2 - x * x - y * y));
    p.push([T(RZ(S(sph(0.1, 8), 1.05, 0.5, 0.45), -i * 0.3), x, hy + y, z - 0.035), L.hair]);
  }
  if (L.long) { // hair falling past the shoulders, with side locks
    p.push([T(S(sph(big, q - 2), 1.08, 1.32, 0.72), 0, hy - 0.32, -0.2), L.hair]);
    for (const s of [-1, 1]) p.push([T(RZ(S(cap(0.085, 0.4, 8), 1, 1, 0.8), s * 0.1), s * 0.45, hy - 0.34, -0.06), L.hair]);
  }
  if (L.braid) { const c = new THREE.Color(L.hair).multiplyScalar(0.85).getHex(); for (let i = 0; i < 4; i++) p.push([T(sph(0.1 - i * 0.012, 8), 0.3 + i * 0.03, hy - 0.4 - i * 0.17, 0.2 - i * 0.02), i % 2 ? c : L.hair]); }
  const helm = L.helm ?? L.trim, gold = 0xe0b850;
  switch (L.head) {
    case 'helmet': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), helm], [T(new THREE.TorusGeometry(big * 1.08, 0.04, 5, q).rotateX(Math.PI / 2), 0, hy + 0.04, 0), new THREE.Color(helm).multiplyScalar(0.8).getHex()], [T(new THREE.BoxGeometry(0.06, 0.2, 0.06), 0, hy + 0.36, big * 0.98), new THREE.Color(helm).multiplyScalar(0.85).getHex()],
      [T(S(sph(0.12, 8), 0.6, 1.6, 1.8), 0, hy + big * 1.15, -0.05), L.accent]); break;
    case 'crest': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), L.helm ?? L.accent], [T(RX(new THREE.ConeGeometry(0.09, 0.5, 6), -0.3), 0, hy + big * 1.2, -0.1), L.trim]);
      if (L.helm !== undefined) for (const s of [-1, 1]) p.push([T(RZ(S(new THREE.ConeGeometry(0.12, 0.42, 4), 1, 1, 0.25), s * -1.1), s * 0.5, hy + 0.3, -0.05), L.trim], [T(S(new THREE.OctahedronGeometry(0.08, 0), 1, 1.3, 0.6), 0, hy + 0.34, big * 0.96), L.accent]); break; // wings + gem
    case 'horned': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), helm], [T(new THREE.TorusGeometry(big * 1.08, 0.045, 5, q).rotateX(Math.PI / 2), 0, hy + 0.04, 0), gold]);
      for (const s of [-1, 1]) p.push([T(RZ(new THREE.ConeGeometry(0.1, 0.32, 8), s * -1.25), s * 0.55, hy + 0.3, 0), L.horn ?? 0xf0e6c8], [T(RZ(new THREE.ConeGeometry(0.065, 0.3, 8), s * -0.25), s * 0.72, hy + 0.52, 0), L.horn ?? 0xf0e6c8]); break;
    case 'hood': case 'skullhood': p.push([T(S(hoodG(big * 1.18, q), 1, 1.08, 1.05), 0, hy - 0.02, -0.04), L.trim], [T(dome(big * 1.04, q, 0.3), 0, hy + 0.04, 0), L.trim],
      [T(S(cyl(big * 0.95, big * 1.15, 0.5, q), 1, 1, 0.8), 0, hy - 0.42, -0.12), L.trim]);
      if (L.head === 'skullhood') p.push([T(S(sph(0.12, 8), 1, 0.9, 0.8), 0, hy + big * 0.98, 0.18), 0xe8e2d0]); break;
    case 'wizard': p.push(hairCap, [T(new THREE.TorusGeometry(big * 1.0, 0.06, 6, q).rotateX(Math.PI / 2), 0, hy + 0.3, 0), L.brim !== undefined ? gold : helm],
      [T(RX(new THREE.ConeGeometry(big * 0.95, 1.1, q), -0.15), 0, hy + 0.82, -0.08), helm], [T(sph(0.08, 6), 0, hy + 0.6, big * 0.75), L.accent]);
      if (L.brim !== undefined) p.push([T(cyl(big * 1.75, big * 1.8, 0.04, q), 0, hy + 0.27, 0), L.brim]); break;
    case 'band': p.push(hairCap, [T(new THREE.TorusGeometry(big * 1.0, 0.05, 6, q).rotateX(Math.PI / 2), 0, hy + 0.18, 0), L.trim]);
      for (const s of [-1, 0, 1]) p.push([T(RZ(S(sph(0.08, 6), 0.4, 2.2, 0.4), s * 0.3), s * 0.18 + 0.25, hy + big + 0.12, -0.2), L.feather ?? L.accent]);
      p.push([T(S(new THREE.OctahedronGeometry(0.06, 0), 1, 1.3, 0.6), 0, hy + 0.19, big * 1.0), L.accent]); break;
    case 'goggles': p.push(hairCap, [T(cyl(big * 1.02, big * 1.04, 0.14, q), 0, hy + 0.26, 0), L.trim]);
      for (const s of [-1, 1]) p.push([T(RX(cyl(0.1, 0.1, 0.08, 10), Math.PI / 2), s * 0.15, hy + 0.3, big * 0.9), L.accent]); break;
    case 'antlers': p.push(hairCap, [T(new THREE.TorusGeometry(big * 1.0, 0.035, 5, q).rotateX(Math.PI / 2), 0, hy + 0.2, 0), L.accent]);
      for (const s of [-1, 1]) { p.push([T(RZ(cyl(0.035, 0.05, 0.55, 5), s * -0.5), s * 0.3, hy + 0.65, -0.05), 0x8a6a3a], [T(RZ(cyl(0.03, 0.04, 0.3, 5), s * 0.4), s * 0.44, hy + 0.82, -0.05), 0x8a6a3a]); } break;
    case 'bandana': p.push([T(dome(big * 1.06, q, 0.42), 0, hy + 0.05, 0), L.accent], [T(new THREE.TorusGeometry(big * 0.98, 0.045, 6, q).rotateX(Math.PI / 2), 0, hy + 0.12, 0), L.accent],
      [T(RX(S(new THREE.ConeGeometry(0.1, 0.32, 5), 1, 1, 0.5), -2.2), 0.08, hy + 0.08, -big * 1.0), L.accent], [T(RX(S(new THREE.ConeGeometry(0.08, 0.28, 5), 1, 1, 0.5), -2.5), -0.06, hy + 0.04, -big * 1.0), L.accent]); break;
    case 'tall': p.push(hairCap, [T(cyl(big * 0.82, big * 0.72, 0.7, q), 0, hy + 0.7, 0), helm], [T(cyl(big * 0.74, big * 0.74, 0.12, q), 0, hy + 0.46, 0), gold]);
      if (L.brim !== undefined) p.push([T(cyl(big * 1.55, big * 1.6, 0.05, q), 0, hy + 0.36, 0), L.brim], [T(RX(cyl(0.13, 0.13, 0.04, 12), Math.PI / 2), 0, hy + 0.72, big * 0.8), gold], [T(RX(cyl(0.1, 0.1, 0.045, 12), Math.PI / 2), 0, hy + 0.72, big * 0.81), 0xf4ecd8]);
      else p.push([T(new THREE.TorusGeometry(big * 0.9, 0.05, 6, q).rotateX(Math.PI / 2), 0, hy + 0.36, 0), L.accent]); break;
    default: p.push(hairCap, [T(S(sph(big * 0.55, q - 2), 1.6, 0.8, 1), 0, hy + 0.14, -big * 0.55), L.hair]);
  }
  return p;
}
/** Torso, belt, pauldrons, cape, back item. */
function torsoParts(L: Look, q: number): Part[] {
  const prof = [[0.0, 0.6], [0.36, 0.62], [0.32, 0.85], [0.38, 1.15], [0.42, 1.4], [0.3, 1.55], [0.0, 1.58]].map(([x, y]) => new THREE.Vector2(x, y));
  if (L.robe) { prof[0] = new THREE.Vector2(0, 0.08); prof[1] = new THREE.Vector2(0.55, 0.1); }
  const p: Part[] = [[new THREE.LatheGeometry(prof, q), L.body]];
  p.push([T(cyl(0.37, 0.37, 0.1, q), 0, 0.86, 0), L.trim], [T(new THREE.BoxGeometry(0.14, 0.12, 0.06), 0, 0.86, 0.36), L.accent]);
  p.push([T(new THREE.BoxGeometry(0.16, 0.18, 0.1), 0.3, 0.8, 0.22).rotateY(-0.5), 0x6a4a2a], [T(new THREE.BoxGeometry(0.17, 0.05, 0.11), 0.3, 0.88, 0.22).rotateY(-0.5), 0x8a6a3a]); // belt pouch
  // Tabard: a flat front panel with a small emblem, a collar and shoulder seam (no more round chest blob).
  const tab = new THREE.CylinderGeometry(0.17, 0.25, 0.5, 4, 1).rotateY(Math.PI / 4); tab.scale(1, 1, 0.18);
  p.push([T(tab, 0, 1.12, 0.34), L.trim], [T(RX(S(new THREE.OctahedronGeometry(0.07, 0), 1, 1.2, 0.5), 0), 0, 1.2, 0.39), L.accent]);
  if (L.fur !== undefined) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.push([T(sph(0.12, 7), Math.sin(a) * 0.32, 1.52 + (i % 2) * 0.03, Math.cos(a) * 0.3), L.fur]); } }
  else p.push([T(new THREE.TorusGeometry(0.27, 0.045, 6, q).rotateX(Math.PI / 2), 0, 1.53, 0), L.trim]); // collar
  if (L.robe) p.push([T(new THREE.TorusGeometry(0.545, 0.035, 5, q).rotateX(Math.PI / 2), 0, 0.14, 0), L.hem ?? L.trim], [T(S(new THREE.BoxGeometry(0.14, 0.72, 0.04), 1, 1, 1), 0, 0.5, 0.47).rotateX(0), L.hem ?? L.trim]);
  if (L.apron !== undefined) p.push([T(RX(new THREE.BoxGeometry(0.46, 0.6, 0.05), -0.08), 0, 0.68, 0.38), L.apron], [T(new THREE.BoxGeometry(0.22, 0.14, 0.04), 0, 0.62, 0.42), new THREE.Color(L.apron).multiplyScalar(0.75).getHex()]);
  if (L.pet === 'drake') { const g = 0x3a9a4a, w = 0xd85a2a, X = -0.66, Y = -0.12; // little dragon perched on the left shoulder
    p.push([T(S(sph(0.13, 8), 0.9, 0.85, 1.3), X, Y + 1.72, 0), g], [T(sph(0.09, 8), X, Y + 1.86, 0.16), g], [T(RX(new THREE.ConeGeometry(0.03, 0.12, 4), -0.6), X - 0.04, Y + 1.95, 0.12), 0xe8dcc0], [T(RX(new THREE.ConeGeometry(0.03, 0.12, 4), -0.6), X + 0.04, Y + 1.95, 0.12), 0xe8dcc0],
      [T(RX(new THREE.ConeGeometry(0.06, 0.4, 5), -2.2), X, Y + 1.62, -0.26), g], [T(sph(0.02, 5), X - 0.04, Y + 1.88, 0.24), 0xffd040], [T(sph(0.02, 5), X + 0.04, Y + 1.88, 0.24), 0xffd040]);
    for (const k of [-1, 1]) p.push([T(RZ(S(new THREE.ConeGeometry(0.2, 0.44, 3), 1, 1, 0.2), k * -1.0), X + k * 0.22, Y + 1.86, -0.05), w]); }
  if (!L.robe) p.push([T(new THREE.TorusGeometry(0.36, 0.03, 5, q).rotateX(Math.PI / 2), 0, 0.98, 0), new THREE.Color(L.body).multiplyScalar(0.72).getHex()]); // hem
  if (L.pauldron !== undefined) for (const s of [-1, 1]) p.push([T(S(sph(0.2, q - 2), 1.15, 0.8, 1.05), s * 0.42, 1.5, 0), L.pauldron]);
  if (L.cape !== undefined) p.push([T(RY(new THREE.CylinderGeometry(0.48, 0.62, 1.15, q, 1, true, Math.PI * 0.62, Math.PI * 0.76), 0), 0, 1.0, -0.04), L.cape]);
  if (L.back === 'quiver') p.push([T(RX(cyl(0.12, 0.1, 0.75, 8), 0.35), 0.18, 1.25, -0.4), 0x6a4a2a], ...[0, 1, 2].map(i => [T(RX(cyl(0.015, 0.015, 0.4, 4), 0.35), 0.12 + i * 0.05, 1.7, -0.5), 0xf0e6c8] as Part));
  if (L.back === 'pack') p.push([T(new THREE.BoxGeometry(0.5, 0.55, 0.28), 0, 1.15, -0.42), 0x7a5a32], [T(RX(cyl(0.08, 0.08, 0.5, 8), Math.PI / 2), 0.15, 1.5, -0.42), L.accent]);
  return p;
}
function weaponParts(w: Look['weapon'], L: Look): Part[] {
  const steel = 0xe4ebf2, wood = 0x7a5432, gold = 0xf2c14e;
  switch (w) {
    case 'sword': return [[T(new THREE.BoxGeometry(0.09, 0.05, 1.15), 0, -0.6, 0.72), steel], [T(new THREE.BoxGeometry(0.4, 0.07, 0.08), 0, -0.6, 0.15), gold], [T(cyl(0.035, 0.035, 0.22, 6), 0, -0.6, 0.02).rotateX(Math.PI / 2), wood], [T(sph(0.06, 8), 0, -0.6, -0.12), gold]];
    case 'bow': return [[T(RY(new THREE.TorusGeometry(0.62, 0.035, 5, 16, Math.PI * 0.9), Math.PI / 2), 0, -0.55, 0.15).rotateX(0), wood], [T(cyl(0.008, 0.008, 1.15, 3), 0, -0.55, 0.05), 0xffffff]];
    case 'staff': case 'hourglass': return [[T(cyl(0.035, 0.045, 2.0, 7), 0, -0.4, 0.15), w === 'hourglass' ? gold : wood], [T(new THREE.TorusGeometry(0.13, 0.025, 5, 12), 0, 0.62, 0.15), gold],
      w === 'hourglass' ? [T(RX(cyl(0.0, 0.12, 0.18, 8), Math.PI), 0, 0.74, 0.15), 0x9ae0ff] as Part : [T(new THREE.OctahedronGeometry(0.17, 0), 0, 0.68, 0.15), L.accent] as Part,
      ...(w === 'hourglass' ? [[T(cyl(0.0, 0.12, 0.18, 8), 0, 0.58, 0.15), 0x9ae0ff] as Part] : [])];
    case 'daggers': return [[T(new THREE.BoxGeometry(0.05, 0.03, 0.55), 0, -0.6, 0.35), steel], [T(new THREE.BoxGeometry(0.2, 0.05, 0.05), 0, -0.6, 0.07), 0x3a2a4a]];
    case 'hammer': return [[T(cyl(0.035, 0.035, 1.1, 6), 0, -0.5, 0.3), wood], [T(new THREE.BoxGeometry(0.42, 0.28, 0.28), 0, 0.08, 0.3), L.metal ?? steel], [T(new THREE.BoxGeometry(0.44, 0.08, 0.3), 0, 0.08, 0.3), L.metal !== undefined ? L.accent : gold]];
    case 'scythe': return [[T(cyl(0.035, 0.035, 2.1, 6), 0, -0.4, 0.15), 0x2a2a2a], [T(RZ(S(new THREE.ConeGeometry(0.12, 0.9, 4), 0.4, 1, 1), Math.PI / 2), -0.35, 0.6, 0.15), 0xc8d0c8]];
    case 'axes': return [[T(RX(cyl(0.035, 0.035, 0.85, 6), Math.PI / 2), 0, -0.62, 0.38), wood], [T(RZ(cyl(0.24, 0.24, 0.05, 12, 1, false, 0, Math.PI), Math.PI / 2), 0, -0.6, 0.72), steel]];
    case 'wrench': return [[T(new THREE.BoxGeometry(0.08, 0.08, 0.8), 0, -0.62, 0.32), steel], [T(new THREE.TorusGeometry(0.13, 0.05, 5, 10, Math.PI * 1.5), 0, -0.62, 0.75), steel]];
    case 'anchor': { const iron = 0x5a6068; const links: Part[] = [];
      for (let i = 0; i < 4; i++) links.push([T(RX(new THREE.TorusGeometry(0.06, 0.02, 4, 8), i % 2 ? Math.PI / 2 : 0), 0, -0.2 - i * 0.12, 0.12), iron]);
      return [...links, [T(cyl(0.05, 0.05, 0.75, 6), 0, -0.95, 0.12), iron], [T(new THREE.TorusGeometry(0.08, 0.025, 4, 10), 0, -0.55, 0.12), iron],
        [T(RX(new THREE.TorusGeometry(0.36, 0.05, 5, 14, Math.PI), Math.PI), 0, -1.12, 0.12), iron], [T(new THREE.BoxGeometry(0.4, 0.05, 0.05), 0, -0.68, 0.12), iron],
        ...[-1, 1].map(k => [T(RZ(new THREE.ConeGeometry(0.07, 0.18, 4), k * 2.3), k * 0.36, -1.08, 0.12), iron] as Part)]; }
    case 'spear': return [[T(cyl(0.03, 0.03, 2.2, 6), 0, -0.3, 0.2), wood], [T(new THREE.ConeGeometry(0.08, 0.35, 6), 0, 0.95, 0.2), steel], [T(new THREE.TorusGeometry(0.05, 0.02, 4, 8).rotateX(Math.PI / 2), 0, 0.75, 0.2), L.accent]];
    default: return [];
  }
}
function offhandParts(o: Look['offhand'], L: Look): Part[] {
  switch (o) {
    case 'shield': return [[T(RZ(cyl(0.42, 0.42, 0.07, 18), Math.PI / 2), -0.12, -0.52, 0.12), L.shield ?? L.trim], [T(RZ(new THREE.TorusGeometry(0.42, 0.04, 5, 18).rotateY(Math.PI / 2), 0), -0.16, -0.52, 0.12), 0xf2c14e],
      L.emblem !== undefined ? [T(S(new THREE.OctahedronGeometry(0.15, 0), 0.4, 1.3, 1), -0.18, -0.52, 0.12), L.emblem] : [T(sph(0.09, 8), -0.18, -0.52, 0.12), 0xf2c14e]];
    case 'kite': return [[T(S(RZ(cyl(0.4, 0.4, 0.07, 3), Math.PI / 2), 1, 1.4, 1), -0.12, -0.55, 0.12), L.shield ?? L.accent], [T(new THREE.BoxGeometry(0.05, 0.5, 0.08), -0.17, -0.52, 0.12), L.emblem ?? L.trim], [T(new THREE.BoxGeometry(0.05, 0.08, 0.3), -0.17, -0.42, 0.12), L.emblem ?? L.trim]];
    case 'dagger': return weaponParts('daggers', L);
    case 'axe': return weaponParts('axes', L);
    default: return [];
  }
}
function armParts(L: Look, q: number, extra: Part[]): Part[] {
  const sl: Part[] = L.sleeves ? [[T(cyl(0.13, 0.22, 0.24, q, 1, true), 0, -0.47, 0), L.body], [T(new THREE.TorusGeometry(0.215, 0.025, 5, q).rotateX(Math.PI / 2), 0, -0.59, 0), L.hem ?? L.trim]] : [[T(new THREE.TorusGeometry(0.115, 0.035, 6, q).rotateX(Math.PI / 2), 0, -0.5, 0), L.trim]];
  return [[T(cap(0.11, 0.42, q), 0, -0.32, 0), L.body], ...sl, [T(sph(0.12, q - 2), 0, -0.62, 0.02), L.skin], ...extra]; // sleeve, cuff, hand
}
function legParts(L: Look, q: number): Part[] {
  const boot = L.boots ?? 0x4a3020;
  return [[T(cap(0.13, 0.28, q), 0, -0.25, 0), new THREE.Color(L.body).multiplyScalar(0.6).getHex()], [T(cyl(0.15, 0.14, 0.2, q), 0, -0.47, 0.01), boot], [T(new THREE.TorusGeometry(0.15, 0.03, 5, q).rotateX(Math.PI / 2), 0, -0.38, 0.01), new THREE.Color(boot).multiplyScalar(1.35).getHex()], [T(S(sph(0.15, q - 2), 1, 0.7, 1.45), 0, -0.6, 0.06), boot]];
}

export interface Rig { root: THREE.Group; legL: THREE.Object3D; legR: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; mats: THREE.Material[] }
export function buildRig(L: Look, makeMat: () => THREE.Material, q = 14): Rig {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(merge([...torsoParts(L, q), ...headParts(L, 2.02, q)]), makeMat()));
  const limb = (x: number, y: number, parts: Part[]) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(new THREE.Mesh(merge(parts), makeMat())); root.add(g); return g; };
  const armR = limb(0.52, 1.45, armParts(L, q - 4, weaponParts(L.weapon, L)));
  const armL = limb(-0.52, 1.45, armParts(L, q - 4, offhandParts(L.offhand, L)));
  const legR = limb(0.2, 0.62, legParts(L, q - 4)), legL = limb(-0.2, 0.62, legParts(L, q - 4));
  const mats: THREE.Material[] = [];
  root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) mats.push(m); });
  return { root, legL, legR, armL, armR, mats };
}
/** One merged geometry of a whole character (for instanced units: enemies, clones). Legs end below y = 0.56
 *  so the walk shader moves them; arms hang outside |x| > 0.72 at chest height so they swing. */
export function buildMerged(L: Look, q = 10): THREE.BufferGeometry {
  const arm = (s: number, extra: Part[]) => armParts(L, q - 2, extra).map(([g, c]) => [T(g, s * 0.84, 1.45, 0), c] as Part);
  const leg = (s: number) => legParts(L, q - 2).map(([g, c]) => [T(g, s * 0.22, 0.62, 0), c] as Part);
  return merge([...torsoParts(L, q), ...headParts(L, 2.02, q), ...arm(1, weaponParts(L.weapon, L)), ...arm(-1, offhandParts(L.offhand, L)), ...leg(1), ...leg(-1)]);
}

// Matched to the owner's hand-drawn portraits (assets/heroes).
export const HERO_LOOKS: Record<string, Look> = {
  saira:{eye:0x9edbff,skin:0xe8b58e,body:0x28596a,trim:0xc5bcda,accent:0x8ee6ff,hair:0x33284c,head:'hair',weapon:'sword',offhand:'dagger',cape:0x3f4f9a,pauldron:0xa6bbd3,braid:true,fringe:true,boots:0x28243d,metal:0x9ee5ff},
  alchemist:{eye:0x98d94b,skin:0xe2bd91,body:0x53664d,trim:0xc8ae79,accent:0x9be843,hair:0x463323,head:'goggles',weapon:'staff',back:'pack',apron:0x69573d,boots:0x37342d,sleeves:true,robe:true,hem:0xb59f6e},
  vera: { eye:0xd4a350,skin:0xd39c83,body:0x94492f,trim:0xe0ad64,accent:0xffdc87,hair:0x3b2220,head:'band',weapon:'spear',offhand:'kite',cape:0x5e332c,shield:0x8a3b2e,emblem:0xffdc87,fringe:true },
  sokol: { eye:0x89d2c4,skin:0xd0ac88,body:0x3d5361,trim:0x775647,accent:0xbde4ec,hair:0x261c20,head:'hood',weapon:'bow',back:'quiver',cape:0x293841,boots:0x774c36 },
  niva: { eye:0x81cf72,skin:0xedbf91,body:0x416543,trim:0xd9b065,accent:0xf6e3a3,hair:0x937255,head:'antlers',weapon:'staff',robe:true,hem:0xbeb470,sleeves:true,braid:true,cape:0x214f3a },
  ravna: { eye: 0xa47850, skin: 0xdeadc0, body: 0x602d40, trim: 0xb7c4c9, accent: 0xffad60, hair: 0x31211d, head: 'crest', weapon: 'hammer', offhand: 'kite', cape: 0x632b40, pauldron: 0x9aa8a9, helm: 0x8f9c9e, shield: 0x602d40, emblem: 0xffad60, braid: true, fringe: true, boots: 0x592b26 },
  mirra: { eye: 0x56e6c5, skin: 0xd89573, body: 0x234c47, trim: 0xbc763d, accent: 0x86fce1, hair: 0x382625, head: 'goggles', weapon: 'staff', robe: true, hem: 0xbc763d, sleeves: true, braid: true, cape: 0x153d48, boots: 0x593c30 },
  warrior: { eye: 0x3a6ab0, skin: 0xf1c7a0, body: 0x2f5aa8, trim: 0xc8d0da, accent: 0xd03a2a, hair: 0x7a4a22, head: 'helmet', weapon: 'sword', offhand: 'shield', pauldron: 0xc8d0da, boots: 0x7a4a2a, shield: 0x2a4a9a, emblem: 0xd03a2a, fringe: true },
  archer: { eye: 0x3a8a4a, skin: 0xf1c7a0, body: 0x3f8f4f, trim: 0x2f7a3a, accent: 0xf2c14e, hair: 0xe8c060, head: 'hood', weapon: 'bow', cape: 0x2f7a3a, back: 'quiver', boots: 0x7a5030, fringe: true },
  mage: { eye: 0x6a5ac0, skin: 0xf1c7a0, body: 0x3a4fb8, trim: 0x2c3c9a, accent: 0x8fe0ff, hair: 0xc8c8d4, head: 'wizard', weapon: 'staff', robe: true, brim: 0x2c3c9a, hem: 0xd8b04a, sleeves: true, long: true, fringe: true },
  assassin: { eye: 0x8a2a4a, skin: 0xe8b890, body: 0x3e2c58, trim: 0x52306e, accent: 0xc02a3a, hair: 0x2a1a14, head: 'hood', weapon: 'daggers', offhand: 'dagger', cape: 0x52306e, boots: 0x5a3a2a, fringe: true },
  paladin: { eye: 0x4a8ad0, skin: 0xf1c7a0, body: 0xe0c070, trim: 0xf4ecd0, accent: 0x2a4a9a, hair: 0xf0c860, head: 'crest', weapon: 'hammer', offhand: 'kite', cape: 0x2a3a7a, pauldron: 0xe0b850, helm: 0xe0b850, shield: 0x2a4a9a, emblem: 0xe0b850, long: true, fringe: true, boots: 0xc8a050 },
  necromancer: { eye: 0x5ad87a, skin: 0xd8dcd0, body: 0x22302a, trim: 0x1a221e, accent: 0x7dff9a, hair: 0xd8d8d0, head: 'skullhood', weapon: 'staff', robe: true, pauldron: 0xe8e2d0, hem: 0x5aa06a, sleeves: true, long: true, fringe: true, elf: true },
  berserk: { eye: 0x6a4a2a, skin: 0xf0c098, body: 0xa83a2a, trim: 0xd8a83a, accent: 0xf2c14e, hair: 0xd06a2a, beard: 0xd06a2a, head: 'horned', weapon: 'axes', offhand: 'axe', pauldron: 0x7a5432, fur: 0xe8e0d0, helm: 0xa8aab0, horn: 0xe8dcc0, cape: 0x7a2a1a, boots: 0x5a3a22 },
  shaman: { eye: 0x2a8a8a, skin: 0xd8a070, body: 0x2a9a90, trim: 0xe8d8b0, accent: 0xffc040, hair: 0x3a2214, head: 'band', weapon: 'staff', robe: true, hem: 0xe8d8b0, feather: 0xf4ecd8, long: true, sleeves: true, boots: 0x6a4a2a },
  engineer: { eye: 0x6a5a3a, skin: 0xf1c7a0, body: 0xd8a030, trim: 0x5a3a20, accent: 0x7ac0d0, hair: 0x8a4a20, beard: 0x8a4a20, head: 'goggles', weapon: 'wrench', back: 'pack', boots: 0x3a2a1a, apron: 0x8a5a30, fringe: true },
  druid: { eye: 0x5aa040, skin: 0xf1c7a0, body: 0x4a8a3a, trim: 0x2e5a26, accent: 0x9aff7a, hair: 0xb08a50, head: 'antlers', weapon: 'staff', robe: true, cape: 0x6aa040, hem: 0xd8b04a, long: true, fringe: true, elf: true, sleeves: true },
  huntress: { eye: 0x8a6a2a, skin: 0xe8b890, body: 0x5a3220, trim: 0x9a2a22, accent: 0xd8342a, hair: 0x9a4a2a, head: 'hood', weapon: 'spear', cape: 0x8a2a22, back: 'quiver', boots: 0x6a4024, fringe: true, braid: true },
  lancer: { eye: 0x5a4a2a, skin: 0xf0c098, body: 0xc8882a, trim: 0x8a5a2a, accent: 0xf0e6d0, hair: 0x6a3a1a, head: 'helmet', weapon: 'spear', pauldron: 0xb8782a, helm: 0xa8783a, fur: 0xf0e6d0, boots: 0x6a4024, fringe: true },
  frostwitch: { eye: 0x5ac8f0, skin: 0xf6e4e8, body: 0x8ac8f0, trim: 0xf4f8ff, accent: 0x5ad8ff, hair: 0xf0f4fa, head: 'hair', weapon: 'staff', robe: true, cape: 0x6ab0e0, fur: 0xf8fbff, hem: 0xf8fbff, long: true, fringe: true, sleeves: true },
  stoneguard: { eye: 0xffa030, skin: 0xa09a8e, body: 0x5a5550, trim: 0x8a6a3a, accent: 0xffa030, hair: 0x4a4744, beard: 0x6a6660, head: 'horned', weapon: 'hammer', offhand: 'shield', pauldron: 0x4a4744, boots: 0x3a3836, helm: 0x5a5550, horn: 0xe0b040, shield: 0x5a5048, emblem: 0xffa030, metal: 0xc8c0b0 },
  roma: { eye: 0x3a5a9a, skin: 0xf0c098, body: 0xf0f4fa, trim: 0x23407a, accent: 0xc8322a, hair: 0x1a120c, beard: 0x1a120c, head: 'bandana', weapon: 'anchor', pauldron: 0x23407a, boots: 0x4a3020 },
  lera: { eye: 0x3a9a4a, skin: 0xf3d0b0, body: 0x2a6a3a, trim: 0xd8a83a, accent: 0xe03a2a, hair: 0xc8562a, head: 'hair', weapon: 'staff', robe: true, cape: 0x7a2a1a, hem: 0xd8a83a, long: true, fringe: true, sleeves: true, pet: 'drake', boots: 0x5a3a22 },
  chronist: { eye: 0x4ab8e0, skin: 0xf1c7a0, body: 0x2a3a9a, trim: 0xd8b04a, accent: 0x9ae0ff, hair: 0xe0e0ea, head: 'tall', weapon: 'hourglass', robe: true, helm: 0x6a4a2a, brim: 0x2a9aa0, hem: 0xd8b04a, sleeves: true, fringe: true },
};
export const ENEMY_LOOKS: Record<string, Look> = {
  prism_sentinel:{eye:0xe1ffff,skin:0x7cbdcf,body:0x244f69,trim:0x8bf0ff,accent:0x64d6ee,hair:0x31586c,head:'helmet',weapon:'hammer',offhand:'kite',pauldron:0xa5e8f2,helm:0x60b5d4,shield:0x416a8a,emblem:0x64d6ee},
  mirror_weaver:{eye:0xf5d6ff,skin:0xc09bde,body:0x493147,trim:0xf0cef9,accent:0xd9a4fa,hair:0x735587,head:'antlers',weapon:'staff',robe:true,cape:0x8661a8,hem:0xd9a4fa,sleeves:true,long:true},
  glacier_lancer:{eye:0xc9ffff,skin:0x90bcdb,body:0x233f68,trim:0xb7ecff,accent:0xf2ffff,hair:0xd5e9ed,head:'horned',weapon:'spear',cape:0x527cb3,boots:0x293c59,pauldron:0xb1e9f6,helm:0x6087b6,horn:0xb7ecff},
  amethyst_oracle:{eye:0xf3d9ff,skin:0x9875bd,body:0x352552,trim:0xb782e8,accent:0x9266e8,hair:0x695085,head:'skullhood',weapon:'staff',robe:true,cape:0x654d99,hem:0xc49bea,sleeves:true,long:true},

  iron_colossus:{eye:0xffc057,skin:0x8c99aa,body:0x344357,trim:0xc8d8ea,accent:0xffa640,hair:0x2a303c,head:'helmet',weapon:'hammer',offhand:'kite',pauldron:0x8baabd,helm:0x627b91,shield:0x44576b,emblem:0xffa640},
  venom_broodmother:{eye:0xd6ff76,skin:0x66a849,body:0x25493a,trim:0x8bbc4f,accent:0xc4fd59,hair:0x384320,head:'antlers',weapon:'staff',robe:true,cape:0x385b32,hem:0xaadd55,sleeves:true,long:true},
  ember_judge:{eye:0xffbf40,skin:0xad6142,body:0x582f37,trim:0xf0a84a,accent:0xff7b35,hair:0x493132,head:'horned',weapon:'sword',robe:true,cape:0x923e29,hem:0xe77b35,pauldron:0xe88c45},
  rime_hunter:{eye:0xc9faff,skin:0x88bfd2,body:0x365d82,trim:0xa8e9f6,accent:0xe0ffff,hair:0xd5e9ed,head:'hood',weapon:'bow',cape:0x557e9a,boots:0x233d55,pauldron:0xb1e9f6},
  void_oracle:{eye:0xeabaff,skin:0x8274ab,body:0x362451,trim:0x8866ce,accent:0xd0a9ff,hair:0x625086,head:'skullhood',weapon:'staff',robe:true,cape:0x533b79,hem:0xc49bea,sleeves:true,long:true},

  siege_breaker: { eye: 0xf78e4c, skin: 0x808089, body: 0x3e4957, trim: 0x8a98a7, accent: 0xd9853c, hair: 0x282938, head: 'helmet', weapon: 'hammer', offhand: 'kite', pauldron: 0xa5a8b3, helm: 0x768391, shield: 0x303c4e, emblem: 0xd9853c },
  bog_matron: { eye: 0x98ff81, skin: 0x829548, body: 0x294332, trim: 0x92ad4c, accent: 0xbeff54, hair: 0x7b654e, head: 'antlers', weapon: 'staff', robe: true, cape: 0x304632, hem: 0x92ad4c, sleeves: true, long: true, fringe: true },
  storm_regent: { eye: 0x75dbe6, skin: 0x9c7a59, body: 0x2d3f60, trim: 0xc68c50, accent: 0x68edff, hair: 0x988480, head: 'tall', weapon: 'staff', robe: true, cape: 0x3c4565, hem: 0xc68c50, sleeves: true },
  raider: { skin: 0x7aa04a, body: 0x8a3a2a, trim: 0x5a3a2a, accent: 0xe8dcc0, hair: 0x2a2a1a, head: 'horned', weapon: 'sword', boots: 0x3a2a1a },
  crossbow: { skin: 0x7aa04a, body: 0x6a3a8a, trim: 0x4a2a5a, accent: 0xf2c14e, hair: 0x2a2a1a, head: 'hood', weapon: 'bow', boots: 0x3a2a1a },
  plate: { skin: 0x7aa04a, body: 0x6a6f7a, trim: 0x8a8f9a, accent: 0xb03a2a, hair: 0x2a2a1a, head: 'helmet', weapon: 'sword', offhand: 'kite', pauldron: 0x8a8f9a, boots: 0x3a3a3a },
  healer: { skin: 0x7aa04a, body: 0x3a7a4a, trim: 0x2a5a3a, accent: 0x7dff9a, hair: 0x2a2a1a, head: 'skullhood', weapon: 'staff', robe: true },
  warlock: { skin: 0x7aa04a, body: 0x4a2a7a, trim: 0x2a1a4a, accent: 0xff8a3a, hair: 0x2a2a1a, head: 'wizard', weapon: 'staff', robe: true },
  bomber: { skin: 0x7aa04a, body: 0xa86a2a, trim: 0x5a3a1a, accent: 0xff5a2a, hair: 0x2a2a1a, head: 'goggles', weapon: 'none', back: 'pack', boots: 0x3a2a1a },
};
