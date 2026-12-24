// Environment set pieces (original procedural designs): castle bastion, shop houses, trees, bushes,
// gate ruins, fountain and lanterns. Each piece is merged into vertex-coloured geometry.
import * as THREE from 'three';
import { merge, type Part } from './chibi';

const T = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
const S = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.scale(x, y, z);
const RY = (g: THREE.BufferGeometry, a: number) => g.rotateY(a);
const RX = (g: THREE.BufferGeometry, a: number) => g.rotateX(a);
const RZ = (g: THREE.BufferGeometry, a: number) => g.rotateZ(a);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, q = 10) => new THREE.CylinderGeometry(a, b, h, q);
const cone = (r: number, h: number, q = 8) => new THREE.ConeGeometry(r, h, q);
const ico = (r: number, d = 0) => new THREE.IcosahedronGeometry(r, d);
const lump = (r: number) => new THREE.DodecahedronGeometry(r, 0);

const STONE = 0xc9c1b0, STONE_D = 0x9a9284, ROOF = 0x215ab5, ROOF_D = 0x183c77, GOLD = 0xf2c14e, WOOD = 0x6a4a2a, WOOD_D = 0x4a3220, GLOW = 0xffd36a, DARK = 0x2a2420;

/** Ring of merlons on top of a round wall. */
function merlons(r: number, y: number, n: number, col = STONE): Part[] {
  const p: Part[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([T(RY(box(0.5, 0.55, 0.45), -a), Math.cos(a) * r, y, Math.sin(a) * r), col]); }
  return p;
}
/** Castle: stone platform, crenellated curtain wall, four towers, keep with lit windows, gate and banners.
 *  Returns stone geometry (for the hurt flash) and trim geometry (roofs, wood, gold, glass). */
export function bastionGeo(r: number): { stone: THREE.BufferGeometry; trim: THREE.BufferGeometry } {
  const st: Part[] = [], tr: Part[] = [];
  st.push([T(cyl(r + 1.0, r + 1.4, 0.5, 8), 0, 0.25, 0), STONE_D]);
  st.push([T(cyl(r, r + 0.3, 3, 16), 0, 2.0, 0), STONE], [T(cyl(r + 0.15, r + 0.15, 0.25, 16), 0, 3.55, 0), STONE_D], ...merlons(r + 0.05, 3.95, 20));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    st.push([T(cyl(1.05, 1.2, 5, 10), x, 3.0, z), STONE], [T(cyl(1.25, 1.25, 0.25, 10), x, 5.6, z), STONE_D], ...merlons(1.2, 5.95, 8).map(([g, c]) => [T(g, x, 0, z), c] as Part));
    tr.push([T(cone(1.35, 2.2, 10), x, 7.3, z), ROOF], [T(new THREE.SphereGeometry(0.16, 8, 6), x, 8.5, z), GOLD]);
    const out = new THREE.Vector2(x, z).normalize();
    tr.push([T(RY(box(0.3, 0.55, 0.12), -a + Math.PI / 2), x + out.x * 1.12, 4.3, z + out.y * 1.12), DARK]); // arrow slit
  }
  // Keep.
  st.push([T(box(r * 1.15, 5.2, r * 1.15), 0, 5.6, 0), STONE], [T(box(r * 1.25, 0.3, r * 1.25), 0, 8.3, 0), STONE_D]);
  for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j += 2) {
    const a = i * Math.PI / 2, d = r * 0.58;
    tr.push([T(RY(box(0.45, 0.8, 0.08), a), Math.sin(a) * d + Math.cos(a) * j * 0.8, 6.4, Math.cos(a) * d - Math.sin(a) * j * 0.8), GLOW]);
  }
  tr.push([T(RY(cone(r * 0.95, 3.2, 4), Math.PI / 4), 0, 10.0, 0), ROOF], [T(RY(cone(r * 0.98, 0.3, 4), Math.PI / 4), 0, 8.55, 0), ROOF_D]);
  // Gate facing +Z with wooden door and a lantern on each side.
  st.push([T(box(2.6, 3.0, 0.8), 0, 1.75, r + 0.1), STONE_D]);
  tr.push([T(box(1.7, 2.2, 0.1), 0, 1.5, r + 0.52), WOOD], [T(box(1.7, 0.12, 0.12), 0, 1.0, r + 0.58), DARK], [T(box(1.7, 0.12, 0.12), 0, 2.0, r + 0.58), DARK]);
  for (const s of [-1, 1]) tr.push([T(box(0.3, 0.4, 0.3), s * 1.5, 2.7, r + 0.6), GLOW]);
  // Banners on the curtain wall.
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 2 + 0.6, x = Math.cos(a) * (r + 0.35), z = Math.sin(a) * (r + 0.35);
    tr.push([T(RY(box(0.9, 1.6, 0.05), -a + Math.PI / 2), x, 2.4, z), ROOF], [T(RY(box(0.4, 0.4, 0.07), -a + Math.PI / 2 + Math.PI / 4), x, 2.5, z), GOLD]);
  }
  // Raised stone courses and gate detail, within the existing plinth silhouette.
  for (const side of [-1,1]) {
    st.push([T(box(.30,2.65,.25),side*1.10,1.70,r+.53),STONE]);
    tr.push([T(box(.16,.08,.28),side*1.10,2.95,r+.54),GOLD]);
    for(let i=0;i<4;i++)st.push([T(box(.42,.32,.21),side*(1.52-i*.05),.75+i*.53,r+.46),i%2?STONE:STONE_D]);
  }
  st.push([T(box(2.42,.36,.35),0,2.92,r+.53),STONE]);
  tr.push([T(box(1.15,.10,.04),0,2.69,r+.72),GOLD]);
  for(let i=0;i<3;i++)st.push([T(box(2.48+i*.14,.16,.19),0,.45-i*.10,r+.65+i*.18),i===0?STONE:STONE_D]);
  for(const yy of [1.04,1.65,2.45])st.push([T(cyl(r+.045,r+.045,.08,16),0,yy,0),STONE_D]);
  for(let i=0;i<4;i++){const a=i*Math.PI*.5+Math.PI*.25,x=Math.cos(a)*r,z=Math.sin(a)*r;
    tr.push([T(cyl(1.27,1.27,.12,10),x,6.26,z),GOLD]);
  }
  return { stone: merge(st), trim: merge(tr) };
}

/** Compact distinct shop fronts, facing +Z; same footprint and one merged static mesh. */
export function shopGeo(id: string): THREE.BufferGeometry {
  const roofCol: Record<string, number> = { xp_altar: 0x3574b2, training: 0x315989, forge: 0x354764, arcane: 0x5264ae };
  const roof = roofCol[id] ?? 0x52708a, plaster = id==='forge'?0xb9ad97:0xe6d9be;
  const p: Part[] = [
    [T(box(4.6, 0.6, 4.2), 0, 0.3, 0), STONE_D], [T(box(4.2, 2.6, 3.8), 0, 1.9, 0), plaster],
    ...[-2.05, 2.05].flatMap(x => [-1.85, 1.85].map(z => [T(box(0.22, 2.6, 0.22), x, 1.9, z), WOOD_D] as Part)),
    [T(box(4.3, 0.2, 3.9), 0, 1.5, 0), WOOD_D], [T(box(4.3, 0.2, 3.9), 0, 3.2, 0), WOOD_D],
    [T(box(0.64, 1.6, 0.64), 1.2, 4.6, -0.8), STONE_D], [T(box(.82,.18,.82),1.2,5.43,-.8),STONE],
    [T(box(1.12, 1.72, 0.1), 0, 1.44, 1.93), WOOD_D], [T(box(.86,1.55,.1),0,1.39,1.99),WOOD],
    [T(box(0.12, 0.12, 0.1), 0.3, 1.4, 2.07), GOLD],
    ...[-1.3, 1.3].flatMap(x => [[T(box(.88,.76,.10),x,2.2,1.94),WOOD_D],[T(box(.68,.56,.10),x,2.2,2.01),GLOW],[T(box(.08,.56,.12),x,2.2,2.08),WOOD_D],[T(box(.88,.12,.18),x,1.84,2.03),WOOD_D]] as Part[]),
    [T(box(0.08, 0.08, 0.8), 1.0, 2.9, 2.3), WOOD_D], [T(box(0.7, 0.5, 0.07), 1.0, 2.55, 2.68), roof],
    [T(box(.92,.12,.14),1.0,2.82,2.68),GOLD], [T(box(.92,.12,.14),1.0,2.28,2.68),GOLD],
  ];
  // Watertight gable with blue slate bands and gold ridge; no textures or extra draw calls.
  const gable = new THREE.Shape(); gable.moveTo(-2.1,0);gable.lineTo(2.1,0);gable.lineTo(0,1.48);gable.closePath();
  p.push([T(RY(new THREE.ExtrudeGeometry(gable,{depth:4.35,bevelEnabled:false}),Math.PI/2),-2.175,3.22,0),plaster]);
  const angle=Math.atan2(1.48,2.3);
  for(const side of [-1,1]){
    p.push([T(RX(box(4.8,.15,Math.hypot(2.3,1.48)),side*angle),0,3.96,side*1.15),roof]);
    for(let row=1;row<=4;row++){
      const z=side*row*.43,y=4.70-Math.abs(z)*1.48/2.3+.105;
      p.push([T(RX(box(4.84,.05,.09),side*angle),0,y,z),ROOF_D]);
    }
    for(const x of [-2.35,2.35])p.push([T(RX(box(.13,.19,Math.hypot(2.3,1.48)),side*angle),x,4.01,side*1.15),WOOD_D]);
  }
  p.push([T(box(4.92,.13,.18),0,4.78,0),GOLD]);
  // The camera often sees outward/rear walls. Give those silhouettes the same craft identity,
  // without enlarging the house footprint or adding a second shop entrance.
  for(const x of [-1.26,1.26]){
    p.push([T(box(.72,.74,.09),x,2.22,-1.93),WOOD_D],[T(box(.54,.53,.09),x,2.22,-1.99),id==='arcane'?0x8ad8ef:GLOW],
      [T(box(.07,.53,.1),x,2.22,-2.05),WOOD_D],[T(box(.77,.12,.15),x,1.80,-2.03),WOOD_D]);
  }
  for(const side of [-1,1])for(const z of [-.76,.76])p.push([T(box(.08,.68,.70),side*2.13,2.17,z),WOOD_D],
    [T(box(.09,.49,.53),side*2.19,2.17,z),id==='arcane'?0x8ad8ef:GLOW]);
  if(id==='forge'){
    p.push([T(box(.89,2.45,.26),0,1.87,-2.00),STONE_D],[T(box(.50,.40,.12),0,1.58,-2.16),DARK],
      [T(box(.36,.19,.10),0,1.51,-2.22),0xff913d],[T(box(1.05,.15,.27),0,2.96,-2.04),STONE]);
  }else{
    p.push([T(box(.12,2.5,.10),0,1.90,-1.96),WOOD_D],[T(box(.81,.12,.12),0,3.05,-2.00),WOOD_D],
      [T(new THREE.OctahedronGeometry(.25),0,2.85,-2.10),id==='arcane'?0x9de9ff:id==='xp_altar'?0xd9aeff:GOLD]);
  }
  // Role-readable frontage on the same porch. The actual shop action remains the authored marker.
  if(id==='forge'){
    p.push([T(box(1.54,1.85,.25),0,1.46,2.00),STONE_D],[T(box(1.18,1.38,.15),0,1.42,2.16),DARK],
      [T(box(.9,.58,.10),0,1.18,2.25),0xff6b25],[T(box(.66,.24,.08),0,1.04,2.31),0xffcf62],
      [T(box(1.62,.2,.31),0,2.37,2.03),STONE],[T(box(1.48,.16,.1),0,.72,2.3),0x645244],
      [T(box(.44,.16,.12),1.0,2.55,2.76),GOLD]);
  } else if(id==='arcane'){
    p.push([T(new THREE.TorusGeometry(.47,.075,5,14),0,2.70,2.04),GOLD],[T(new THREE.OctahedronGeometry(.30),0,2.70,2.13),0x87d9ff],
      [T(cone(.36,.70,6),0,5.04,0),ROOF],[T(ico(.13),0,5.48,0),0xa8e9ff]);
  } else {
    // Blue/ivory merchant canopy, shallow enough to stay inside the original sign extent.
    for(let i=0;i<7;i++)p.push([T(RX(box(.44,.08,.80),.30),-.44*3+i*.44,2.84,2.30),i%2?0xece0be:roof],
      [T(box(.44,.22,.08),-.44*3+i*.44,2.61,2.68),i%2?0xd7c9a8:roof]);
    if(id==='training')p.push([T(RX(cyl(.31,.31,.08,12),Math.PI/2),1.0,2.52,2.77),0xc97750],[T(RX(cyl(.14,.14,.09,10),Math.PI/2),1.0,2.52,2.82),GOLD]);
    else p.push([T(new THREE.OctahedronGeometry(.23),1.0,2.52,2.81),0xc08aff]);
  }
  const yard = (parts: Part[]) => parts.map(([g, c]) => [T(g, -2.9, 0, 1.6), c] as Part);
  switch (id) {
    case 'xp_altar': p.push(...yard([[T(cyl(0.6, 0.75, 0.8, 8), 0, 0.4, 0), STONE], [T(S(new THREE.OctahedronGeometry(0.5, 0), 0.7, 1.4, 0.7), 0, 1.6, 0), 0xc08aff]])); break;
    case 'training': p.push(...yard([[T(cyl(0.07, 0.07, 1.6, 6), 0, 0.8, 0), WOOD], [T(box(1.0, 0.12, 0.12), 0, 1.25, 0), WOOD], [T(S(new THREE.SphereGeometry(0.42, 10, 8), 1, 1.3, 0.7), 0, 1.0, 0), 0xd8b878], [T(new THREE.SphereGeometry(0.25, 10, 8), 0, 1.75, 0), 0xd8b878], [T(RX(cyl(0.3, 0.3, 0.06, 14), Math.PI / 2), 0, 1.05, 0.3), 0xd03a2a], [T(RX(cyl(0.14, 0.14, 0.08, 12), Math.PI / 2), 0, 1.05, 0.31), 0xffffff]])); break;
    case 'forge': p.push(...yard([[T(box(0.5, 0.5, 0.4), 0, 0.25, 0), WOOD_D], [T(box(0.9, 0.3, 0.45), 0, 0.65, 0), 0x4a4f5a], [T(RZ(cone(0.2, 0.45, 4), Math.PI / 2), 0.62, 0.68, 0), 0x4a4f5a]]),
      [T(box(1.1, 1.3, 1.1), 2.9, 0.65, 1.2), STONE_D], [T(box(0.6, 0.5, 0.1), 2.9, 0.6, 1.76), 0xff7a2a]); break;
    case 'arcane': p.push(...yard([[T(cyl(0.45, 0.6, 0.5, 8), 0, 0.25, 0), STONE], [T(new THREE.TorusGeometry(0.55, 0.06, 6, 20), 0, 1.6, 0), GOLD], [T(new THREE.SphereGeometry(0.35, 14, 10), 0, 1.6, 0), 0x7ad8ff]])); break;
  }
  return merge(p);
}

const SNOW = 0xf4f8fc;
export function coniferGeo(winter = false, ash = false, swamp = false, desert = false): THREE.BufferGeometry {
  if (desert) { // saguaro cactus: a ribbed trunk with two bent arms and a flower
    const G = 0x5a8a4a, arm = (sx: number, y: number, h: number): [THREE.BufferGeometry, number][] => [[T(RZ(cyl(0.2, 0.2, 0.7, 7), sx * Math.PI / 2), sx * 0.45, y, 0), G], [T(cyl(0.2, 0.22, h, 7), sx * 0.8, y + h / 2, 0), G], [T(new THREE.SphereGeometry(0.2, 7, 5), sx * 0.8, y + h, 0), G]];
    return merge([[T(cyl(0.34, 0.4, 3.6, 8), 0, 1.8, 0), 0x4e7e40], [T(new THREE.SphereGeometry(0.34, 8, 6), 0, 3.6, 0), G], ...arm(1, 1.6, 1.3), ...arm(-1, 2.2, 0.9), [T(new THREE.SphereGeometry(0.1, 6, 4), 0, 3.95, 0), 0xf26a8a]]);
  }
  if (swamp) return merge([[T(cyl(0.18, 0.32, 1.6, 6), 0, 0.8, 0), 0x3a3024], [T(cone(1.5, 1.9, 7), 0, 2.0, 0), 0x2a4a34], [T(cone(1.2, 0.35, 7), 0, 2.55, 0), 0x6a7a3a], [T(cone(1.1, 1.7, 7), 0, 2.95, 0), 0x30523a], [T(cone(0.7, 1.4, 7), 0, 3.8, 0), 0x385a40], [T(cone(0.32, 0.8, 7), 0, 4.5, 0), 0x40624a]]); // dark spruce with moss bands
  if (ash) return merge([[T(cyl(0.2, 0.3, 1.6, 6), 0, 0.8, 0), 0x2a2220], [T(cone(1.4, 1.8, 6), 0, 2.0, 0), 0x3a302c], [T(cone(1.05, 1.6, 6), 0, 3.0, 0), 0x463830], [T(cone(0.6, 1.2, 6), 0, 3.9, 0), 0x52403a], [T(cone(0.25, 0.5, 6), 0, 4.6, 0), 0xc0582a]]);
  if (winter) return merge([[T(cyl(0.2, 0.3, 1.2, 6), 0, 0.6, 0), WOOD], [T(cone(1.7, 2.0, 7), 0, 1.9, 0), 0x24483e], [T(cone(1.45, 0.5, 7), 0, 2.55, 0), SNOW], [T(cone(1.35, 1.8, 7), 0, 2.9, 0), 0x2c5446], [T(cone(1.1, 0.45, 7), 0, 3.5, 0), SNOW], [T(cone(0.95, 1.6, 7), 0, 3.8, 0), 0x34604e], [T(cone(0.5, 1.0, 7), 0, 4.6, 0), SNOW]]);
  return merge([[T(cyl(0.2, 0.3, 1.2, 6), 0, 0.6, 0), WOOD], [T(cone(1.7, 2.0, 7), 0, 1.9, 0), 0x2f6a3a], [T(cone(1.35, 1.8, 7), 0, 2.9, 0), 0x3a7a42], [T(cone(0.95, 1.6, 7), 0, 3.8, 0), 0x468a4a], [T(cone(0.5, 1.0, 7), 0, 4.6, 0), 0x52985a]]);
}
export function roundTreeGeo(winter = false, ash = false, swamp = false, desert = false): THREE.BufferGeometry {
  if (desert) { // date palm: a leaning ringed trunk and a crown of fronds
    const parts: [THREE.BufferGeometry, number][] = [];
    for (let i = 0; i < 6; i++) parts.push([T(cyl(0.2 - i * 0.012, 0.22 - i * 0.012, 0.62, 6), i * 0.07, 0.31 + i * 0.6, 0), i % 2 ? 0x8a6a42 : 0x7a5a36]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; parts.push([T(new THREE.BoxGeometry(0.42, 0.06, 1.9).translate(0, 0, 0.95).rotateX(0.5).rotateY(a), 0.42, 3.7, 0), i % 2 ? 0x5a9a3a : 0x6aaa48]); }
    parts.push([T(new THREE.SphereGeometry(0.22, 7, 5), 0.42, 3.65, 0), 0x8a5a2a]);
    return merge(parts);
  }
  if (swamp) { // weeping willow: crooked trunk, a crown and curtains of drooping branches
    const parts: [THREE.BufferGeometry, number][] = [[T(RZ(cyl(0.22, 0.4, 2.2, 6), 0.12), 0.1, 1.1, 0), 0x4a3c2a], [T(lump(1.2), 0.2, 2.9, 0), 0x5a7a3a], [T(lump(0.9), -0.6, 2.7, 0.4), 0x6a8a42]];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; parts.push([T(cone(0.32, 1.8, 5).rotateX(Math.PI), Math.cos(a) * 1.15, 2.0, Math.sin(a) * 1.15), i % 2 ? 0x587a36 : 0x6e8e44]); }
    return merge(parts);
  }
  if (ash) return merge([[T(cyl(0.22, 0.35, 2.4, 6), 0, 1.2, 0), 0x2a2220], [T(RZ(cyl(0.1, 0.14, 1.4, 5), 0.8), 0.5, 2.2, 0), 0x2a2220], [T(RZ(cyl(0.08, 0.11, 1.2, 5), -0.7), -0.5, 2.5, 0), 0x2a2220], [T(RZ(cyl(0.06, 0.08, 0.8, 5), 0.3), 0.1, 3.0, 0.3), 0x3a2e28]]); // dead, burnt trunk
  if (winter) return merge([[T(cyl(0.22, 0.35, 1.8, 6), 0, 0.9, 0), 0x5a4a40], [T(RZ(cyl(0.1, 0.14, 0.9, 5), 0.8), 0.4, 1.7, 0), 0x5a4a40], [T(RZ(cyl(0.06, 0.09, 1.0, 5), -0.7), -0.4, 2.2, 0), 0x5a4a40],
    [T(lump(1.2), 0, 2.9, 0), 0xdfe8f2], [T(lump(0.85), 0.9, 2.5, 0.3), 0xeef3f8], [T(lump(0.8), -0.8, 2.6, -0.3), 0xc8d6e6], [T(lump(0.7), 0.1, 3.6, 0.2), SNOW]]);
  return merge([[T(cyl(0.22, 0.35, 1.8, 6), 0, 0.9, 0), WOOD], [T(RZ(cyl(0.1, 0.14, 0.9, 5), 0.8), 0.4, 1.7, 0), WOOD],
    [T(lump(1.35), 0, 2.9, 0), 0x5a9a3e], [T(lump(0.95), 0.9, 2.5, 0.3), 0x6aaa48], [T(lump(0.9), -0.8, 2.6, -0.3), 0x4a8a36], [T(lump(0.8), 0.1, 3.7, 0.2), 0x7aba52]]);
}
export function bushGeo(): THREE.BufferGeometry {
  return merge([[T(lump(0.6), 0, 0.4, 0), 0x4a8a36], [T(lump(0.45), 0.5, 0.3, 0.2), 0x5a9a3e], [T(lump(0.4), -0.45, 0.3, -0.1), 0x3f7a30], [T(ico(0.09, 0), 0.2, 0.85, 0.35), 0xff6a8a], [T(ico(0.09, 0), -0.3, 0.7, 0.3), 0xffe066]]);
}
export function edgeStoneGeo(): THREE.BufferGeometry {
  return merge([[S(new THREE.DodecahedronGeometry(0.4, 0), 1.2, 0.5, 1), 0xa8a090]]);
}
/** Ruined stone gate around a portal; the opening faces local +Z. */
export function gateGeo(): THREE.BufferGeometry {
  const p: Part[] = [];
  for (const s of [-1, 1]) {
    p.push([T(box(1.3, 0.6, 1.3), s * 3.2, 0.3, 0), STONE_D], [T(box(1.0, 5.2, 1.0), s * 3.2, 3.0, 0), 0x8a8478], [T(box(1.2, 0.4, 1.2), s * 3.2, 5.7, 0), STONE_D]);
    p.push([T(box(0.12, 0.5, 0.05), s * 3.2, 3.0, 0.52), 0xc08aff], [T(box(0.12, 0.5, 0.05), s * 3.2, 4.0, 0.52), 0xc08aff]);
  }
  p.push([T(box(7.8, 0.8, 1.2), 0, 6.3, 0), 0x8a8478], [T(RZ(box(1.2, 1.2, 1.25), Math.PI / 4), 0, 6.9, 0), STONE_D], [T(new THREE.OctahedronGeometry(0.4, 0), 0, 6.9, 0.55), 0xd08aff]);
  p.push([T(RZ(box(1.4, 0.7, 0.9), 0.4), 4.8, 0.3, 1.2), STONE_D], [T(new THREE.DodecahedronGeometry(0.6, 0), -4.6, 0.3, -1.0), 0x8a8478]);
  return merge(p);
}
/** Two-tier fountain centre piece (the animated water disc is separate). */
export function fountainGeo(r: number): THREE.BufferGeometry {
  return merge([
    [T(new THREE.TorusGeometry(r * 0.92, 0.35, 6, 24).rotateX(Math.PI / 2), 0, 0.45, 0), STONE],
    [T(cyl(r * 0.95, r, 0.4, 24), 0, 0.15, 0), STONE_D],
    [T(cyl(0.4, 0.6, 1.6, 10), 0, 1.0, 0), STONE],
    [T(cyl(1.6, 0.6, 0.45, 16), 0, 1.9, 0), STONE], [T(cyl(1.45, 1.45, 0.05, 16), 0, 2.13, 0), 0x6ac0ff],
    [T(cyl(0.2, 0.3, 0.9, 8), 0, 2.5, 0), STONE], [T(new THREE.SphereGeometry(0.3, 10, 8), 0, 3.05, 0), 0x9ad8ff],
  ]);
}
export function lanternGeo(): THREE.BufferGeometry {
  return merge([[T(box(0.4, 0.2, 0.4), 0, 0.1, 0), STONE_D], [T(cyl(0.07, 0.09, 2.4, 6), 0, 1.3, 0), DARK], [T(box(0.35, 0.45, 0.35), 0, 2.7, 0), GLOW], [T(cone(0.32, 0.35, 4).rotateY(Math.PI / 4), 0, 3.1, 0), DARK]]);
}
