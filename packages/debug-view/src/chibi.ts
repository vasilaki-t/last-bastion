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
  for (const s of [-1, 1]) p.push([T(S(sph(0.09, 8), 0.6, 1, 0.8), s * big * 0.98, hy - 0.02, 0.02), new THREE.Color(L.skin).multiplyScalar(0.94).getHex()]); // ears
  p.push([T(new THREE.TorusGeometry(0.06, 0.014, 4, 10, Math.PI).rotateZ(Math.PI), 0, hy - 0.13, ez - 0.02), 0x7a2a2a]); // smile
  for (const s of [-1, 1]) p.push([T(S(sph(0.06, 8), 1, 0.6, 0.4), s * 0.25, hy - 0.07, ez - 0.05), 0xf08a80]); // rosy cheeks
  if (L.beard) p.push([T(S(sph(0.3, q - 2), 1, 0.8, 0.7), 0, hy - 0.28, big * 0.45), L.beard]);
  const hairCap: Part = [T(dome(big * 1.04, q, 0.52), 0, hy + 0.02, -0.02), L.hair];
  switch (L.head) {
    case 'helmet': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), L.trim], [T(new THREE.BoxGeometry(0.06, 0.28, 0.06), 0, hy + 0.02, big * 1.02), L.trim],
      [T(S(sph(0.12, 8), 0.6, 1.6, 1.8), 0, hy + big * 1.15, -0.05), L.accent]); break;
    case 'crest': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), L.accent], [T(RX(new THREE.ConeGeometry(0.09, 0.5, 6), -0.3), 0, hy + big * 1.2, -0.1), L.trim]); break;
    case 'horned': p.push([T(dome(big * 1.1, q, 0.5), 0, hy + 0.02, 0), L.trim]);
      for (const s of [-1, 1]) p.push([T(RZ(new THREE.ConeGeometry(0.09, 0.55, 8), s * -0.9), s * 0.5, hy + 0.32, 0), 0xf0e6c8]); break;
    case 'hood': case 'skullhood': p.push([T(S(hoodG(big * 1.18, q), 1, 1.08, 1.05), 0, hy - 0.02, -0.04), L.trim], [T(dome(big * 1.04, q, 0.3), 0, hy + 0.04, 0), L.trim],
      [T(S(cyl(big * 0.95, big * 1.15, 0.5, q), 1, 1, 0.8), 0, hy - 0.42, -0.12), L.trim]);
      if (L.head === 'skullhood') p.push([T(S(sph(0.12, 8), 1, 0.9, 0.8), 0, hy + big * 0.98, 0.18), 0xe8e2d0]); break;
    case 'wizard': p.push(hairCap, [T(new THREE.TorusGeometry(big * 1.05, 0.06, 6, q).rotateX(Math.PI / 2), 0, hy + 0.26, 0), L.trim],
      [T(RX(new THREE.ConeGeometry(big * 0.95, 1.1, q), -0.15), 0, hy + 0.82, -0.08), L.trim], [T(sph(0.08, 6), 0, hy + 0.6, big * 0.75), L.accent]); break;
    case 'band': p.push(hairCap, [T(new THREE.TorusGeometry(big * 1.0, 0.05, 6, q).rotateX(Math.PI / 2), 0, hy + 0.18, 0), L.trim]);
      for (const s of [-1, 0, 1]) p.push([T(RZ(S(sph(0.08, 6), 0.4, 2.2, 0.4), s * 0.3), s * 0.18, hy + big + 0.18, -0.15), L.accent]); break;
    case 'goggles': p.push(hairCap, [T(cyl(big * 1.02, big * 1.04, 0.14, q), 0, hy + 0.26, 0), L.trim]);
      for (const s of [-1, 1]) p.push([T(RX(cyl(0.1, 0.1, 0.08, 10), Math.PI / 2), s * 0.15, hy + 0.3, big * 0.9), L.accent]); break;
    case 'antlers': p.push([T(S(hoodG(big * 1.15, q), 1, 1.05, 1.05), 0, hy, -0.03), L.trim], [T(dome(big * 1.03, q, 0.3), 0, hy + 0.04, 0), L.trim]);
      for (const s of [-1, 1]) { p.push([T(RZ(cyl(0.035, 0.05, 0.55, 5), s * -0.5), s * 0.3, hy + 0.65, -0.05), 0x8a6a3a], [T(RZ(cyl(0.03, 0.04, 0.3, 5), s * 0.4), s * 0.44, hy + 0.82, -0.05), 0x8a6a3a]); } break;
    case 'bandana': p.push([T(dome(big * 1.06, q, 0.42), 0, hy + 0.05, 0), L.accent], [T(new THREE.TorusGeometry(big * 0.98, 0.045, 6, q).rotateX(Math.PI / 2), 0, hy + 0.12, 0), L.accent],
      [T(RX(S(new THREE.ConeGeometry(0.1, 0.32, 5), 1, 1, 0.5), -2.2), 0.08, hy + 0.08, -big * 1.0), L.accent], [T(RX(S(new THREE.ConeGeometry(0.08, 0.28, 5), 1, 1, 0.5), -2.5), -0.06, hy + 0.04, -big * 1.0), L.accent]); break;
    case 'tall': p.push(hairCap, [T(cyl(big * 0.7, big * 0.85, 0.75, q), 0, hy + 0.72, 0), L.trim], [T(new THREE.TorusGeometry(big * 0.9, 0.05, 6, q).rotateX(Math.PI / 2), 0, hy + 0.36, 0), L.accent]); break;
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
  p.push([T(new THREE.TorusGeometry(0.27, 0.045, 6, q).rotateX(Math.PI / 2), 0, 1.53, 0), L.trim]); // collar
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
    case 'hammer': return [[T(cyl(0.035, 0.035, 1.1, 6), 0, -0.5, 0.3), wood], [T(new THREE.BoxGeometry(0.42, 0.28, 0.28), 0, 0.08, 0.3), steel], [T(new THREE.BoxGeometry(0.44, 0.06, 0.3), 0, 0.08, 0.3), gold]];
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
    case 'shield': return [[T(RZ(cyl(0.42, 0.42, 0.07, 18), Math.PI / 2), -0.12, -0.52, 0.12), L.trim], [T(RZ(new THREE.TorusGeometry(0.42, 0.04, 5, 18).rotateY(Math.PI / 2), 0), -0.16, -0.52, 0.12), 0xf2c14e], [T(sph(0.09, 8), -0.18, -0.52, 0.12), 0xf2c14e]];
    case 'kite': return [[T(S(RZ(cyl(0.4, 0.4, 0.07, 3), Math.PI / 2), 1, 1.4, 1), -0.12, -0.55, 0.12), L.accent], [T(new THREE.BoxGeometry(0.05, 0.5, 0.08), -0.17, -0.52, 0.12), L.trim], [T(new THREE.BoxGeometry(0.05, 0.08, 0.3), -0.17, -0.42, 0.12), L.trim]];
    case 'dagger': return weaponParts('daggers', L);
    case 'axe': return weaponParts('axes', L);
    default: return [];
  }
}
function armParts(L: Look, q: number, extra: Part[]): Part[] {
  return [[T(cap(0.11, 0.42, q), 0, -0.32, 0), L.body], [T(new THREE.TorusGeometry(0.115, 0.035, 6, q).rotateX(Math.PI / 2), 0, -0.5, 0), L.trim], [T(sph(0.12, q - 2), 0, -0.62, 0.02), L.skin], ...extra]; // sleeve, cuff, hand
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

export const HERO_LOOKS: Record<string, Look> = {
  warrior: { eye: 0x3a6ab0, skin: 0xf1c7a0, body: 0x2f5aa8, trim: 0x9aa6b8, accent: 0xd03a2a, hair: 0x6a4020, head: 'helmet', weapon: 'sword', offhand: 'shield', cape: 0x2a4a8a, pauldron: 0x9aa6b8 },
  archer: { eye: 0x3a8a4a, skin: 0xf1c7a0, body: 0x3f8f4f, trim: 0x2f6a3a, accent: 0xf2c14e, hair: 0xe8c060, head: 'hood', weapon: 'bow', cape: 0x2f6a3a, back: 'quiver', boots: 0x6a4a2a },
  mage: { eye: 0x6a5ac0, skin: 0xf1c7a0, body: 0x3a5fc0, trim: 0x2a3f8a, accent: 0x8fe0ff, hair: 0xc0c0d0, head: 'wizard', weapon: 'staff', robe: true },
  assassin: { eye: 0x8a2a4a, skin: 0xe8b890, body: 0x4a3a6a, trim: 0x2a2236, accent: 0xb03a5a, hair: 0x1a1a1a, head: 'hood', weapon: 'daggers', offhand: 'dagger', cape: 0x2a2236 },
  paladin: { eye: 0x4a8ad0, skin: 0xf1c7a0, body: 0xe8e0c8, trim: 0xd8b04a, accent: 0x3a6ad0, hair: 0xe8c060, head: 'crest', weapon: 'hammer', offhand: 'kite', cape: 0xd03a2a, pauldron: 0xd8b04a },
  necromancer: { eye: 0x5ad87a, skin: 0xc8d0c0, body: 0x2a2a30, trim: 0x1a1a20, accent: 0x7dff9a, hair: 0x1a1a1a, head: 'skullhood', weapon: 'scythe', robe: true, pauldron: 0xe8e2d0 },
  berserk: { eye: 0x6a4a2a, skin: 0xf0c098, body: 0xa83a2a, trim: 0x8a8f9a, accent: 0xf2c14e, hair: 0xd06a2a, beard: 0xd06a2a, head: 'horned', weapon: 'axes', offhand: 'axe', pauldron: 0x7a5432 },
  shaman: { eye: 0x2a8a8a, skin: 0xd8a070, body: 0x2a9a90, trim: 0x7a5432, accent: 0xffe066, hair: 0x2a1a10, head: 'band', weapon: 'staff', robe: true, cape: 0x1f6a64 },
  engineer: { eye: 0x6a5a3a, skin: 0xf1c7a0, body: 0x8a6a40, trim: 0x5a4a3a, accent: 0xff8a3a, hair: 0x8a4a20, beard: 0x8a4a20, head: 'goggles', weapon: 'wrench', back: 'pack', boots: 0x3a2a1a },
  druid: { eye: 0x5aa040, skin: 0xf1c7a0, body: 0x4a7a3a, trim: 0x3a5a2a, accent: 0x9aff7a, hair: 0x6a4020, head: 'antlers', weapon: 'staff', robe: true, cape: 0x6a8a3a },
  huntress: { eye: 0x8a6a2a, skin: 0xe8b890, body: 0x8a4a2a, trim: 0x6a3a20, accent: 0xf2c14e, hair: 0x3a2010, head: 'hood', weapon: 'spear', cape: 0x5a3a20, back: 'quiver' },
  lancer: { eye: 0x5a4a2a, skin: 0xe8b890, body: 0xb87a2a, trim: 0x7a4a1a, accent: 0xe8e2d0, hair: 0x2a1a10, head: 'helmet', weapon: 'spear', cape: 0x8a2a2a, pauldron: 0xc8b890 },
  frostwitch: { eye: 0x5ac8f0, skin: 0xf0e0e8, body: 0x8ac8f0, trim: 0xe8f4ff, accent: 0x5ad8ff, hair: 0xf4f8ff, head: 'hair', weapon: 'staff', robe: true, cape: 0x4a8ac8 },
  stoneguard: { eye: 0x8a8a7a, skin: 0xb8b0a0, body: 0x6a6a72, trim: 0x8a7a5a, accent: 0xf2a03a, hair: 0x3a3a3a, beard: 0x4a4a4a, head: 'horned', weapon: 'hammer', offhand: 'shield', pauldron: 0x5a5a62, boots: 0x3a3a3a },
  roma: { eye: 0x3a5a9a, skin: 0xf0c098, body: 0xf0f4fa, trim: 0x23407a, accent: 0xc8322a, hair: 0x2a1a10, beard: 0x3a2a1a, head: 'bandana', weapon: 'anchor', pauldron: 0x23407a, boots: 0x2a2a30 },
  lera: { eye: 0xe0a020, skin: 0xf3d0b0, body: 0x2a7a5a, trim: 0xd8a83a, accent: 0xe04a2a, hair: 0xc8562a, head: 'hair', weapon: 'staff', robe: true, cape: 0x8a2a1a, pauldron: 0xd8a83a },
  chronist: { eye: 0x4ab8e0, skin: 0xf1c7a0, body: 0x3a4aa8, trim: 0xd8b04a, accent: 0x9ae0ff, hair: 0xe8e8f0, head: 'tall', weapon: 'hourglass', robe: true, cape: 0x2a3a8a },
};
export const ENEMY_LOOKS: Record<string, Look> = {
  raider: { skin: 0x7aa04a, body: 0x8a3a2a, trim: 0x5a3a2a, accent: 0xe8dcc0, hair: 0x2a2a1a, head: 'horned', weapon: 'sword', boots: 0x3a2a1a },
  crossbow: { skin: 0x7aa04a, body: 0x6a3a8a, trim: 0x4a2a5a, accent: 0xf2c14e, hair: 0x2a2a1a, head: 'hood', weapon: 'bow', boots: 0x3a2a1a },
  plate: { skin: 0x7aa04a, body: 0x6a6f7a, trim: 0x8a8f9a, accent: 0xb03a2a, hair: 0x2a2a1a, head: 'helmet', weapon: 'sword', offhand: 'kite', pauldron: 0x8a8f9a, boots: 0x3a3a3a },
  healer: { skin: 0x7aa04a, body: 0x3a7a4a, trim: 0x2a5a3a, accent: 0x7dff9a, hair: 0x2a2a1a, head: 'skullhood', weapon: 'staff', robe: true },
  warlock: { skin: 0x7aa04a, body: 0x4a2a7a, trim: 0x2a1a4a, accent: 0xff8a3a, hair: 0x2a2a1a, head: 'wizard', weapon: 'staff', robe: true },
  bomber: { skin: 0x7aa04a, body: 0xa86a2a, trim: 0x5a3a1a, accent: 0xff5a2a, hair: 0x2a2a1a, head: 'goggles', weapon: 'none', back: 'pack', boots: 0x3a2a1a },
};
