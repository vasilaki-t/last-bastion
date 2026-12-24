import {markInstancePrefix} from "./classicInstanceUpload";
import { CLASSIC_PLAZA_STONE_FRAGMENT } from './classicPlazaArt';
import {classicFarmArt} from './classicFarmArt';
import {RenderTiming} from './renderTiming';
import {livingBastion,bastionFlag} from './classicSceneryMotion';
// Low-poly 3D renderer (spec 01 §11, spec 04 §5): reads the core's world arrays and events each frame and
// draws the map, the Bastion, units (one InstancedMesh per model), projectiles, ability effects and HP bars.
// The game logic never sees it.
import * as THREE from 'three';
import {FORGOTTEN_ART,type ForgottenSprite} from './forgottenArt';
import { addSunkenScenery } from './sunkenScenery';
import {SCENERY_SIGHT_GLSL,SCENERY_SIGHT_DISCARD,sightObstructed,type SightStructure} from './scenerySight';
import { landAt, roadDist as roadDistOf, trees as treesOf, lanterns as lanternsOf, housePos } from '@lb/core';
import { content, huntBossRoster,HUNT_BOSS_NAMES,crystalWardenRoster,CRYSTAL_WARDEN_NAMES,farm, maps, academyCourtPalette, type MapDef } from '@lb/content';
import { CAPACITY, FLAG, Game, KIND, type GameEvent } from '@lb/core';
import { merge } from './chibi';
import { glowTexture, runeTexture } from './fx';
import { bastionGeo, bushGeo, coniferGeo, edgeStoneGeo, fountainGeo, gateGeo, lanternGeo, roundTreeGeo, shopGeo } from './env';
import { enemyModel, heroModel, heroRig, outlineMaterial, summonModel, toonGradient, walkMaterial, type HeroRig } from './models';
import { SUMMON_TYPES } from '@lb/core';

const TYPE_COL: Record<string, number> = { catapult: 0x8a6a42, raider: 0xc8503a, hound: 0xd8893a, crossbow: 0xb06ad0, plate: 0x8a8f9a, healer: 0x5ab070, warlock: 0x7a5ae0, bomber: 0xe0b83a, guardian: 0x9a7a5a, swarm_queen: 0xb04aa0, rift_lord: 0x6a1a8a, frost_titan: 0x8ec8e8, void_herald: 0x3a1a5a, siege_breaker: 0xd9853c, bog_matron: 0x92ad4c, storm_regent: 0x68edff };
const DRAKE = SUMMON_TYPES.indexOf('drake'), TOWER = SUMMON_TYPES.indexOf('tower');
const ELEM_COL = [0xffffff, 0xd8f4ff, 0x8ad8ff, 0xff7a2a, 0x8ae04a];
const STORM_SKY = new THREE.Color(0xc89a58);
const AFFIX_IDS = ((content.combat as unknown as { waveAffixes?: { id: string }[] }).waveAffixes ?? []).map(a => a.id);
export const HERO_COL: Record<string, number> = { saira:0x75cbea, lera: 0x2a7a5a, roma: 0x2a4a8a, lancer: 0xd8902a, frostwitch: 0x7ad8ff, stoneguard: 0x9a9aa8, warrior: 0xe3b341, archer: 0x5fd08a, mage: 0x7aa8ff, assassin: 0x8a7ad8, paladin: 0xf0e0a0, necromancer: 0x6a8a70, berserk: 0xc8503a, shaman: 0x3ac8c0, engineer: 0xc89a5a, druid: 0x6ab04a, huntress: 0xa87a4a, chronist: 0x5a6ad8, vera: 0xffbc70, sokol: 0x89d2c4, niva: 0x9edb75, ravna: 0xffad60, mirra: 0x86fce1 };
const CAST_COL: Record<string, number> = { saira:0x99e4ff, lera: 0xff7a3a, roma: 0xc8d8f0, lancer: 0xffd08a, frostwitch: 0xbff0ff, stoneguard: 0xd8c8a0, warrior: 0xffd76a, archer: 0xc9ffb0, mage: 0x9fd8ff, assassin: 0xb59aff, paladin: 0xfff2a0, necromancer: 0x9aff9a, berserk: 0xff7a5a, shaman: 0x9affff, engineer: 0xffc86a, druid: 0xa8ff7a, huntress: 0xe8c08a, chronist: 0xb0c8ff };

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** Small screen (phone): lighter defaults. */
const PHONE = typeof innerWidth === 'number' && Math.min(innerWidth, innerHeight) < 600;
/** Shared by every decorated material: 1 on the winter map (snow on top faces). */
const uSnow = { value: 0 };
/** Seconds, for the wind that sways instanced trees and bushes. */
const uWind = { value: 0 };
/** Shared sight capsules, updated once per frame; no simulation changes. */
const uHeroSight={value:new THREE.Vector4()};
const uEnemySight={value:new THREE.Vector4()};
const uSightHeight={value:new THREE.Vector2(2.4,2.4)};
const uSightView={value:new THREE.Vector3(120,138,120).normalize()};
/** Stone masonry on grey walls, shingles on sloped roofs, snow on upward faces in winter — all from world position,
 * no textures. Applied to the vertex-coloured scenery (Bastion, houses, gates, fountain, trees). */
function decorate<M extends THREE.Material>(m: M, cutaway=false,structureFade={value:0},worldHeight=false): M {
  m.onBeforeCompile = sh => {
    sh.uniforms.uSnow = uSnow; sh.uniforms.uWind = uWind;
    if(cutaway){sh.uniforms.uHeroSight=uHeroSight;sh.uniforms.uEnemySight=uEnemySight;sh.uniforms.uSightHeight=uSightHeight;sh.uniforms.uSightView=uSightView;sh.uniforms.uStructureFade=structureFade;}
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDW; varying vec3 vDN; uniform float uWind;'+(cutaway?' varying float vLocalHeight;':''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n'+(worldHeight?'#if 0':'#ifdef USE_INSTANCING')+'\n{ float sw = max(0.0, transformed.y - 0.8); vec3 ip = instanceMatrix[3].xyz; transformed.x += sin(uWind * 1.4 + ip.x * 0.31 + ip.z * 0.17) * 0.035 * sw; transformed.z += cos(uWind * 1.1 + ip.z * 0.27 + ip.x * 0.05) * 0.025 * sw; }\n#endif\nvDN = normalize(mat3(modelMatrix) * objectNormal);\n#ifdef USE_INSTANCING\nvDW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vDN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);\n#else\nvDW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif'+(cutaway?(worldHeight?'\nvLocalHeight=vDW.y;':'\nvLocalHeight=transformed.y;'):''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDW; varying vec3 vDN; uniform float uSnow;
      ${cutaway?SCENERY_SIGHT_GLSL:''}
      float dh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > 0.0 ? (mx - mn) / mx : 0.0;
        float lum = dot(c, vec3(0.299, 0.587, 0.114)); vec3 n = normalize(vDN);
        bool green = c.g > c.r * 1.08 && c.g > c.b * 1.05;
        if (sat < 0.34 && lum < 0.72 && lum > 0.15 && abs(n.y) < 0.5) { // masonry
          float u = abs(n.x) > abs(n.z) ? vDW.z : vDW.x, row = floor(vDW.y / 0.42), bu = u / 0.85 + mod(row, 2.0) * 0.5;
          float gx = min(fract(bu), 1.0 - fract(bu)) * 0.85, gy = min(fract(vDW.y / 0.42), 1.0 - fract(vDW.y / 0.42)) * 0.42;
          c *= (0.9 + dh(vec2(floor(bu), row)) * 0.16) * mix(0.78, 1.0, smoothstep(0.015, 0.045, min(gx, gy)));
        } else if (!green && sat > 0.12 && n.y > 0.2 && n.y < 0.97) { // shingles on sloped roofs
          float row = floor(vDW.y / 0.32), f = fract(vDW.y / 0.32), tu = (vDW.x + vDW.z) / 0.5 + mod(row, 2.0) * 0.5;
          c *= (0.8 + f * 0.22) * (0.94 + dh(vec2(floor(tu), row)) * 0.1);
        }
        if (uSnow > 0.5) c = mix(c, vec3(0.93, 0.96, 1.0), smoothstep(0.42, 0.7, n.y) * 0.88);
        diffuseColor.rgb = c;
        ${cutaway?SCENERY_SIGHT_DISCARD:''}
      }`);
  };
  m.customProgramCacheKey = () => cutaway?(worldHeight?'decorated-cutaway-world':'decorated-cutaway'):'decorated';
  return m;
}
const mat = (color: number, extra: Partial<THREE.MeshToonMaterialParameters> = {}) => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...extra });
const UP = new THREE.Vector3(0, 1, 0);
// A single cached texture per original painted asset; no external request and no
// per-tree materials. The low-poly forest remains visible if decoding fails.
const paintedTextures=new Map<ForgottenSprite,Promise<THREE.Texture>>();
function paintedTexture(id:ForgottenSprite){
 let texture=paintedTextures.get(id);
 if(!texture){texture=new THREE.TextureLoader().loadAsync(FORGOTTEN_ART[id]!).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;return t;});paintedTextures.set(id,texture);}
 return texture;
}
function paintedMaterial(texture:THREE.Texture){
 const m=new THREE.MeshBasicMaterial({map:texture,alphaTest:.58,transparent:false,depthWrite:true,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uHeroSight,uEnemySight,uSightHeight,uSightView,uStructureFade:{value:0}});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDW; varying float vLocalHeight;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec4 instanceP=instanceMatrix*vec4(transformed,1.0);
    vDW=(modelMatrix*instanceP).xyz;vLocalHeight=instanceP.y-instanceMatrix[3].y;
    #else
    vDW=(modelMatrix*vec4(transformed,1.0)).xyz;vLocalHeight=transformed.y;
    #endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vDW; ${SCENERY_SIGHT_GLSL}`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    ${SCENERY_SIGHT_DISCARD}`);
 };
 m.customProgramCacheKey=()=> 'painted-world-sight-1';return m;
}


/** Instances gathered like an InstancedMesh, then split into square cells (one InstancedMesh each, with a tight
 *  bounding sphere) so frustum culling drops off-screen trees in both the main and the shadow pass. */
class Chunked {
  private items: { m: THREE.Matrix4; c: THREE.Color | null }[] = [];
  count = 0;
  constructor(private geo: THREE.BufferGeometry, private mat: THREE.Material, private cell = 30) {}
  setMatrixAt(i: number, m: THREE.Matrix4) { (this.items[i] ??= { m: new THREE.Matrix4(), c: null }).m.copy(m); }
  setColorAt(i: number, c: THREE.Color) { (this.items[i] ??= { m: new THREE.Matrix4(), c: null }).c = c.clone(); }
  build(parent: THREE.Object3D, cast: boolean, receive: boolean) {
    const cells = new Map<string, { m: THREE.Matrix4; c: THREE.Color | null }[]>();
    for (const it of this.items.slice(0, this.count)) {
      const k = Math.floor(it.m.elements[12] / this.cell) + ',' + Math.floor(it.m.elements[14] / this.cell);
      let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(it);
    }
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(this.geo, this.mat, list.length);
      list.forEach((it, j) => { im.setMatrixAt(j, it.m); if (it.c) im.setColorAt(j, it.c); });
      im.computeBoundingSphere(); im.castShadow = cast; im.receiveShadow = receive; parent.add(im);
    }
    this.items = [];
  }
}
export class Renderer3D {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private target = new THREE.Vector3();
  zoom = 1;
  private enemyMesh = new Map<string, THREE.InstancedMesh>();
  private enemyCount = new Map<string, number>();
  private skeletons: THREE.InstancedMesh; private summonMeshes: (THREE.InstancedMesh | null)[] = [];
  private clones: THREE.InstancedMesh | null = null;
  private shadows: THREE.InstancedMesh;
  private shots: THREE.InstancedMesh;
  private orbs: THREE.InstancedMesh;
  private hpBg: THREE.InstancedMesh;
  private hpFg: THREE.InstancedMesh;
  private parts: THREE.InstancedMesh;
  private hero: THREE.Group | null = null; private rig: HeroRig | null = null; private heroCls = ''; private walk = 0; private swing = 0; private faceAng = 0; private faceT = 0; private heroAng = 0; private castT = 0; private atkT = 0;
  private spikes: { mesh: THREE.Mesh; t: number }[] = []; private markIcon: THREE.Mesh;
  private heroRing: THREE.Mesh;
  private worldPerCssPixel = 0.05;
  private static readonly HERO_RIM_LIGHT = new THREE.Color(0xfff2ca);
  private bubble: THREE.Mesh;
  private zones: THREE.Mesh[] = [];
  private rings: { mesh: THREE.Mesh; t: number; T: number; r: number }[] = [];
  private pillar: THREE.Mesh; private pillarT = 0;
  private meteors: THREE.Mesh[] = [];
  private bastion: THREE.Group;
  // per-unit animation state (indexed by entity id)
  private angle = new Float32Array(CAPACITY); private px = new Float32Array(CAPACITY); private py = new Float32Array(CAPACITY);
  private lunge = new Float32Array(CAPACITY); private flash = new Float32Array(CAPACITY); private gen = new Uint32Array(CAPACITY);
  private born = new Float32Array(CAPACITY); private trail = new Float32Array(CAPACITY); private hpTr!: THREE.InstancedMesh; private abil = new Float32Array(CAPACITY); private abilKind = new Uint8Array(CAPACITY); private sx = new Float32Array(CAPACITY); private sy = new Float32Array(CAPACITY); private atk = new Float32Array(CAPACITY);
  private kbx = new Float32Array(CAPACITY); private kby = new Float32Array(CAPACITY); private kbT = new Float32Array(CAPACITY); private hurtT = 0; private healFxT = 0; private smokeT = 0; private smokes: { x: number; y: number; z: number; t: number; dark: boolean }[] = []; private smokeMesh: THREE.InstancedMesh | null = null; private idleT = 0; private castKind = 0; private lean = 0; private walkAmp = 0; private gaitX = 0; private gaitY = 0; private combo = 0; private deathT = 0; private slashT = 0; private slash: THREE.Mesh | null = null;
  private pv: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; c: number; g?: number }[] = [];
  private eu = new THREE.Euler(0, 0, 0, 'YXZ'); private tv = new THREE.Vector3(); private tv2 = new THREE.Vector3(); private static readonly SKY_TINT = new THREE.Color(0xdfeeff);
  private flashes: { mesh: THREE.Mesh; t: number; T: number; r: number; col: boolean }[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private col = new THREE.Color();
  private time = 0;
  private uTime = { value: 0 };
  private walkAttr = new Map<THREE.InstancedMesh, THREE.InstancedBufferAttribute>();
  private targetRing: THREE.Mesh; private marker: THREE.Mesh; private markerT = 0;
  private bastionHurt = 0; private stoneMat: THREE.MeshToonMaterial | null = null;
  // auto quality: lower the render resolution while frames are slow
  private timing=new RenderTiming(); private fxEpoch=0; private pixelRatio = Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1); private goodWindows = 0; private me = 0; private others = new Map<number, { rig: HeroRig; walk: number; ang: number; px: number; py: number; gx?: number; gy?: number }>(); private aura: THREE.Mesh | null = null; private auraT = 0; private eliteRings!: THREE.InstancedMesh; private lead = { x: 0, y: 0 }; private camPrev = { x: 0, y: 9 }; private qmode: 'auto' | 'low' | 'mid' | 'high' = 'auto'; private qApplied = ''; private corpses: { type: string; x: number; y: number; a: number; r: number; boss: boolean; t: number }[] = []; private deco: THREE.Object3D[] = []; get fps(){return this.timing.fps;}
  quality = 'высокое';
  private hemi!: THREE.HemisphereLight; private sun!: THREE.DirectionalLight;
  private skyDay = new THREE.Color(0x9fc7e6); private skyDusk = new THREE.Color(0xe8a070); private skyBoss = new THREE.Color(0x7a3a4a); private sky = new THREE.Color(0x9fc7e6);
  private shakeT = 0; private portals: THREE.Mesh[] = []; private portalMat: THREE.ShaderMaterial | null = null; private water: THREE.Mesh | null = null;
  shake(v: number) { this.shakeT = Math.max(this.shakeT, v); }

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'gl';
    parent.prepend(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; // phones: one shadow sample pattern, cheaper
    this.scene.background = new THREE.Color(0x9fc7e6);
    this.scene.fog = new THREE.Fog(0x9fc7e6, 216, 286); // camera stands 219 m from its target
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700);
    this.hemi = new THREE.HemisphereLight(0xcfe2ff, 0x3a5a2a, 0.75); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff0d8, 1.9); this.sun.position.set(30, 60, 20); this.scene.add(this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.buildMap();
    this.bastion = this.buildBastion(); this.scene.add(this.bastion);

    const vc = () => walkMaterial({ vertexColors: true }, this.uTime);
    const withWalk = (im: THREE.InstancedMesh, n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.geometry.setAttribute('aWalk', a); this.walkAttr.set(im, a); };
    for (const [type, e] of Object.entries({...content.enemies,...huntBossRoster(content.enemies),...crystalWardenRoster(content.enemies)})) {
      const n = e.boss ? 8 : 400, im = new THREE.InstancedMesh(enemyModel(type, TYPE_COL[type] ?? HUNT_BOSS_NAMES[type as keyof typeof HUNT_BOSS_NAMES]?.color ?? CRYSTAL_WARDEN_NAMES[type as keyof typeof CRYSTAL_WARDEN_NAMES]?.color ?? 0xc04a3a), vc(), n);
      withWalk(im, n); im.count = 0; im.frustumCulled = false; im.castShadow = true; this.enemyMesh.set(type, im); this.scene.add(im); this.addOutline(im, e.boss ? 0.07 : 0.05);
    }
    this.summonMeshes = SUMMON_TYPES.map(k => { if (k === 'clone') return null; const im = new THREE.InstancedMesh(summonModel(k), vc(), 64); withWalk(im, 64); im.count = 0; im.frustumCulled = false; im.castShadow = true; this.scene.add(im); this.addOutline(im, 0.045); return im; });
    this.skeletons = this.summonMeshes[0]!;
    // Gold rune ring under elite enemies.
    { const rg = new THREE.RingGeometry(0.8, 1, 6, 1).rotateX(-Math.PI / 2);
      this.eliteRings = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.5, depthWrite: false, depthTest: false }), 200); this.eliteRings.renderOrder = 2;
      this.eliteRings.count = 0; this.eliteRings.frustumCulled = false; this.scene.add(this.eliteRings); }
    this.shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), CAPACITY); this.shadows.count = 0;
    this.boulders = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshToonMaterial({ color: 0x8a8278, gradientMap: toonGradient() }), 32); this.boulders.count = 0; this.boulders.frustumCulled = false; this.boulders.castShadow = true; this.scene.add(this.boulders);
    this.shots = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), 512); this.shots.count = 0;
    this.orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }), 256); this.orbs.count = 0;
    const bar = new THREE.PlaneGeometry(1, 1);
    this.hpBg = new THREE.InstancedMesh(bar, new THREE.MeshBasicMaterial({ color: 0x100e17, toneMapped: false, depthTest: false, transparent: true }), CAPACITY); this.hpBg.count = 0; this.hpBg.renderOrder = 10;
    const fg = new THREE.PlaneGeometry(1, 1); fg.translate(0.5, 0, 0);
    this.hpFg = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false, transparent: true }), CAPACITY); this.hpFg.count = 0; this.hpFg.renderOrder = 11;
    // Lost-health trail: a pale segment behind the bar that drains after the hit.
    this.hpTr = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: 0xffdf9c, toneMapped: false, depthTest: false, transparent: true, opacity: 0.85 }), CAPACITY); this.hpTr.count = 0; this.hpTr.renderOrder = 10.5; this.hpTr.frustumCulled = false; this.scene.add(this.hpTr);
    this.parts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 600); this.parts.count = 0;
    for (const im of [this.shadows, this.shots, this.orbs, this.hpBg, this.hpFg, this.parts]) { im.frustumCulled = false; this.scene.add(im); }

    // Double stroke remains visible on dark soil, white snow and brightly lit spells.
    this.heroRing = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.50, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2c14e, toneMapped: false, depthWrite: false }));
    const heroRingEdge = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.59, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x151321, depthWrite: false }));
    heroRingEdge.position.y = -0.01; heroRingEdge.renderOrder = 1; this.heroRing.add(heroRingEdge); this.heroRing.renderOrder = 2;
    this.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshBasicMaterial({ color: 0xf2e08a, transparent: true, opacity: 0.25, depthWrite: false }));
    this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    this.scene.add(this.heroRing, this.bubble, this.pillar);
    this.targetRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.9, depthWrite: false }));
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, depthWrite: false }));
    this.scene.add(this.targetRing, this.marker);
    this.markIcon = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: 0xff3a5a }));
    this.markIcon.visible = false; this.scene.add(this.markIcon);
    for (let i = 0; i < 12; i++) {
      const z = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, map: runeTexture(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      z.visible = false; this.zones.push(z); this.scene.add(z);
      const met = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), mat(0x7a3a1a, { emissive: 0xff5a1a }));
      met.visible = false; this.meteors.push(met); this.scene.add(met);
    }
    this.resize();
  }

  /** Switching renderer or battle must not replay obsolete animation particles. */
  resetPresentation(g?:Game|null){
    this.fxEpoch++;this.timing.reset();this.goodWindows=0;this.ipTick=-1;
    this.gen.fill(0);this.lunge.fill(0);this.flash.fill(0);this.atk.fill(0);this.kbT.fill(0);this.abil.fill(0);
    this.pv.length=this.puffs.length=this.coins.length=this.corpses.length=this.smokes.length=0;
    this.hookFx=null;this.shakeT=this.markerT=this.atkT=this.castT=this.pillarT=this.hurtT=this.deathT=this.slashT=this.bastionHurt=0;
    for(const fx of [...this.rings,...this.flashes,...this.spikes]){fx.t=0;fx.mesh.visible=false;}
    this.hideAim();this.lead.x=this.lead.y=0;
    if(g){const h=g.heroId,w=g.w;const x=w.x[h],y=w.y[h];this.target.set(x,0,y);this.camPrev={x,y};}
  }
  /** Current map and theme; setMap() rebuilds the scenery for another chapter. */
  map: MapDef = content.map; theme: 'meadow' | 'winter' | 'ash' | 'swamp' | 'desert' = 'meadow';
  private mapGroup = new THREE.Group();
  private sceneryClock={value:0}; private classicAmbience:THREE.Group|null=null; private reducedMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  private sightStructures:(SightStructure&{fade:{value:number}})[]=[];
  private bastionSight={value:0};
  setMap(m: MapDef, theme: 'meadow' | 'winter' | 'ash' | 'swamp' | 'desert') {
    if (m === this.map && theme === this.theme) return;
    const previousView=this.baseView();this.map = m; this.theme = theme; uSnow.value = theme === 'winter'&&!m.crystals ? 1 : 0;
    if(this.baseView()!==previousView)this.resize();
    this.scene.remove(this.mapGroup);
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
    this.mapGroup.traverse(o=>{const me=o as THREE.Mesh;if(me.geometry)geometries.add(me.geometry);
      const mat=me.material;if(mat)for(const item of Array.isArray(mat)?mat:[mat])if(item!==this.portalMat)materials.add(item);});
    for(const geo of geometries)geo.dispose();for(const mat of materials)mat.dispose();

    this.mapGroup = new THREE.Group(); this.campFire = null; this.portals = []; this.water = null; this.glows = [];this.weather=null;this.deco=[];this.sightStructures=[];this.bastionSight.value=0;this.classicAmbience=null;
    this.buildMap();
    const winter = theme === 'winter';
    const ash = theme === 'ash';
    const swamp = theme === 'swamp', desert = theme === 'desert';
    this.skyDay.set(m.crystals?0x829cce:desert ? 0xe8d2a8 : swamp ? 0xa4b49a : winter ? 0xbcd2e8 : ash ? 0xc89a80 : 0x9fc7e6); this.skyDusk.set(m.crystals?0x4b4f96:desert ? 0xd88a5a : swamp ? 0x6a7a5a : winter ? 0x9a8ac8 : ash ? 0x8a4a3a : 0xe8a070);
  }
  private buildMap() {
    const m = this.map, r = rng(7), halfMap = m.size / 2, G = this.mapGroup, winter = this.theme === 'winter'&&!m.crystals, ash = this.theme === 'ash', swamp = this.theme === 'swamp', desert = this.theme === 'desert'; this.scene.add(G);
    if(m.trainingArena){
      // Flat, open octagonal-inlay court: no foreground building can hide an actor.
      const p=academyCourtPalette[m.trainingArena],n=m.size,h=n/2, palette=new THREE.MeshStandardMaterial({color:p.tiles,roughness:.95});
      const ground=new THREE.Mesh(new THREE.PlaneGeometry(n+90,n+90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:p.outer}));ground.position.y=-.08;G.add(ground);
      const floor=new THREE.Mesh(new THREE.PlaneGeometry(n,n).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:p.ground,roughness:.95}));floor.receiveShadow=true;G.add(floor);
      const grid=new THREE.InstancedMesh(new THREE.BoxGeometry(3.88,.025,3.88),palette,144);
      let k=0;for(let x=-h+2;x<h;x+=4)for(let z=-h+2;z<h;z+=4){
        this.m.compose(this.v.set(x,.009,z),this.q.identity(),this.s.setScalar(1));grid.setMatrixAt(k,this.m);
        grid.setColorAt(k++,new THREE.Color().setScalar(.83+(((x+z+96)%12)/12)*.16));
      }
      grid.receiveShadow=true;G.add(grid);
      const gold=new THREE.MeshBasicMaterial({color:p.inlay,transparent:true,opacity:.78,depthWrite:false});
      const edge=new THREE.MeshStandardMaterial({color:p.wall,roughness:.9});
      const box=(a:number,b:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(a,b,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;G.add(mesh);};
      for(const sign of [-1,1]){
        box(n+2,.45,1.15,0,.20,sign*(h+.6),edge);box(1.15,.45,n+2,sign*(h+.6),.20,0,edge);
        box(n-.6,.025,.15,0,.035,sign*(h-.35),gold);box(.15,.025,n-.6,sign*(h-.35),.035,0,gold);
      }
      for(const radius of [8,14]){
        const ring=new THREE.Mesh(new THREE.RingGeometry(radius-.12,radius,8).rotateX(-Math.PI/2),gold);ring.rotation.y=Math.PI/8;ring.position.y=.04;G.add(ring);
      }
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+Math.PI/4;const glyph=new THREE.Mesh(new THREE.RingGeometry(.64,.90,4).rotateX(-Math.PI/2),gold);
        glyph.position.set(Math.cos(a)*11,.045,Math.sin(a)*11);G.add(glyph);
      }
      for(const x of [-h-1,h+1])for(const z of [-h-1,h+1]){
        box(1.8,1.45,1.8,x,.7,z,edge);box(1.95,.16,1.95,x,1.49,z,edge);
        const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.52,0),new THREE.MeshBasicMaterial({color:p.badge}));gem.position.set(x,2.0,z);G.add(gem);
      }
      return;
    }
    const roadDist = (x: number, y: number) => roadDistOf(m, x, y);
    const field = m.farmPosition ?? farm.positions[Object.keys(maps).find(key => maps[key] === m) as keyof typeof farm.positions] ?? farm.positions.map;
    const onFarm = (x: number, y: number) => Math.hypot(x - field.x, y - field.y) < farm.radius + 1;
    if(m.islands&&m.water){
      const level=m.water.level;
      const water=new THREE.Mesh(new THREE.PlaneGeometry(m.size+180,m.size+180).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:m.water.color}));water.position.y=level;G.add(water);
      const stone=mat(0x4a5553), shore=mat(0x80765b), land=mat(0x55704a), bridge=mat(0xae8251);
      for(const i of m.islands){
        const bank=new THREE.Mesh(new THREE.CylinderGeometry(1.04,.99,.7,56),stone);bank.scale.set(i.rx,1,i.ry);bank.position.set(i.x,-.38,i.y);G.add(bank);
        const lip=new THREE.Mesh(new THREE.CircleGeometry(1.025,56).rotateX(-Math.PI/2),shore);lip.scale.set(i.rx,1,i.ry);lip.position.set(i.x,-.015,i.y);lip.receiveShadow=true;G.add(lip);
        const cap=new THREE.Mesh(new THREE.CircleGeometry(1,56).rotateX(-Math.PI/2),land);cap.scale.set(i.rx,1,i.ry);cap.position.set(i.x,0.01,i.y);cap.receiveShadow=true;G.add(cap);
      }
      for(const b of m.bridges??[]){
        const [ax,ay]=b.from,[bx,by]=b.to,len=Math.hypot(bx-ax,by-ay),n=Math.ceil(len/.85);
        const deck=new THREE.Group();deck.position.set((ax+bx)/2,.035,(ay+by)/2);deck.rotation.y=Math.atan2(bx-ax,by-ay);
        const planks=new THREE.InstancedMesh(new THREE.BoxGeometry(b.width,.18,len/n-.025),bridge,n);
        for(let j=0;j<n;j++){this.m.makeTranslation(0,0,(j+.5)*len/n-len/2);planks.setMatrixAt(j,this.m);planks.setColorAt(j,this.col.setHSL(.095,.24,.76+((j%4)*.055)));}
        planks.receiveShadow=true;deck.add(planks);
        const rail=mat(0x684934);
        for(const side of [-1,1]){
          const edge=new THREE.Mesh(new THREE.BoxGeometry(.17,.14,len),rail);edge.position.set(side*(b.width/2-.12),.22,0);deck.add(edge);
        }
        G.add(deck);
      }
    }
    if(m.islands)addSunkenScenery(G,mat=>decorate(mat,true,{value:0},true));
    // Ground: rolling hills outside the battlefield, dirt roads painted into the vertex colours.
    const gGeo = new THREE.PlaneGeometry(m.size + 240, m.size + 240, 180, 180).rotateX(-Math.PI / 2);
    const pos = gGeo.attributes.position, verge = new Float32Array(pos.count), gcol = new Float32Array(pos.count * 3), c1 = new THREE.Color(m.crystals?0x39547c:desert ? 0xd8b878 : swamp ? 0x5a6a40 : winter ? 0xe6edf4 : ash ? 0x6a605a : 0x78ad43), c2 = new THREE.Color(m.crystals?0x283c65:desert ? 0xc8a062 : swamp ? 0x46553a : winter ? 0xc9d6e4 : ash ? 0x544a46 : 0x468137), c3 = new THREE.Color(m.crystals?0x627fab:desert ? 0xe8cc92 : swamp ? 0x6e7a46 : winter ? 0xf7fafd : ash ? 0x7a6e64 : 0xa0c95b), tmp = new THREE.Color();
    const dirt = new THREE.Color(m.crystals?0x8cacc8:desert ? 0xa8845a : swamp ? 0x7a6040 : winter ? 0x9a8e86 : ash ? 0x8a3a22 : 0xd2b17c), dirtD = new THREE.Color(m.crystals?0x4e739c:desert ? 0xb8925e : swamp ? 0x4e4a32 : winter ? 0xb8bcc4 : ash ? 0x5a4038 : 0xa38656), rock = new THREE.Color(m.crystals?0x263956:desert ? 0xb08048 : swamp ? 0x3a4632 : winter ? 0xaab4c4 : ash ? 0x3e3634 : 0x4f7a3e);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - halfMap + 6);
      const n = Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.041 + z * 0.057) * 0.8;
      const rd = roadDist(x, z), onRoad = rd < 3.6;
      verge[i] = Math.min(1, Math.max(0, (Math.min(rd - 4.2, Math.hypot(x, z) - m.plazaRadius - 1.5) - 1.2) / 3.4));
      pos.setY(i, (onRoad ? 0 : (r() - 0.5) * 0.25) + Math.min(18, edge * edge * 0.04 + edge * (0.5 + n * 0.3)));
      tmp.copy(c1).lerp(n > 0 ? c3 : c2, Math.min(1, Math.abs(n) * 0.25)).offsetHSL(0, 0, (r() - 0.5) * 0.015);
      if (edge > 4) tmp.lerp(rock, Math.min(1, (edge - 4) / 10));
      if (rd < 4.2) tmp.lerp(rd < 2.4 ? dirt : dirtD, rd < 2.4 ? 1 : Math.max(0, (4.2 - rd) / 1.8));
      gcol[i * 3] = tmp.r; gcol[i * 3 + 1] = tmp.g; gcol[i * 3 + 2] = tmp.b;
    }
    gGeo.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
    gGeo.setAttribute('aVerge', new THREE.BufferAttribute(verge, 1));
    gGeo.computeVertexNormals();
    const gm = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() });
    // Ground detail without textures: two octaves of value noise, slow cloud shadows, and glints on snow.
    gm.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.uTime; sh.uniforms.uBiome = { value: winter ? 1 : ash ? 2 : swamp ? 3 : desert ? 4 : 0 };
      sh.uniforms.uMeadow = { value: m === maps.map ? 1 : 0 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; varying float vOffRoad; attribute float aVerge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xz; vOffRoad = aVerge;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vW; varying float vOffRoad; uniform float uTime; uniform float uBiome; uniform float uMeadow;
        float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float dn = vn(vW * 0.85) * 0.45 + vn(vW * 2.7) * 0.25 + vn(vW * 0.16) * 0.6;
        diffuseColor.rgb *= 0.84 + dn * 0.2;
        float cl = smoothstep(0.5, 0.78, vn(vW * 0.03 + vec2(uTime * 0.011, uTime * 0.006)) * 0.7 + vn(vW * 0.07 - vec2(uTime * 0.008, 0.0)) * 0.3);
        diffuseColor.rgb *= 1.0 - cl * 0.17;
        if (uBiome == 1.0) {
          float windDrift = smoothstep(0.32, 0.72, vn(vW * vec2(0.32, 0.78)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.81, 1.0), windDrift * vOffRoad * 0.22);
        } else if (uBiome == 2.0) {
          // Fine warm seams in the ash, never crossing a lane or the plaza.
          float plate = vn(vW * 0.17 + vec2(vn(vW * 0.46), vn(vW * 0.39)) * 0.58);
          float vein = (1.0 - smoothstep(0.009, 0.049, abs(plate - 0.45))) * smoothstep(0.37, 0.64, vn(vW * 0.08));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.18, 0.04), vein * vOffRoad * 0.52);
        } else if (uBiome == 3.0) {
          float wet = smoothstep(0.49, 0.78, vn(vW * 0.23));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.64, 0.83, 0.84), wet * vOffRoad * 0.72);
        } else if (uBiome == 4.0) {
          float ripple = sin(vW.y * 3.25 + vW.x * 1.05 + vn(vW * 0.21) * 2.9);
          diffuseColor.rgb *= 1.0 + ripple * vOffRoad * 0.052;
        } else {
          float tuft = smoothstep(0.65, 0.88, vn(vW * 2.05)) * vn(vW * 0.29);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.16, 1.1, 0.78), tuft * vOffRoad);
          if (uMeadow > 0.5) {
            // World-space meadow cloth: irregular emerald patches and small, sparse
            // strokes of bent grass. The real lane/plaza verge attribute masks
            // them off the dirt; never adds geometry, decoration or collision.
            float meadowPatch = smoothstep(0.28, 0.70, vn(vW * 0.24));
            diffuseColor.rgb *= mix(vec3(0.82, 0.86, 0.76), vec3(1.10, 1.08, 0.94), meadowPatch) * vOffRoad + vec3(1.0 - vOffRoad);
            vec2 cell = floor(vW * 0.56), f = fract(vW * 0.56);
            float seed = h21(cell);
            vec2 q = f - vec2(0.28 + fract(seed * 7.31) * 0.44, 0.30 + fract(seed * 13.71) * 0.40);
            q.x += (seed - 0.5) * q.y * 0.7;
            float aa = clamp(max(fwidth(q.x), fwidth(q.y)), 0.012, 0.095);
            float stem = (1.0 - smoothstep(0.022, 0.022 + aa, abs(q.x + q.y * 0.16))) * smoothstep(-0.03, 0.0, q.y) * (1.0 - smoothstep(0.16, 0.19 + aa, q.y));
            float side = (1.0 - smoothstep(0.021, 0.021 + aa, abs(abs(q.x) - q.y * 0.65))) * smoothstep(0.01, 0.045, q.y) * (1.0 - smoothstep(0.10, 0.14 + aa, q.y));
            float clump = max(stem, side * 0.85) * step(0.53, seed) * vOffRoad * (1.0 - smoothstep(0.08, 0.15, aa));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.70, 0.79, 0.61), clump * 0.75);
          }
        }`);
    };
    // The ground is split into 6x6 tiles that share one vertex buffer, so off-screen tiles are culled.
    { const SEG = 180, T = 30, src = gGeo.index!.array, side = (m.size + 240) / 2;
      for (let ty = 0; ty < SEG / T; ty++) for (let tx = 0; tx < SEG / T; tx++) {
        const idx: number[] = [];
        for (let iy = ty * T; iy < (ty + 1) * T; iy++) for (let ix = tx * T; ix < (tx + 1) * T; ix++) { const q = (iy * SEG + ix) * 6; for (let k = 0; k < 6; k++) idx.push(src[q + k]); }
        const tg = new THREE.BufferGeometry();
        for (const nm of ['position', 'normal', 'color', 'uv', 'aVerge']) if (gGeo.attributes[nm]) tg.setAttribute(nm, gGeo.attributes[nm]);
        tg.setIndex(idx);
        const cs = (m.size + 240) / (SEG / T), cx = -side + (tx + 0.5) * cs, cz = -side + (ty + 0.5) * cs;
        tg.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 9, cz), cs * 0.75 + 10);
        tg.boundingBox = new THREE.Box3(new THREE.Vector3(cx - cs / 2, -1, cz - cs / 2), new THREE.Vector3(cx + cs / 2, 19, cz + cs / 2));
        const tile = new THREE.Mesh(tg, gm); tile.receiveShadow = true; if(!m.islands)G.add(tile);else tg.dispose();
      } }
    const vmat = (cutaway=false,fade={value:0}) => decorate(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }),cutaway,fade);
    const add = (geo: THREE.BufferGeometry, x: number, z: number, ry = 0, cutaway=false) => {
      const fade={value:0};if(cutaway){geo.computeBoundingBox();const bounds=geo.boundingBox!;this.sightStructures.push({x,z,radius:Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z)),height:bounds.max.y,fade});}
      const o = new THREE.Mesh(geo, vmat(cutaway,fade)); o.position.set(x, 0, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; G.add(o); return o; };
    // Road edge stones.
    const edgeStones = new THREE.InstancedMesh(edgeStoneGeo(), vmat(), 700); let ne = 0;
    for (const g of m.gates) {
      const gate = gateGeo(), [gx, gy] = g.road[0];
      add(gate, gx, gy, Math.atan2(-gx, -gy),true);
      // Portal: a swirling violet vortex inside the gate arch (shader on one quad).
      this.portalMat ??= new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: this.uTime },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime; varying vec2 vUv;
          void main(){ vec2 p = (vUv - 0.5) * 2.0; p.y *= 0.85; float r = length(p), a = atan(p.y, p.x);
            float sp = sin(a * 3.0 + r * 9.0 - uTime * 3.5) * 0.5 + 0.5, sp2 = sin(a * 5.0 - r * 14.0 + uTime * 2.3) * 0.5 + 0.5;
            vec3 c = mix(vec3(0.22, 0.04, 0.45), vec3(0.62, 0.3, 0.95), sp * 0.7 + sp2 * 0.3) + vec3(0.8, 0.6, 1.0) * smoothstep(0.3, 0.0, r) * 0.35;
            float al = smoothstep(1.0, 0.75, r) * (0.35 + sp * 0.3);
            gl_FragColor = vec4(c * al, al); }`,
      });
      const vortex = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.6), this.portalMat);
      vortex.position.set(gx, 2.95, gy); vortex.rotation.y = Math.atan2(-gx, -gy); G.add(vortex);
      for (let i = 0; i < g.road.length - 1; i++) {
        const [ax, ay] = g.road[i], [bx, by] = g.road[i + 1], len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
        for (let d = 0; d < len && ne < 700; d += 2.2 + r() * 1.5) for (const sd of [-1, 1]) {
          const x = ax + (bx - ax) * d / len + nx * sd * (3.3 + r() * 0.5), y = ay + (by - ay) * d / len + ny * sd * (3.3 + r() * 0.5);
          if (onFarm(x, y) || Math.hypot(x, y) < m.plazaRadius + 1 || roadDist(x, y) < 3) continue;
          const sc = 0.6 + r() * 0.7;
          this.m.compose(this.v.set(x, 0.05, y), this.q.setFromAxisAngle(UP, r() * 6), this.s.setScalar(sc)); edgeStones.setMatrixAt(ne++, this.m);
        }
      }
    }
    edgeStones.count = Math.floor(ne / 4); edgeStones.receiveShadow = true; if(!m.islands)G.add(edgeStones);else edgeStones.dispose(); // only a few stones: keep the roads clean
    const pm = mat(m.crystals?0x8198b5:desert ? 0xe1c99c : swamp ? 0x9c9f82 : winter ? 0xaab6cb : ash ? 0x997968 : 0xb9b2a4);
    // Paving: rings of flagstones around the Bastion, each stone a slightly different shade, dark mortar between.
    pm.onBeforeCompile = sh => {
      sh.uniforms.uSnow = { value: winter ? 1 : 0 };
      sh.uniforms.uPlazaR = { value: m.plazaRadius };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform float uSnow; uniform float uPlazaR;
        float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${CLASSIC_PLAZA_STONE_FRAGMENT}`);
    };
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(m.plazaRadius, m.plazaRadius + 1, 0.2, 48), pm); plaza.position.y = 0.05; plaza.receiveShadow = true; G.add(plaza);
    for (let k = 1; k < 2; k++) { const ringStone = new THREE.Mesh(new THREE.RingGeometry(6 + k * 4, 6.4 + k * 4, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: winter ? 0x9aa0ac : 0xa8946a })); ringStone.position.y = 0.16; G.add(ringStone); }
    const curb = new THREE.Mesh(new THREE.TorusGeometry(m.plazaRadius + 0.3, 0.3, 5, 64).rotateX(Math.PI / 2), mat(0xa8a090)); curb.position.y = 0.12; curb.receiveShadow = true; G.add(curb);
    for (const l of lanternsOf(m)) { add(lanternGeo(), l.x, l.y); this.addGlow(l.x, 2.75, l.y, 2.6); }
    const f = m.fountain;
    { const pad = new THREE.Mesh(new THREE.CylinderGeometry(f.radius + 1.6, f.radius + 2.1, 0.16, 40), pm); pad.position.set(f.x, 0.04, f.y); pad.receiveShadow = true; G.add(pad); } // paved ring on the meadow
    add(fountainGeo(f.radius), f.x, f.y);
    // Fountain jet: droplets thrown up from the centre that arc back into the basin.
    { const n = 46, a = new Float32Array(n * 3), rr = rng(5); for (let i = 0; i < n; i++) { a[i * 3] = rr() * 6.283; a[i * 3 + 1] = 0.6 + rr() * 0.6; a[i * 3 + 2] = rr(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const spray = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: this.uTime, uC: { value: new THREE.Vector3(f.x, 0, f.y) }, uS: { value: 5.5 * Math.min(2, devicePixelRatio) } },
        vertexShader: `uniform float uTime, uS; uniform vec3 uC; varying float vA;
          void main() { float t = fract(uTime * 0.7 + position.z); float r = t * 1.7 * position.y;
            vec3 p = uC + vec3(cos(position.x) * r, 1.55 + t * 2.4 * position.y - t * t * 3.0, sin(position.x) * r);
            vA = 1.0 - t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = uS; }`,
        fragmentShader: `varying float vA; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.85, 0.95, 1.0, vA * 0.8 * smoothstep(0.5, 0.1, d)); }` }));
      spray.frustumCulled = false; G.add(spray); }
    // Bastion windows glow with the lanterns.
    { const br = m.bastion.radius, d = br * 0.58 + 0.35; for (let i = 0; i < 4; i++) for (const j of [-1, 1]) { const a = i * Math.PI / 2; this.addGlow(m.bastion.x + Math.sin(a) * d + Math.cos(a) * j * 0.8, 6.4, m.bastion.y + Math.cos(a) * d - Math.sin(a) * j * 0.8, 1.4); } }
    // Water: slow concentric ripples and a soft sky highlight (tiny shader, no textures).
    const water = new THREE.Mesh(new THREE.CircleGeometry(f.radius * 0.9, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, uniforms: { uTime: this.uTime },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vP;
        void main(){ float r = length(vP); float rip = sin(r * 3.2 - uTime * 1.6) * 0.5 + 0.5;
          vec3 deep = vec3(0.16, 0.45, 0.72), shallow = vec3(0.42, 0.74, 0.95);
          vec3 c = mix(deep, shallow, smoothstep(0.0, 4.5, r) * 0.55 + rip * 0.18);
          c += vec3(0.9, 0.97, 1.0) * smoothstep(0.93, 1.0, rip) * 0.12;
          gl_FragColor = vec4(c, 0.88); }`,
    })); water.position.set(f.x, 0.42, f.y);
    G.add(water); this.water = water;
    for (const s of m.shops) { const { x, y: z } = housePos(s), ry = Math.atan2(-x, -z); for (const wx of [-1.3, 1.3]) this.addGlow(x + Math.cos(ry) * wx + Math.sin(ry) * 2.1, 2.2, z - Math.sin(ry) * wx + Math.cos(ry) * 2.1, 1.7); add(shopGeo(s.id), x, z, ry,true); }
    if(m.crystals){
      // Use the authored lane vertices for paved paths instead of relying on
      // interpolated terrain colors. Join the segments around the same curve.
      const border=new THREE.MeshStandardMaterial({color:0x4e729b,roughness:.85}),surface=new THREE.MeshStandardMaterial({color:0x91aecd,roughness:.92});
      const lanes=m.gates.flatMap(g=>g.road.slice(1).map((b,i)=>({a:g.road[i],b})));
      for(const [width,yy,mat] of [[4.6,.035,border],[3.7,.045,surface]] as const){
        const strips=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,lanes.length);
        const joints=new THREE.InstancedMesh(new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),mat,lanes.length);
        for(const [i,{a:[x,z],b:[nx,nz]}] of lanes.entries()){
          const len=Math.hypot(nx-x,nz-z),yaw=Math.atan2(nx-x,nz-z);
          this.m.compose(this.v.set((x+nx)/2,yy,(z+nz)/2),this.q.setFromAxisAngle(UP,yaw),this.s.set(width,1,len+.03));strips.setMatrixAt(i,this.m);
          this.m.compose(this.v.set(nx,yy+.002,nz),this.q.identity(),this.s.set(width/2,1,width/2));joints.setMatrixAt(i,this.m);
        }
        strips.receiveShadow=joints.receiveShadow=true;G.add(strips,joints);
      }
      const foot=new THREE.MeshStandardMaterial({color:0x354865,roughness:.9});
      const gem=new THREE.MeshStandardMaterial({color:0x73c5e6,emissive:0x235c8e,emissiveIntensity:.45,roughness:.32,metalness:.12,flatShading:true});
      const tip=new THREE.MeshStandardMaterial({color:0xb4eaff,emissive:0x4c91c7,emissiveIntensity:.38,roughness:.25,flatShading:true});
      const bases=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,.18,18),foot,m.crystals.length);
      const bodies=new THREE.InstancedMesh(new THREE.CylinderGeometry(.66,.82,1.85,5),gem,m.crystals.length);
      const tops=new THREE.InstancedMesh(new THREE.ConeGeometry(.66,1.05,5),tip,m.crystals.length);
      for(const [i,c] of m.crystals.entries()){
        this.m.compose(this.v.set(c.x,.1,c.y),this.q.identity(),this.s.set(c.r,1,c.r));bases.setMatrixAt(i,this.m);
        this.m.compose(this.v.set(c.x,c.r*.93,c.y),this.q.identity(),this.s.setScalar(c.r));bodies.setMatrixAt(i,this.m);
        this.m.compose(this.v.set(c.x,c.r*2.37,c.y),this.q.identity(),this.s.setScalar(c.r));tops.setMatrixAt(i,this.m);
      }
      bodies.castShadow=tops.castShadow=true;G.add(bases,bodies,tops);
    }
    // Forest: conifers and round trees, bushes and rocks, kept clear of the plaza and roads.
    const conifers = new Chunked(coniferGeo(winter, ash, swamp, desert), vmat(true)), rounds = new Chunked(roundTreeGeo(winter, ash, swamp, desert), vmat(true));
    const bushes = new Chunked(bushGeo(), vmat()), rocks = new Chunked(new THREE.DodecahedronGeometry(0.9, 0), mat(0x8a8a8a));
    let nc = 0, nr = 0, nb = 0, k = 0;
    const lift = (x: number, y: number) => { const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - halfMap + 6); return { edge, h: Math.min(18, edge * edge * 0.04 + edge * 0.5) }; };
    for (const t of treesOf(m)) { // the same trees the simulation collides with
      const { h } = lift(t.x, t.y), sc = t.s;
      this.m.compose(this.v.set(t.x, h, t.y), this.q.setFromAxisAngle(UP, r() * 6), this.s.set(sc, sc * (0.85 + r() * 0.4), sc));
      if (desert) this.col.setHSL(0.12, 0.12, 0.86 + r() * 0.12); else if (swamp) this.col.setHSL(0.2, 0.16, 0.74 + r() * 0.16); else if (winter) this.col.setHSL(0.58, 0.1, 0.92 + r() * 0.08); else if (ash) this.col.setHSL(0.06, 0.1, 0.85 + r() * 0.15); else this.col.setHSL(0.3, 0.08, 0.94 + r() * 0.06);
      if (!t.round) { conifers.setMatrixAt(nc, this.m); conifers.setColorAt(nc++, this.col); } else { rounds.setMatrixAt(nr, this.m); rounds.setColorAt(nr++, this.col); }
    }
    for (let i = 0; i < 3000 && (nb < 50 || k < 40); i++) { // bushes and rocks: decoration only, walkable
      const x = (r() - 0.5) * (m.size + 70), y = (r() - 0.5) * (m.size + 70);
      if (!landAt(m,x,y) || onFarm(x, y) || Math.hypot(x, y) < m.plazaRadius + 4 || roadDist(x, y) < 6 || Math.hypot(x - m.fountain.x, y - m.fountain.y) < m.fountain.radius + 3) continue;
      const { edge, h } = lift(x, y), sc = 0.7 + r() * 0.7;
      this.m.compose(this.v.set(x, h, y), this.q.setFromAxisAngle(UP, r() * 6), this.s.set(sc, sc * 0.8, sc));
      if (nb < 50 && edge < 6 && !ash && r() < 0.5) { this.col.setHSL(winter ? 0.58 : 0.3, winter ? 0.2 : 0.08, 0.94); bushes.setMatrixAt(nb, this.m); bushes.setColorAt(nb++, this.col); }
      else if (k < 40 && r() < 0.1) rocks.setMatrixAt(k++, this.m);
    }
    conifers.count = nc; rounds.count = nr; bushes.count = nb; rocks.count = k;
    // Beyond the battlefield: a dense, taller forest on the rim hills (decoration only, out of reach, no shadows).
    if(!m.islands){ const n = PHONE ? 360 : 700, far = new Chunked(coniferGeo(winter, ash, swamp, desert), vmat(true)); let nf = 0;
      for (let i = 0; i < n * 6 && nf < n; i++) {
        const x = (r() - 0.5) * (m.size + 230), y = (r() - 0.5) * (m.size + 230), d = Math.max(Math.abs(x), Math.abs(y));
        if (d < halfMap + 36 || roadDist(x, y) < 8) continue;
        const { h } = lift(x, y), sc = 1.3 + r() * 0.9;
        this.m.compose(this.v.set(x, h - 0.2, y), this.q.setFromAxisAngle(UP, r() * 6), this.s.set(sc, sc * (0.9 + r() * 0.5), sc));
        if (desert) this.col.setHSL(0.12, 0.12, 0.86 + r() * 0.12); else if (swamp) this.col.setHSL(0.2, 0.16, 0.74 + r() * 0.16); else if (winter) this.col.setHSL(0.58, 0.1, 0.85 + r() * 0.12); else if (ash) this.col.setHSL(0.06, 0.1, 0.8 + r() * 0.15); else this.col.setHSL(0.3, 0.12, 0.75 + r() * 0.2);
        far.setMatrixAt(nf, this.m); far.setColorAt(nf++, this.col);
      }
      far.count = nf; far.build(G, false, true); }
    // Split into map cells so the camera and the shadow map skip whatever is off screen.
    const foliageFallback=new THREE.Group();G.add(foliageFallback);
    conifers.build(foliageFallback, true, true); rounds.build(foliageFallback, true, true); bushes.build(G, false, true); rocks.build(G, true, true);
    if(!winter&&!ash&&!swamp&&!desert&&!m.crystals&&!m.islands){
      const treeList=treesOf(m),decorR=rng(71231+m.size);
      void Promise.all([paintedTexture('pine'),paintedTexture('oak'),paintedTexture('firCluster'),paintedTexture('broadleaf'),paintedTexture('flowers')]).then(([pine,oak,firs,broadleaf,flowers])=>{
        if(this.mapGroup!==G)return;
        const billboard=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
        const paints=[pine,oak,firs,broadleaf].map(t=>new Chunked(billboard,paintedMaterial(t)));
        const cover=new Chunked(billboard,paintedMaterial(flowers));
        const shadows=new Chunked(new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x152c19,transparent:true,opacity:.22,depthWrite:false}));
        const group=new THREE.Group(),counters=[0,0,0,0];let n=0,ns=0;
        const mx=new THREE.Matrix4(),pos=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),rotation=q.setFromAxisAngle(UP,Math.PI/4),identity=new THREE.Quaternion();
        for(const t of treeList){
          const cluster=Math.abs(Math.round(t.x*53+t.y*31))%5===0,idx=t.round?(cluster?3:1):(cluster?2:0),sc=t.s,{h}=lift(t.x,t.y);
          // Exact same tree base and canopy footprint; only the rendered silhouette changes.
          mx.compose(pos.set(t.x,h-.06,t.y),rotation,scale.set(sc*(cluster?4.05:t.round?3.7:3.25),sc*(t.round?4.65:5.17),1));paints[idx].setMatrixAt(counters[idx]++,mx);
          mx.compose(pos.set(t.x-.10,h+.025,t.y-.10),identity,scale.set(sc*1.34,1,sc*1.08));shadows.setMatrixAt(ns++,mx);
          if(n<(PHONE?480:900)&&Math.abs(t.x)<halfMap-4&&Math.abs(t.y)<halfMap-4){
            const a=decorR()*Math.PI*2,d=1.5+decorR()*1.5,x=t.x+Math.cos(a)*d,y=t.y+Math.sin(a)*d;
            if(landAt(m,x,y)&&!onFarm(x,y)&&Math.hypot(x,y)>m.plazaRadius+2.5&&roadDist(x,y)>3.7&&Math.hypot(x-m.fountain.x,y-m.fountain.y)>m.fountain.radius+2.2){
              const z=lift(x,y).h,sz=1.1+decorR()*.65;
              mx.compose(pos.set(x,z+.015,y),rotation,scale.set(sz,sz*.78,1));cover.setMatrixAt(n++,mx);
            }
          }
        }
        paints.forEach((a,i)=>{a.count=counters[i];a.build(group,false,false);});
        shadows.count=ns;shadows.build(group,false,false);cover.count=n;cover.build(group,false,false);
        G.add(group);group.name='painted-meadow';foliageFallback.visible=false;
      }).catch(()=>{/* original polygon forest stays available */});
    }
    // (No grass tufts or flowers: a calmer, more laconic ground.)
    if (swamp && !m.islands) { // murky pools with lily pads along the boardwalks and in the grass (decoration, walkable)
      const n = 70, pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2c4438, transparent: true, opacity: 0.88, depthWrite: false }), n);
      const lily = new THREE.InstancedMesh(new THREE.CircleGeometry(0.28, 8, 0.4, Math.PI * 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5e8a3a }), n * 3);
      let np = 0, nl = 0;
      for (let i = 0; i < 4000 && np < n; i++) {
        const x = (r() - 0.5) * (m.size - 8), y = (r() - 0.5) * (m.size - 8), rd = roadDist(x, y);
        if (onFarm(x, y) || Math.hypot(x, y) < m.plazaRadius + 5 || rd < 4.5 || Math.hypot(x - m.fountain.x, y - m.fountain.y) < m.fountain.radius + 5 || m.shops.some(sh => Math.hypot(x - sh.x, y - sh.y) < 8)) continue;
        if (rd > 14 && r() < 0.6) continue; // most pools hug the roads
        const sc = 1.4 + r() * 2.4, { h } = lift(x, y);
        this.m.compose(this.v.set(x, h + 0.05, y), this.q.setFromAxisAngle(UP, r() * 6), this.s.set(sc, 1, sc * (0.6 + r() * 0.5))); pool.setMatrixAt(np++, this.m);
        for (let k = 0; k < 3 && nl < n * 3; k++) if (r() < 0.6) { const a = r() * 6.28, d = r() * sc * 0.6; this.m.compose(this.v.set(x + Math.cos(a) * d, h + 0.07, y + Math.sin(a) * d), this.q.setFromAxisAngle(UP, r() * 6), this.s.setScalar(0.7 + r() * 0.7)); lily.setMatrixAt(nl++, this.m); }
      }
      pool.count = np; lily.count = nl; pool.receiveShadow = true; G.add(pool, lily);
    }
    // Same authored farm radius and crop beds as flat view; open central combat aisle, no collision props.
    if(!m.islands){
      const parts: [THREE.BufferGeometry, number][] = [
        [new THREE.RingGeometry(farm.radius - 0.22, farm.radius, 48).rotateX(-Math.PI / 2).translate(0, 0.16, 0), 0xffce43]
      ];
      const fieldArt=classicFarmArt(farm.radius);
      for(const [i,b] of fieldArt.beds.entries())parts.push([new THREE.PlaneGeometry(b.halfWidth*2,b.depth).rotateX(-Math.PI/2).translate(0,.075,b.y),i%2?0x7a5b36:0x80613a]);
      for(const [i,p] of fieldArt.crops.entries()){
        const stem=p.height*.85;
        parts.push([new THREE.CylinderGeometry(.045,.075,stem,5).translate(p.x,stem/2,p.y),0xb99531],
          [new THREE.OctahedronGeometry(.18).scale(1,1.85,1).translate(p.x,stem+.12,p.y),i%3===0?0xf4ce68:i%3===1?0xeac053:0xe2b044]);
      }
      const plot = new THREE.Mesh(merge(parts), vmat());
      plot.position.set(field.x, 0, field.y); plot.receiveShadow = true; G.add(plot);
    }
    { const cp = (m as { camp?: { x: number; y: number; radius: number } }).camp; if (cp) { // neutral camp: a campfire ring, logs and a rough tent
      const { h } = lift(cp.x, cp.y), parts: [THREE.BufferGeometry, number][] = [];
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; parts.push([new THREE.DodecahedronGeometry(0.26, 0).translate(Math.cos(a) * 0.75, 0.15, Math.sin(a) * 0.75), 0x7a7470]); }
      parts.push([new THREE.CylinderGeometry(0.09, 0.09, 1.2, 5).rotateZ(Math.PI / 2).rotateY(0.6).translate(0, 0.2, 0), 0x5a3a22], [new THREE.CylinderGeometry(0.09, 0.09, 1.2, 5).rotateZ(Math.PI / 2).rotateY(-0.6).translate(0, 0.25, 0), 0x5a3a22],
        [new THREE.ConeGeometry(2.0, 2.4, 4).rotateY(Math.PI / 4).translate(-3.6, 1.2, -2.4), 0x8a6a48], [new THREE.CylinderGeometry(0.18, 0.18, 2.6, 5).translate(3.2, 1.3, -2.8), 0x5a3a22], [new THREE.BoxGeometry(1.0, 0.7, 0.05).translate(3.75, 2.2, -2.8), 0xb03a2a]);
      for (let i = 0; i < 3; i++) { const a = 0.8 + i * 2.1; parts.push([new THREE.CylinderGeometry(0.28, 0.32, 0.5, 7).rotateZ(Math.PI / 2).rotateY(a).translate(Math.cos(a) * 2.2, 0.28, Math.sin(a) * 2.2), 0x6a4a30]); }
      const o = new THREE.Mesh(merge(parts), vmat()); o.position.set(cp.x, h, cp.y); o.castShadow = o.receiveShadow = true; G.add(o);
      this.addGlow(cp.x, h + 0.7, cp.y, 2.6);
      // Live flame: two additive tongues that flicker (animated in render), plus rising smoke.
      const fire = new THREE.Group(), fm = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      fire.add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 7).translate(0, 0.45, 0), fm(0xff7a1a)), new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 6).translate(0, 0.3, 0), fm(0xffe08a)));
      fire.position.set(cp.x, h + 0.2, cp.y); G.add(fire); this.campFire = fire;
    } }
    this.classicAmbience=livingBastion(m,this.sceneryClock);G.add(this.classicAmbience);
    this.buildWeather(winter, ash, swamp, desert);
  }
  /** Warm light around lanterns and windows; brighter at dusk (sprites, no real lights). */
  private glows: THREE.Sprite[] = [];
  private glowMat: THREE.SpriteMaterial | null = null;
  private addGlow(x: number, h: number, z: number, size: number) {
    this.glowMat ??= new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffb860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 });
    const sp = new THREE.Sprite(this.glowMat); sp.position.set(x, h, z); sp.scale.setScalar(size); this.mapGroup.add(sp); this.glows.push(sp);
  }
  /** Falling snow (winter) or drifting pollen (meadow) in a box that wraps around the camera's target. */
  private weather: THREE.Points | null = null; private wCenter = { value: new THREE.Vector3() };
  private buildWeather(winter: boolean, ash = false, swamp = false, desert = false) {
    const n = desert ? (PHONE ? 220 : 420) : swamp ? (PHONE ? 140 : 260) : winter ? (PHONE ? 420 : 900) : ash ? (PHONE ? 220 : 420) : (PHONE ? 90 : 180), pos = new Float32Array(n * 3), r = rng(11);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 70; pos[i * 3 + 1] = r() * 26; pos[i * 3 + 2] = (r() - 0.5) * 70; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: this.uTime, uC: this.wCenter, uFall: { value: desert ? 0.35 : swamp ? 0.08 : winter ? 2.2 : ash ? 0.7 : 0.25 }, uSize: { value: (desert ? 3.0 : swamp ? 5.0 : winter ? 4.0 : 3.5) * Math.min(2, devicePixelRatio) }, uCol: { value: new THREE.Color(desert ? 0xf4dca8 : swamp ? 0xd8ff6a : winter ? 0xffffff : ash ? 0xff8a3a : 0xfff2b0) }, uA: { value: desert ? 0.7 : swamp ? 0.95 : winter ? 0.85 : ash ? 0.8 : 0.55 } },
      vertexShader: `uniform float uTime, uFall, uSize; uniform vec3 uC; varying float vA;
        void main() { vec3 p = position; float k = 0.6 + 0.4 * fract(p.x * 7.13);
          p.y = mod(p.y - uTime * uFall * k, 26.0); p.x += sin(uTime * 0.8 + p.z * 0.3) * 0.9; p.z += cos(uTime * 0.6 + p.x * 0.2) * 0.6;
          p.xz = uC.xz + mod(p.xz - uC.xz + 35.0, 70.0) - 35.0;
          vA = smoothstep(0.0, 2.0, p.y) * smoothstep(26.0, 20.0, p.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = uSize * k; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uA; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uCol, uA * vA * smoothstep(0.5, 0.15, d)); }`,
    });
    this.weather = new THREE.Points(geo, mat); this.weather.frustumCulled = false; this.weather.renderOrder = 5; this.mapGroup.add(this.weather);
  }
  private buildBastion() {
    const g = new THREE.Group(), r = this.map.bastion.radius, geo = bastionGeo(r);
    const stone = decorate(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }),true,this.bastionSight);
    this.stoneMat = stone;
    g.add(new THREE.Mesh(geo.stone, stone), new THREE.Mesh(geo.trim, decorate(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }),true,this.bastionSight)));
    const flag=bastionFlag(this.sceneryClock);
    flag.position.set(0, 13.2, 0); flag.name = 'flag'; g.add(flag);
    g.traverse(o => { o.castShadow = true; o.receiveShadow = true; });flag.castShadow=false;
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6).translate(0, 12.6, 0), mat(0x4a3a2a)));
    return g;
  }

  private baseView(){ return Math.min(innerWidth,innerHeight)<600?34:this.map===maps.map?38:28; }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    const view = this.baseView() / this.zoom, a = w / h;
    const halfH = a >= 1 ? view / 2 : view / 2 / a, halfW = halfH * a;
    this.worldPerCssPixel = 2 * halfH / Math.max(1, h);
    // Shadow box sized to the visible ground (the tilted view sees ~1.6x more ground vertically): sharper when zoomed in.
    const ext = Math.min(48, Math.max(14, Math.max(halfW, halfH * 1.6) * 1.15)); Object.assign(this.sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); this.sun.shadow.camera.updateProjectionMatrix();
    Object.assign(this.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    this.camera.updateProjectionMatrix();
  }
  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const ndc = new THREE.Vector3((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1, 0).unproject(this.camera);
    const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
    const t = -ndc.y / dir.y;
    return { x: ndc.x + dir.x * t, y: ndc.z + dir.z * t };
  }
  project(x: number, y: number, h = 0) { const p = this.tv.set(x, h, y).project(this.camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, on: p.z < 1 }; }

  /** Click/tap destination marker. */
  showMarker(x: number, y: number) { this.marker.position.set(x, 0.12, y); this.markerT = 0.8; }
  private ring(x: number, y: number, r: number, color: number, T = 0.45) {
    let slot = this.rings.find(o => o.t <= 0);
    if (!slot) {
      if (this.rings.length >= 24) return;
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      this.scene.add(mesh); slot = { mesh, t: 0, T, r }; this.rings.push(slot);
    }
    slot.t = slot.T = T; slot.r = r; slot.mesh.position.set(x, 0.3, y); (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(color); slot.mesh.visible = true;
  }
  private burst(x: number, y: number, color: number, n: number, speed = 4, up = 4, h = 1, life = 0.5) {
    for (let i = 0; i < n && this.pv.length < 600; i++) {
      const a = Math.random() * Math.PI * 2, sp = speed * (0.5 + Math.random() * 0.8);
      this.pv.push({ x, y: h, z: y, vx: Math.cos(a) * sp, vy: up * (0.75 + Math.random() * 0.6), vz: Math.sin(a) * sp, t: life + Math.random() * 0.3, c: color });
    }
  }
  /** Glowing ground flash (col = false) or a light column rising from the ground (col = true). */
  private glowFx(x: number, y: number, r: number, color: number, T = 0.4, col = false) {
    let f = this.flashes.find(o => o.t <= 0 && o.col === col);
    if (!f) {
      if (this.flashes.length >= 32) return;
      const m = new THREE.MeshBasicMaterial({ color, map: col ? null : glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const geo = col ? new THREE.CylinderGeometry(1, 1, 12, 16, 1, true).translate(0, 6, 0) : new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, m); this.scene.add(mesh); f = { mesh, t: 0, T, r, col }; this.flashes.push(f);
    }
    f.t = f.T = T; f.r = r; f.mesh.visible = true; f.mesh.position.set(x, col ? 0 : 0.35, y); (f.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
  }
  /** Sparks rising and floating (no gravity), for magic. */
  /** Little dust (or snow) puffs at the hero's steps. */
  /** Positions before the latest simulation step and how far the clock is into the next one (set by the game loop). */
  private ipx = new Float32Array(CAPACITY); private ipy = new Float32Array(CAPACITY); private ipTick = -1; alpha = 1;
  beforeStep(g: Game) { this.ipx.set(g.w.x); this.ipy.set(g.w.y); this.ipTick = g.tick + 1; }
  private lerpPos(i: number, x: number, y: number, tick: number) {
    const px = this.ipx[i], py = this.ipy[i];
    if (this.ipTick === tick && Math.abs(x - px) + Math.abs(y - py) < 4) { this.sx[i] = px + (x - px) * this.alpha; this.sy[i] = py + (y - py) * this.alpha; }
    else { this.sx[i] = x; this.sy[i] = y; }
  }
  // Loot coins: pop out of a fallen enemy, bounce once, then fly into the hero.
  private coins: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; s: number }[] = []; private coinMesh: THREE.InstancedMesh | null = null;
  private dropCoins(x: number, z: number, n: number) {
    if (!this.coinMesh) { this.coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12).rotateX(Math.PI / 2.6), new THREE.MeshBasicMaterial({ color: 0xf0a400, toneMapped: false }), 64); this.coinMesh.frustumCulled = false; this.coinMesh.count = 0; this.scene.add(this.coinMesh); }
    for (let k = 0; k < n && this.coins.length < 64; k++) { const a = Math.random() * 6.28, sp = 1.2 + Math.random() * 1.6; this.coins.push({ x, y: 0.8, z, vx: Math.cos(a) * sp, vy: 4 + Math.random() * 2, vz: Math.sin(a) * sp, t: 0, s: Math.random() * 6 }); }
  }
  private drawCoins(dt: number, g: Game) {
    const cm = this.coinMesh; if (!cm) return;
    const h = g.heroId, hx = this.sx[h], hz = this.sy[h]; let n = 0;
    for (const c of this.coins) {
      c.t += dt;
      if (c.t < 0.7) { c.vy -= 16 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; if (c.y < 0.15) { c.y = 0.15; c.vy = Math.abs(c.vy) * 0.45; c.vx *= 0.6; c.vz *= 0.6; } }
      else { // homing: speeds up towards the hero's chest
        const dx = hx - c.x, dy = 1.4 - c.y, dz = hz - c.z, d = Math.hypot(dx, dy, dz), sp = Math.min(d / dt, 5 + (c.t - 0.7) * 34);
        if (d < 0.5 || !g.w.alive[h] || c.t > 2.5) { if (d < 0.5 && this.pv.length < 500) this.sparkle(c.x, c.z, 0.4, 0xffe066, 2, 2, 0.35); c.t = 99; continue; }
        c.x += dx / d * sp * dt; c.y += dy / d * sp * dt; c.z += dz / d * sp * dt; }
      this.m.compose(this.v.set(c.x, c.y, c.z), this.q.setFromAxisAngle(UP, c.s + c.t * 12), this.s.setScalar(1)); cm.setMatrixAt(n++, this.m);
    }
    this.coins = this.coins.filter(c => c.t < 99); cm.count = n; cm.instanceMatrix.needsUpdate = true;
  }
  // Chain hook: a chain shoots out to the target point, then reels back to the hero.
  private boulders!: THREE.InstancedMesh;
  private slowFxT = 0; private buffFxT = 0; private campFire: THREE.Group | null = null; private smokeFxT = 0;
  private hookFx: { x0: number; y0: number; x1: number; y1: number; t: number; hit: boolean } | null = null; private hookMesh: THREE.Group | null = null;
  private drawHook(dt: number, g: Game) {
    const f = this.hookFx; if (!f && !this.hookMesh?.visible) return;
    if (!this.hookMesh) {
      const iron = new THREE.MeshBasicMaterial({ color: 0x8a909a }), G = new THREE.Group();
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1).translate(0, 0, 0.5), iron);
      const head = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 5, 10, Math.PI).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8c0ca }));
      head.name = 'head'; chain.name = 'chain'; G.add(chain, head); this.scene.add(G); this.hookMesh = G;
    }
    const G = this.hookMesh;
    if (!f) { G.visible = false; return; }
    f.t += dt; const T = 0.42, k = f.t < T * 0.45 ? f.t / (T * 0.45) : Math.max(0, 1 - (f.t - T * 0.45) / (T * 0.55));
    if (f.t >= T) { this.hookFx = null; G.visible = false; return; }
    const h = g.heroId, hx = this.sx[h] ?? f.x0, hy = this.sy[h] ?? f.y0, dx = f.x1 - f.x0, dy = f.y1 - f.y0, len = Math.hypot(dx, dy) || 1;
    G.visible = true; G.position.set(hx, 1.0, hy); G.rotation.y = Math.atan2(dx, dy);
    const L = len * k; G.getObjectByName('chain')!.scale.set(1, 1, Math.max(0.01, L)); G.getObjectByName('head')!.position.set(0, 0, L);
  }
  private puffs: { x: number; z: number; t: number; a: number }[] = []; private puffMesh: THREE.InstancedMesh | null = null;
  private puff(x: number, z: number) {
    if (!this.puffMesh) { this.puffMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), 48); this.puffMesh.frustumCulled = false; this.scene.add(this.puffMesh); }
    (this.puffMesh.material as THREE.MeshBasicMaterial).color.setHex(this.theme === 'winter' ? 0xffffff : 0xd8c49a);
    for (let k = 0; k < 2 && this.puffs.length < 48; k++) this.puffs.push({ x: x + (Math.random() - 0.5) * 0.5, z: z + (Math.random() - 0.5) * 0.5, t: 0.55, a: Math.random() * 6 });
  }
  private drawPuffs(dt: number) {
    const pm = this.puffMesh; if (!pm) return;
    let n = 0; for (const p of this.puffs) { p.t -= dt; if (p.t <= 0) continue; const k = 1 - p.t / 0.55;
      this.m.compose(this.v.set(p.x + Math.cos(p.a) * k * 0.4, 0.15 + k * 0.35, p.z + Math.sin(p.a) * k * 0.4), this.q.identity(), this.s.setScalar((0.6 + k * 1.4) * (1 - k * 0.7))); pm.setMatrixAt(n++, this.m); }
    this.puffs = this.puffs.filter(p => p.t > 0); pm.count = n; pm.instanceMatrix.needsUpdate = true;
  }
  private sparkle(x: number, y: number, r: number, color: number, n: number, up = 3, life = 0.8) {
    for (let i = 0; i < n && this.pv.length < 600; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * r;
      this.pv.push({ x: x + Math.cos(a) * rr, y: 0.3 + Math.random(), z: y + Math.sin(a) * rr, vx: 0, vy: up * (0.5 + Math.random()), vz: 0, t: life * (0.6 + Math.random() * 0.6), c: color, g: 0 });
    }
  }
  /** Ice spikes popping out in a ring (Frost Nova). */
  private spikeRing(x: number, y: number, r: number) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      let sp = this.spikes.find(o => o.t <= 0);
      if (!sp) { const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 4), new THREE.MeshLambertMaterial({ color: 0xcdeeff, emissive: 0x2a6a9a, flatShading: true, transparent: true })); this.scene.add(mesh); sp = { mesh, t: 0 }; this.spikes.push(sp); }
      sp.t = 0.7; sp.mesh.visible = true; sp.mesh.position.set(x + Math.cos(a) * r * 0.8, 0, y + Math.sin(a) * r * 0.8); sp.mesh.rotation.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4);
    }
  }
  /** Per-ability visual effect (spec 01 §11): picked by ability id, falls back to a ring. */
  private abilityFx(id: string, hx: number, hy: number, x: number, y: number, col: number) {
    const epoch=this.fxEpoch;const atT = (d: number, f: () => void) => setTimeout(()=>{if(epoch===this.fxEpoch)f();}, d * 1000);
    switch (id) {
      case 'saira_arc':this.ring(x,y,5,0x9de6ff,.45);this.sparkle(x,y,3.7,0xe0f2ff,16,2);break;
      case 'saira_parry':this.ring(hx,hy,3.5,0xa1baf8,.5);this.glowFx(hx,hy,1.4,0xe1f6ff,.8,true);break;
      case 'saira_step':this.sparkle(hx,hy,2.5,0x8fa8ff,18,2,.6);this.glowFx(hx,hy,1.3,0xa3dfff,.5);break;
      case 'saira_moon':this.ring(hx,hy,5.7,0x93dfff,.9);this.sparkle(hx,hy,4.9,0xe5e6ff,28,3,1);break;
      case 'alchemist_flask': this.sparkle(hx,hy,1.4,0x8ce661,14,2,.5);this.glowFx(hx,hy,1.2,0xa9ff69,.35);break;
      case 'alchemist_corrode':this.ring(x,y,5,0x9cdb49,.6);this.glowFx(x,y,5,0x69a82f,.6);this.sparkle(x,y,4.5,0xd0ff7a,18,2);break;
      case 'alchemist_elixir':this.ring(hx,hy,4.7,0x8af0af,.7);this.glowFx(hx,hy,1.6,0xbdf8b3,.9,true);this.sparkle(hx,hy,4,0x99f2b8,25,2,.9);break;
      case 'alchemist_reaction':this.ring(x,y,6,0xccf86d,.65);atT(.65,()=>{this.glowFx(x,y,6,0x92e847,.9);this.burst(x,y,0xc7ff76,26,6,4,.25);});break;
      case 'warrior_smash': this.ring(hx, hy, 3.5, 0xffd76a); this.glowFx(hx, hy, 3.5, 0xffd76a); this.burst(hx, hy, 0xb89a68, 18, 6, 2, 0.3); break;
      case 'warrior_quake': [0, 0.2, 0.4].forEach(d => atT(d, () => { this.ring(hx, hy, 6, 0xd8a060, 0.6); this.burst(hx, hy, 0x8a7a6a, 14, 7, 5, 0.3, 0.7); })); this.glowFx(hx, hy, 6, 0xffb060, 0.7); this.shake(0.35); break;
      case 'warrior_charge': case 'archer_leap': case 'assassin_shadowstep': case 'berserk_leap': this.burst(hx, hy, id === 'assassin_shadowstep' ? 0x6a4a9a : 0xd8c8a8, 16, 3, 2, 0.5, 0.7); if (id === 'berserk_leap') atT(0.35, () => { this.ring(x, y, 4, 0xff7a5a); this.glowFx(x, y, 4, 0xff5a3a); this.burst(x, y, 0x8a6a4a, 20, 7, 4, 0.3); this.shake(0.3); }); break;
      case 'mage_nova': this.spikeRing(hx, hy, 5); this.ring(hx, hy, 5, 0x9fd8ff); this.glowFx(hx, hy, 5, 0x9fd8ff, 0.5); this.sparkle(hx, hy, 5, 0xe0f6ff, 20); break;
      case 'mage_blink': this.burst(hx, hy, 0xb59aff, 18, 3, 3, 1.2); this.glowFx(hx, hy, 2, 0xb59aff, 0.4, true); this.sparkle(hx, hy, 1.5, 0xd8c8ff, 14); break;
      case 'paladin_shield': this.sparkle(hx, hy, 1.6, 0xfff2a0, 24, 4); this.ring(hx, hy, 3.5, 0xfff2a0); this.glowFx(hx, hy, 1.4, 0xfff2a0, 0.6, true); break;
      case 'paladin_intervention': this.ring(0, 0, 9, 0xfff6c0, 0.9); this.glowFx(0, 0, 5, 0xfff2a0, 1.2, true); this.sparkle(0, 0, 8, 0xfff2a0, 50, 5, 1.2); break;
      case 'necro_raise': case 'necro_army': this.sparkle(hx, hy, 3, 0x7dff9a, 30, 3); this.ring(hx, hy, 3, 0x7dff9a); this.glowFx(hx, hy, 3, 0x4aff7a, 0.6); break;
      case 'necro_curse': this.ring(x, y, 4, 0xb06aff, 0.6); this.glowFx(x, y, 4, 0x8a3aff, 0.6); this.sparkle(x, y, 3.5, 0xb06aff, 20, 2); break;
      case 'assassin_backstab': this.burst(hx, hy, 0xff4a6a, 12, 2, 3, 1.2); this.glowFx(hx, hy, 1.5, 0xff4a6a, 0.25); break;
      case 'assassin_clones': this.burst(hx, hy, 0x8a7ad8, 24, 4, 3, 1); this.glowFx(hx, hy, 2.5, 0x8a7ad8, 0.4); break;
      case 'berserk_spin': this.ring(hx, hy, 3, 0xff7a5a, 0.35); this.glowFx(hx, hy, 3, 0xff5a3a, 0.4); break;
      case 'berserk_blood': case 'berserk_frenzy': this.glowFx(hx, hy, 1.3, 0xff3a2a, 0.6, true); this.sparkle(hx, hy, 1.4, 0xff4a3a, id === 'berserk_frenzy' ? 36 : 18, 4); if (id === 'berserk_frenzy') this.shake(0.2); break;
      case 'lera_breath': this.glowFx(hx, hy, 2.2, 0xff6a2a, 0.35); this.burst(hx, hy, 0xff8a3a, 16, 5, 2, 1.2, 0.5); break;
      case 'lera_drake': this.ring(x, y, 2.5, 0xff7a3a, 0.5); this.sparkle(x, y, 1.8, 0xffb04a, 20, 3); break;
      case 'lera_flight': this.ring(x, y, 5, 0xff5a2a, 0.8); this.glowFx(x, y, 5, 0xff6a2a, 0.8); this.sparkle(x, y, 4, 0xffa040, 36, 4, 1.2); this.shake(0.3); break;
      case 'roma_slam': this.ring(hx, hy, 3.5, 0xc8d8f0); this.glowFx(hx, hy, 3.5, 0x9ab8e0, 0.4); this.burst(hx, hy, 0x8a7a6a, 16, 5, 3, 0.3); this.shake(0.2); break;
      case 'roma_mill': this.ring(hx, hy, 5.5, 0xc8d8f0, 0.6); this.glowFx(hx, hy, 5.5, 0x8aa8d0, 0.5); break;
      case 'lancer_lunge': this.burst(hx, hy, 0xd8c8a8, 14, 3, 2, 0.5, 0.6); break;
      case 'lancer_whirl': this.ring(hx, hy, 3.8, 0xffd08a); this.glowFx(hx, hy, 3.8, 0xffb060, 0.4); this.burst(hx, hy, 0xe8d8b8, 14, 6, 2, 0.3); break;
      case 'lancer_skyspear': atT(0.7, () => { this.ring(x, y, 5, 0xffe9a0, 0.6); this.glowFx(x, y, 5, 0xffd84a, 0.6, true); this.burst(x, y, 0xfff2c0, 24, 7, 6, 0.4); this.shake(0.35); }); this.sparkle(x, y, 2, 0xffe9a0, 16, 6, 0.8); break;
      case 'frost_shards': this.glowFx(hx, hy, 1.5, 0xbff0ff, 0.3); break;
      case 'frost_ring': this.spikeRing(hx, hy, 5.5); this.ring(hx, hy, 5.5, 0xbff0ff); this.glowFx(hx, hy, 5.5, 0x9fe8ff, 0.6); this.sparkle(hx, hy, 5, 0xe8fbff, 24); break;
      case 'frost_armor': this.sparkle(hx, hy, 1.6, 0xd8f6ff, 24, 3); this.glowFx(hx, hy, 1.5, 0xbff0ff, 0.6, true); this.ring(hx, hy, 4, 0xbff0ff, 0.5); break;
      case 'frost_blizzard': this.ring(x, y, 7, 0xd8f6ff, 0.8); this.sparkle(x, y, 7, 0xffffff, 40, 2, 1.4); break;
      case 'stone_slam': this.ring(hx, hy, 4, 0xd8c8a0); this.glowFx(hx, hy, 4, 0xc8a878); this.burst(hx, hy, 0x8a7a6a, 20, 6, 3, 0.3); this.shake(0.25); break;
      case 'stone_skin': this.sparkle(hx, hy, 1.6, 0xc8c0b0, 20, 3); this.glowFx(hx, hy, 1.5, 0xd8c8a0, 0.6, true); break;
      case 'stone_golem': this.burst(hx, hy, 0x8a7a6a, 22, 4, 4, 0.4); this.ring(hx, hy, 2.5, 0xd8c8a0); break;
      case 'stone_quake': [0, 0.25, 0.5].forEach(d => atT(d, () => { this.ring(hx, hy, 7, 0xc8a878, 0.6); this.burst(hx, hy, 0x7a6a5a, 16, 8, 4, 0.3); })); this.shake(0.45); break;
      case 'shaman_chain': this.glowFx(hx, hy, 1.8, 0x9affff, 0.3); break;
      case 'shaman_totem': this.glowFx(x, y, 1, 0x7affc8, 0.7, true); this.sparkle(x, y, 2, 0x9affd8, 16, 3); break;
      case 'shaman_wolves': case 'huntress_beast': case 'huntress_pack': this.sparkle(hx, hy, 2.5, id === 'shaman_wolves' ? 0x9fd8ff : 0xe8c08a, 26, 3); this.ring(hx, hy, 2.5, col); break;
      case 'shaman_storm': this.glowFx(x, y, 7, 0x9affff, 0.8); for (let i = 0; i < 5; i++) atT(i * 0.12, () => { const a = Math.random() * 6.28, rr = Math.random() * 5; this.glowFx(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0.5, 0xe0ffff, 0.25, true); }); break;
      case 'engineer_turret': case 'engineer_golem': this.burst(x, y, 0xffc86a, 20, 4, 5, 0.5); this.glowFx(x, y, 2.5, 0xffa040, 0.4); this.ring(x, y, 2.5, 0xffc86a); break;
      case 'engineer_mines': this.burst(x, y, 0x8a8a8a, 10, 3, 3, 0.4); break;
      case 'engineer_repair': this.glowFx(0, 0, 5, 0x7dff9a, 0.9, true); this.sparkle(0, 0, 6, 0xa0ffb0, 30, 4); this.sparkle(hx, hy, 1.4, 0xa0ffb0, 12, 3); break;
      case 'druid_roots': this.ring(x, y, 4, 0x8ad84a, 0.6); this.glowFx(x, y, 4, 0x6ac040, 0.6); this.burst(x, y, 0x6a4a2a, 18, 3, 5, 0.2); this.sparkle(x, y, 4, 0xb0ff7a, 16, 2); break;
      case 'druid_swarm': this.sparkle(x, y, 3, 0xe8ff6a, 24, 1.5, 1.2); break;
      case 'druid_bear': this.glowFx(hx, hy, 1.6, 0xa8ff7a, 0.6, true); this.burst(hx, hy, 0x6aa040, 20, 3, 4, 1); break;
      case 'druid_treant': this.burst(x, y, 0x6a4a2a, 18, 3, 5, 0.3); this.sparkle(x, y, 2.5, 0x9aff7a, 20, 3); this.ring(x, y, 2.5, 0x8ad84a); break;
      case 'huntress_net': this.ring(x, y, 3, 0xe8c08a, 0.5); this.burst(x, y, 0xd8c8a8, 16, 4, 2, 1.2); break;
      case 'huntress_mark': this.glowFx(x, y, 1.6, 0xff3a5a, 0.5); break;
      case 'chrono_slow': this.glowFx(x, y, 6, 0xb0c8ff, 0.6); break;
      case 'chrono_rewind': this.glowFx(hx, hy, 1.4, 0xb0c8ff, 0.7, true); this.sparkle(hx, hy, 1.6, 0xd8e4ff, 24, -2, 0.8); break;
      case 'chrono_haste': this.sparkle(hx, hy, 1.4, 0xb0e0ff, 20, 5, 0.5); this.ring(hx, hy, 2, 0xb0c8ff, 0.3); break;
      case 'chrono_stop': this.ring(x, y, 6, 0xd8e4ff, 0.9); this.glowFx(x, y, 6, 0xb0c8ff, 1.0); this.spikeRing(x, y, 5); this.sparkle(x, y, 6, 0xffffff, 30, 1, 1.4); break;
      default: this.ring(x, y, 3, col); this.glowFx(x, y, 2.5, col, 0.4); this.sparkle(x, y, 2, col, 12);
    }
  }
  /** Feed this tick's core events: attack lunges, hit flashes, death bursts, cast rings, level-up pillar. */
  onEvents(ev: GameEvent[], g: Game) {
    const w = g.w, cls = this.heroCls;
    for (const e of ev) {
      if (e.t === 'attack') { this.lunge[e.source] = 0.18; this.atk[e.source] = 0.4; if (e.source === g.heroId) { this.atkT = (content.heroes[this.heroCls]?.range ?? 2) > 3 ? 0.35 : 0.32; if ((content.heroes[this.heroCls]?.range ?? 2) <= 3) { this.slashT = 0.22; this.combo = (this.combo + 1) % 3; } if (w.alive[e.target]) { this.faceAng = Math.atan2(w.x[e.target] - w.x[e.source], w.y[e.target] - w.y[e.source]); this.faceT = 0.7; } } if (w.alive[e.target]) this.angle[e.source] = Math.atan2(w.x[e.target] - w.x[e.source], w.y[e.target] - w.y[e.source]); }
      else if (e.t === 'damage' && e.target === g.bastionId && e.source >= 0 && w.kind[e.source] === KIND.enemy && g.enemyTypes[w.type[e.source]] === 'catapult') { // a boulder smashes into the wall
        const a = Math.atan2(w.x[e.source] - w.x[e.target], w.y[e.source] - w.y[e.target]), r = w.r[e.target], bx = w.x[e.target] + Math.sin(a) * r, by = w.y[e.target] + Math.cos(a) * r;
        this.burst(bx, by, 0x9a9288, 16, 5, 4, 1.5, 0.6); this.ring(bx, by, 2.4, 0xd8c8a8, 0.3); this.shake(0.35); this.bastionHurt = 0.4; }
      else if (e.t === 'damage') { this.flash[e.target] = 0.12;
        // Impact sparks where the hero's blows land (bigger and golden on a crit); limited so crowds stay cheap.
        if (e.source === g.heroId && w.kind[e.target] === KIND.enemy && this.pv.length < 380) { const t = e.target, hh = 0.8 + w.r[t]; this.burst(w.x[t], w.y[t], e.crit ? 0xffd84a : 0xfff6e0, e.crit ? 9 : 3, e.crit ? 4 : 2.5, 2.5, hh, e.crit ? 0.35 : 0.22); }
        { const t = e.target, src = e.source; // knockback away from the hitter (not bosses or buildings)
          if (src >= 0 && w.alive[src] && w.kind[t] !== KIND.bastion && !(w.flags[t] & FLAG.boss)) { const dx = w.x[t] - w.x[src], dy = w.y[t] - w.y[src], l = Math.hypot(dx, dy) || 1, f = w.kind[t] === KIND.hero ? 0.12 : e.crit ? 0.45 : 0.28; this.kbx[t] = dx / l * f; this.kby[t] = dy / l * f; this.kbT[t] = 0.16; }
          if (t === g.heroId) this.hurtT = 0.18; } if (e.target === g.bastionId && e.amount > 0) this.bastionHurt = 0.25; }
      if (e.t === 'death' && e.kind === KIND.enemy && w.alive[g.heroId] && Math.hypot(e.x - w.x[g.heroId], e.y - w.y[g.heroId]) < 22) this.dropCoins(e.x, e.y, (w.flags[e.id] & FLAG.boss) ? 10 : 2);
      if (e.t === 'death' && e.kind === KIND.enemy && this.pv.length < 420) this.sparkle(e.x, e.y, 0.8, 0xffd040, 5, 3.5, 0.7); // gold glints
      if (e.t === 'death' && e.kind === KIND.enemy && this.corpses.length < 60) { this.corpses.push({ type: e.type, x: e.x, y: e.y, a: this.angle[e.id] ?? 0, r: w.r[e.id] || 0.6, boss: (w.flags[e.id] & FLAG.boss) !== 0, t: 0 }); this.burst(e.x, e.y, TYPE_COL[e.type] ?? 0xc04a3a, 5); }
      else if (e.t === 'death') this.burst(e.x, e.y, e.kind === KIND.enemy ? TYPE_COL[e.type] ?? 0xc04a3a : 0xe8e2d0, e.kind === KIND.enemy ? 10 : 6);
      else if (e.t === 'levelUp') { this.pillarT = 1; const hh = g.heroId; this.ring(w.x[hh], w.y[hh], 4.5, 0xffd84a, 0.7); this.sparkle(w.x[hh], w.y[hh], 1.4, 0xffe9a0, 16, 5, 1); }
      else if (e.t === 'heroDied' && (e.p ?? 0) === this.me) { this.deathT = 1.2; this.burst(w.x[g.heroId], w.y[g.heroId], 0xd8d0c0, 14, 3, 2, 0.6); }
      else if (e.t === 'heroRespawned' && (e.p ?? 0) === this.me) { this.pillarT = 1; this.sparkle(w.x[g.heroId], w.y[g.heroId], 1.6, 0xfff2b0, 24, 4); }
      else if (e.t === 'splash') this.ring(e.x, e.y, e.r, 0xffd9a0, 0.25);
      else if (e.t === 'towerBuilt') { this.burst(e.x, e.y, 0xb8b0a0, 18, 4, 4, 0.5); this.ring(e.x, e.y, 2.5, 0xf2c14e, 0.5); this.shake(0.15); }
      else if (e.t === 'hook') { this.hookFx = { x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, t: 0, hit: e.target >= 0 }; if (e.target >= 0) this.burst(e.x1, e.y1, 0xd8d8e0, 8, 3, 2, 0.6); }
      else if (e.t === 'elem' && this.pv.length < 430) { const c = ELEM_COL[e.el]; if (e.el === 1) { this.ring(e.x, e.y, 1.3, 0xd8f4ff, 0.3); this.sparkle(e.x, e.y, 0.6, 0xe8faff, 6, 1.5, 0.7); } else this.sparkle(e.x, e.y, 0.5, c, 2, 2, 0.4); }
      else if (e.t === 'bash' && this.pv.length < 450) { this.ring(e.x, e.y, 1.1, 0xfff27a, 0.18); this.sparkle(e.x, e.y, 0.5, 0xfff27a, 5, 4, 0.35); }
      else if (e.t === 'waveStarted') for (const id of e.gates) { const gt = this.map.gates.find(q => q.id === id); if (gt) { const [gx, gy] = gt.road[0]; this.glowFx(gx, gy, 2.4, e.boss ? 0xff4aff : 0xc08aff, 1.2, true); this.sparkle(gx, gy, 3, 0xe0b0ff, 16, 4, 1); } }
      if (e.t === 'enemyAbility' && e.id >= 0) { this.abil[e.id] = 0.55; this.abilKind[e.id] = e.ability === 'stomp' || e.ability === 'fire_ring' || e.ability === 'leap' ? 1 : e.ability === 'harden' ? 2 : 0; this.atk[e.id] = 0.4; }
      if (e.t === 'enemyAbility' && (e.ability === 'stomp' || e.ability === 'explode' || e.ability === 'fire_ring')) this.shake(e.ability === 'explode' ? 0.25 : 0.45);
      else if (e.t === 'enemyAbility') this.ring(e.x, e.y, Math.max(1.5, e.r), e.ability === 'heal_allies' ? 0x5ac070 : e.ability === 'spit' ? 0x9fd8ff : e.ability === 'harden' ? 0x9ab8d8 : e.ability === 'leap' ? 0xd8b078 : 0xff7a3a);
      else if (e.t === 'cast' && e.p !== undefined && e.p !== this.me && g.playerCount > 1) {
        // A teammate's cast: effect at their hero, in their class colour.
        const ocls = g.heroClassOf(e.p), hid = g.heroIds()[e.p], a = content.heroes[ocls]?.abilities.find(x => x.key === e.key);
        if (a && hid !== undefined) this.abilityFx(a.id, w.x[hid], w.y[hid], e.x, e.y, CAST_COL[ocls] ?? 0xffffff);
      }
      else if (e.t === 'cast') {
        const a = g.ability(e.key);
        if (a) { this.abilityFx(a.id, w.x[g.heroId], w.y[g.heroId], e.x, e.y, CAST_COL[cls] ?? 0xffffff); this.castT = 0.45; this.castKind = a.target === 'direction' || a.target === 'away' ? 1 : a.target === 'cluster' ? 2 : 0; if (Math.hypot(e.x - w.x[g.heroId], e.y - w.y[g.heroId]) > 0.5) { this.faceAng = Math.atan2(e.x - w.x[g.heroId], e.y - w.y[g.heroId]); this.faceT = 0.6; } }
      }
    }
  }

  render(g: Game, dt: number, elapsed=dt) {
    this.time += dt; this.uTime.value = this.time;
    this.sceneryClock.value=this.reducedMotion.matches?0:this.time;if(this.classicAmbience)this.classicAmbience.visible=!this.reducedMotion.matches&&this.qmode!=='low'&&(this.qmode!=='auto'||this.pixelRatio>=1);
    const w = g.w, h = g.heroId;this.bastion.visible=!g.c.map.trainingArena;
    const tx = w.alive[h] ? (this.gen[h] === w.gen[h] ? this.sx[h] : w.x[h]) : 0, ty = w.alive[h] ? (this.gen[h] === w.gen[h] ? this.sy[h] : w.y[h]) : 0;
    // Camera: frame-rate independent follow, leading a little in the direction of travel so you see where you go.
    if (dt > 0) {
      const vx = (tx - this.camPrev.x) / dt, vy = (ty - this.camPrev.y) / dt, sp = Math.hypot(vx, vy);
      const maxLead = this.baseView() / this.zoom * 0.16, lx = sp > 0.5 && sp < 40 ? vx * 0.55 : 0, ly = sp > 0.5 && sp < 40 ? vy * 0.55 : 0, ll = Math.hypot(lx, ly), k0 = ll > maxLead ? maxLead / ll : 1;
      const kl = 1 - Math.exp(-dt * 2.5); this.lead.x += (lx * k0 - this.lead.x) * kl; this.lead.y += (ly * k0 - this.lead.y) * kl;
    }
    this.camPrev.x = tx; this.camPrev.y = ty;
    this.target.lerp(this.v.set(tx + this.lead.x, 0, ty + this.lead.y), 1 - Math.exp(-dt * 9));
    const sk = !this.reducedMotion.matches && this.shakeT > 0 ? this.shakeT * 0.9 : 0; this.shakeT = Math.max(0, this.shakeT - dt);
    // Far back along the same view line (orthographic: no change in size), so tall hills at the map's rim are never cut by the near plane.
    this.camera.position.set(this.target.x + 120 + (Math.random() - 0.5) * sk, 138 + (Math.random() - 0.5) * sk, this.target.z + 120 + (Math.random() - 0.5) * sk);
    this.camera.lookAt(this.target); this.wCenter.value.copy(this.target);
    uSightView.value.copy(this.camera.position).sub(this.target).normalize();
    uHeroSight.value.set(tx,.55,ty,w.alive[h]?Math.max(1.75,w.r[h]+.9):0);
    uSightHeight.value.x=2.85;
    const explicit=g.focusedEnemy(),auto=w.alive[h]?w.validTarget(h):-1;
    const visibleTarget=explicit>=0?explicit:auto>=0&&w.gap(h,auto)<12?auto:-1;
    if(visibleTarget>=0&&w.kind[visibleTarget]===KIND.enemy&&w.alive[h]){
      const i=visibleTarget,boss=!!(w.flags[i]&FLAG.boss),r=w.r[i];
      uEnemySight.value.set(this.gen[i]===w.gen[i]?this.sx[i]:w.x[i],.55,this.gen[i]===w.gen[i]?this.sy[i]:w.y[i],Math.max(1.65,r*(boss?1.4:1.25)+.55));
      uSightHeight.value.y=Math.max(1.8,r*(boss?3.1:2.4));
    }else{uEnemySight.value.w=0;}
    const a=uHeroSight.value,e=uEnemySight.value;
    const heroSight={x:a.x,y:a.y,z:a.z,radius:a.w,height:uSightHeight.value.x};
    const enemySight={x:e.x,y:e.y,z:e.z,radius:e.w,height:uSightHeight.value.y};
    const fadeStep=(o:SightStructure,fade:{value:number})=>{
      const want=(sightObstructed(heroSight,uSightView.value,o)||sightObstructed(enemySight,uSightView.value,o)) ? .65 : 0;
      fade.value+=(want-fade.value)*(1-Math.exp(-Math.max(0,dt)*14));
    };
    for(const o of this.sightStructures)fadeStep(o,o.fade);
    if(!g.c.map.trainingArena)fadeStep({x:g.c.map.bastion.x,z:g.c.map.bastion.y,radius:g.c.map.bastion.radius+.5,height:13.2},this.bastionSight);else this.bastionSight.value=0;
    this.sun.position.set(this.target.x + 22, 48, this.target.z + 12); this.sun.target.position.copy(this.target);
    const camQ = this.camera.quaternion;
    const cls = g.heroClassOf(g.cur) || 'warrior';
    if (cls !== this.heroCls) this.makeHero(cls);

    for (const k of this.enemyCount.keys()) this.enemyCount.set(k, 0);
    let ns = 0, nh = 0, ncl = 0; const sc2 = this.summonMeshes.map(() => 0);
    const bar = (x: number, y: number, top: number, width: number, frac: number, color: number, id = -1, prominent = false) => {
      // Fixed CSS-pixel minimum on narrow/zoomed-out screens, without a DOM node for each unit.
      const px = this.worldPerCssPixel, height = Math.max(prominent ? 0.17 : 0.12, px * (prominent ? 4 : 3));
      width = Math.max(width, px * (prominent ? 33 : 20));
      this.m.compose(this.v.set(x, top, y), camQ, this.s.set(width + px * 2, height + px * 2, 1)); this.hpBg.setMatrixAt(nh, this.m);
      let tr = frac; if (id >= 0) { tr = this.trail[id]; if (!(tr >= frac) || tr > 1) tr = frac; else tr = Math.max(frac, tr - Math.max(0.5 * dt, (tr - frac) * dt * 3)); this.trail[id] = tr; }
      this.m.compose(this.v.set(x, top, y).add(this.tv2.set(-width / 2, 0, 0).applyQuaternion(camQ)), camQ, this.s.set(width * Math.max(0, tr), height, 1)); this.hpTr.setMatrixAt(nh, this.m);
      this.m.compose(this.v.set(x, top, y).add(this.tv2.set(-width / 2, 0, 0).applyQuaternion(camQ)), camQ, this.s.set(width * Math.max(0, frac), height, 1));
      this.hpFg.setMatrixAt(nh, this.m); this.hpFg.setColorAt(nh, this.col.setHex(color)); nh++;
    };
    let spawnFx = 0, ne = 0;
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i]) continue;
      const k = w.kind[i], r = w.r[i]; let x = w.x[i], y = w.y[i];
      if (k === KIND.bastion) continue; // its health is in the HUD
      if (k === KIND.hero) { // heroes: only the smoothed draw position here (their rigs animate below)
        this.lerpPos(i, x, y, g.tick);
        continue;
      }
      if (this.gen[i] !== w.gen[i]) { this.gen[i] = w.gen[i]; this.px[i] = x; this.py[i] = y; this.sx[i] = x; this.sy[i] = y; this.lunge[i] = 0; this.flash[i] = 0; this.atk[i] = 0; this.kbT[i] = 0; this.born[i] = this.time; this.abil[i] = 0; this.trail[i] = 2; if (k === KIND.enemy && spawnFx++ < 2 && Math.hypot(x, y) > 40) this.sparkle(x, y, 1.2, 0xc08aff, 6, 3, 0.6); }
      // Face the direction of movement (attacks set the angle from events).
      const mdx = x - this.px[i], mdy = y - this.py[i];
      if (mdx * mdx + mdy * mdy > 1e-4) this.angle[i] = Math.atan2(mdx, mdy);
      this.px[i] = x; this.py[i] = y;
      // Draw between simulation ticks (interpolated from the previous tick; snaps on teleports), plus a short knockback.
      this.lerpPos(i, x, y, g.tick);
      if (this.atk[i] > 0) this.atk[i] -= dt;
      let kb = 0; if (this.kbT[i] > 0) { this.kbT[i] -= dt; kb = Math.sin(Math.max(0, this.kbT[i]) / 0.16 * Math.PI); }
      x = this.sx[i] + this.kbx[i] * kb; y = this.sy[i] + this.kby[i] * kb;
      if (this.lunge[i] > 0) this.lunge[i] -= dt;
      if (this.flash[i] > 0) this.flash[i] -= dt;
      const lungeOff = this.lunge[i] > 0 ? Math.sin((0.18 - this.lunge[i]) / 0.18 * Math.PI) * 0.45 : 0;
      const ox = Math.sin(this.angle[i]) * lungeOff, oz = Math.cos(this.angle[i]) * lungeOff;
      const moving = this.ipTick === g.tick ? Math.abs(w.x[i] - this.ipx[i]) + Math.abs(w.y[i] - this.ipy[i]) > 0.004 : mdx * mdx + mdy * mdy > 1e-5; // per tick, not per frame (no flicker at x1)
      // Ability tells: a jump and slam (stomp, fire ring, leap), a crouch (shield wall) or a rearing pose (spells).
      let tell = 0, squash = 1;
      if (this.abil[i] > 0) { this.abil[i] -= dt; const k = 1 - Math.max(0, this.abil[i]) / 0.55, kind = this.abilKind[i];
        if (kind === 1) { tell = Math.sin(Math.min(1, k / 0.7) * Math.PI) * 1.4; squash = k > 0.7 ? 1 - Math.sin((k - 0.7) / 0.3 * Math.PI) * 0.25 : 1; }
        else if (kind === 2) squash = 1 - Math.sin(k * Math.PI) * 0.2;
        else tell = Math.sin(k * Math.PI) * 0.35; }
      const bob = (moving ? Math.abs(Math.sin(this.time * 10 + i)) * 0.18 : 0) + tell, pop = (this.flash[i] > 0 ? 1.12 : 1);
      const tilt = moving ? Math.sin(this.time * 11 + i * 1.7) * 0.06 : 0;
      if (k !== KIND.hero && !this.sun.castShadow) { this.m.compose(this.v.set(x, 0.05, y), this.q.identity(), this.s.set(r * 1.1, 1, r * 1.1)); this.shadows.setMatrixAt(ns++, this.m); }
      this.q.setFromEuler(this.eu.set(lungeOff * 0.7 - (this.flash[i] > 0 ? this.flash[i] * 2.2 : 0), this.angle[i], tilt, 'YXZ')); // lean into the blow; rock back when hit
      if (k === KIND.enemy) {
        const boss = (w.flags[i] & FLAG.boss) !== 0, type = g.enemyTypes[w.type[i]], im = this.enemyMesh.get(type)!;
        // Newcomers grow out of the portal with a small overshoot.
        const age = Math.min(1, (this.time - this.born[i]) / 0.4), grow = age >= 1 ? 1 : 1 + 2.2 * (age - 1) ** 3 + 1.2 * (age - 1) ** 2;
        const elite = (w.flags[i] & FLAG.elite) !== 0, sc = r * (boss ? 1.2 : elite ? 1.38 : 1.26) * pop * Math.max(0.05, grow);
        const n = this.enemyCount.get(type) ?? 0;
        if (n >= im.instanceMatrix.count) continue;
        this.m.compose(this.v.set(x + ox, bob, y + oz), this.q, this.s.set(sc * (2 - squash), sc * squash, sc * (2 - squash)));
        im.setMatrixAt(n, this.m); this.walkAttr.get(im)?.setXYZ(n, i * 1.7, moving ? Math.min(1.5, Math.max(0.55, w.speed[i] / 3.2)) : 0, this.atk[i] > 0 ? 1 - this.atk[i] / 0.4 : 0);
        this.col.setHex(0xffffff);
        if (w.flags[i] & FLAG.elite) this.col.setHex(0xffe08a);
        if (this.pv.length < 400 && Math.random() < dt * 5) { if (g.burning(i)) this.sparkle(x, y, 0.4, 0xff7a2a, 1, 2.5, 0.45); else if (g.poisoned(i)) this.sparkle(x, y, 0.4, 0x8ae04a, 1, 1.5, 0.6); } // burning / poisoned
        { const af = g.affixOf[i], aid = af >= 0 ? AFFIX_IDS[af] : ''; // wave affix looks: steel, gold, dust trails
          if (aid === 'armored') this.col.setRGB(0.78, 0.86, 1.08);
          else if (aid === 'golden') { this.col.setRGB(1.3, 1.05, 0.45); if (Math.random() < dt * 1.2 && this.pv.length < 420) this.sparkle(x, y, 0.4, 0xffd84a, 1, 2.5, 0.6); }
          else if (aid === 'swift' && moving && Math.random() < dt * 4 && this.puffs.length < 40) this.puff(x - Math.sin(this.angle[i]) * 0.6, y - Math.cos(this.angle[i]) * 0.6); }
        if (w.slowT[i] > 0) this.col.setHex(0xa8dcff);
        if (w.stun[i] > 0) this.col.setHex(0xfff27a);
        if (this.flash[i] > 0) this.col.setRGB(2.6, 2.4, 2.2); // hit flash: over-bright tint for a few frames
        im.setColorAt(n, this.col);
        if (elite && ne < 200) { this.m.compose(this.v.set(x, 0.12, y), this.q.setFromAxisAngle(UP, this.time * 1.5 + i), this.s.setScalar(r * 1.5)); this.eliteRings.setMatrixAt(ne++, this.m); }
        this.enemyCount.set(type, n + 1);
        if (boss || w.hp[i] < w.maxHp[i]) bar(x, y, sc * 2.3 + 0.5, boss ? 5 : Math.max(1.4, r * 2.6), w.hp[i] / w.maxHp[i], boss ? 0xff994f : 0xff686a, i, boss);
      } else if (k === KIND.summon) {
        const clone = w.type[i] === 1;
        if (w.type[i] === TOWER && this.pv.length < 420 && Math.random() < dt * 3) this.sparkle(x, y, 0.4, ELEM_COL[g.elemOf[i]] === 0xffffff ? 0xffe6a0 : ELEM_COL[g.elemOf[i]], 1, 1.5, 0.6); // the crystal's element
        const lift = w.type[i] === DRAKE ? 1.1 + Math.sin(this.time * 3 + i) * 0.18 : 0; // drakes hover and bob
        const tower = w.type[i] === TOWER;
        if (tower) this.m.compose(this.v.set(w.x[i], 0, w.y[i]), this.q.setFromAxisAngle(UP, this.angle[i]), this.s.setScalar(r / 0.6));
        else this.m.compose(this.v.set(x + ox, bob + lift, y + oz), this.q, this.s.setScalar((clone ? 1.1 : Math.max(0.95, r / 0.6)) * pop));
        const sm = this.summonMeshes[w.type[i]];
        if (clone && this.clones) this.clones.setMatrixAt(ncl++, this.m); else if (sm && sc2[w.type[i]] < 64) { const n2 = sc2[w.type[i]]++; this.walkAttr.get(sm)?.setXYZ(n2, i * 1.7, !tower && moving ? Math.min(1.5, Math.max(0.55, w.speed[i] / 3.2)) : 0, !tower && this.atk[i] > 0 ? 1 - this.atk[i] / 0.4 : 0); sm.setMatrixAt(n2, this.m); }
        if (w.hp[i] < w.maxHp[i]) bar(x, y, 2.3, 1.4, w.hp[i] / w.maxHp[i], 0x5ccf6a, i);
      }
    }
    // Teammates' heroes (co-op): their own rigs, walking and facing their targets.
    if (g.playerCount > 1) {
      const ids = g.heroIds();
      ids.forEach((id, p) => {
        if (p === this.me) return;
        let o = this.others.get(p);
        if (!o) { const rig = heroRig(g.heroClassOf(p), 0); const parts: THREE.Mesh[] = []; rig.root.traverse(x => { if ((x as THREE.Mesh).isMesh) parts.push(x as THREE.Mesh); }); for (const x of parts) { x.castShadow = true; x.add(new THREE.Mesh(x.geometry, this.heroOutline)); } rig.root.scale.setScalar(1.55); this.scene.add(rig.root); o = { rig, walk: 0, ang: 0, px: w.x[id], py: w.y[id] }; this.others.set(p, o); }
        const alive = w.alive[id] === 1; o.rig.root.visible = alive; if (!alive) return;
        const mv = (this.ipTick === g.tick ? Math.hypot(w.x[id] - this.ipx[id], w.y[id] - this.ipy[id]) > 0.008 : Math.hypot(w.x[id] - o.px, w.y[id] - o.py) > 1e-3), tg = w.validTarget(id);
        const want = !mv && tg >= 0 && w.kind[tg] === KIND.enemy ? Math.atan2(w.x[tg] - w.x[id], w.y[tg] - w.y[id]) : mv ? Math.atan2(w.x[id] - o.px, w.y[id] - o.py) : o.ang;
        let dA = want - o.ang; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); o.ang += dA * Math.min(1, dt * 14);
        { const sd = Math.hypot(this.sx[id] - (o.gx ?? this.sx[id]), this.sy[id] - (o.gy ?? this.sy[id])); o.gx = this.sx[id]; o.gy = this.sy[id]; if (mv && sd < 3) o.walk += sd * 2.3; else o.walk *= 0.85; }
        o.px = w.x[id]; o.py = w.y[id];
        const leg = mv ? Math.sin(o.walk) * 0.65 : 0, swing = this.lunge[id] > 0 ? -1.4 * Math.sin((0.18 - this.lunge[id]) / 0.18 * Math.PI) : leg * 0.6;
        o.rig.legL.rotation.x = leg; o.rig.legR.rotation.x = -leg; o.rig.armL.rotation.x = -leg * 0.6; o.rig.armR.rotation.x = swing;
        o.rig.root.position.set(this.sx[id], mv ? (1 - Math.cos(2 * o.walk)) * 0.065 : 0, this.sy[id]); o.rig.root.rotation.y = o.ang;
        bar(this.sx[id], this.sy[id], 4.15, 2.4, w.hp[id] / w.maxHp[id], 0x65cbff, id, true);
      });
    }
    // Hero, its ring, shield bubble and the level-up pillar.
    const alive = w.alive[h] === 1, hero = this.hero!;
    hero.visible = this.heroRing.visible = alive;
    // Death: the hero falls backwards and sinks instead of vanishing.
    if (!alive && this.deathT > 0) { this.deathT -= dt; const k = 1 - Math.max(0, this.deathT) / 1.2;
      hero.visible = true; hero.rotation.order = 'YXZ'; hero.rotation.x = -Math.min(1, k * 2.2) * 1.45; hero.position.y = -Math.max(0, k - 0.55) * 1.6; }
    if (alive) {
      const lunge = this.lunge[h] > 0 ? Math.sin((0.18 - this.lunge[h]) / 0.18 * Math.PI) * 0.5 : 0;
      const moving0 = Math.hypot(w.x[h] - this.px[h], w.y[h] - this.py[h]) > 1e-3;
      // Face the enemy being hit (or the cast point) for a moment, else the direction of travel; turn smoothly.
      if (this.faceT > 0) this.faceT -= dt;
      const tg = w.validTarget(h), fighting = tg >= 0 && w.kind[tg] === KIND.enemy && w.gap(h, tg) <= (content.heroes[cls]?.range ?? 2) + 1.5;
      const want = this.faceT > 0 && !(moving0 && this.faceT < 0.3) ? this.faceAng
        : fighting && !moving0 ? Math.atan2(w.x[tg] - w.x[h], w.y[tg] - w.y[h]) : -Math.atan2(g.facing.y, g.facing.x) + Math.PI / 2;
      let dA = want - this.heroAng; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); this.heroAng += dA * Math.min(1, dt * 16);
      const ang = this.heroAng;
      // Gait driven by the distance actually covered (no foot sliding); start and stop blend in and out.
      const sd = Math.hypot(this.sx[h] - this.gaitX, this.sy[h] - this.gaitY); this.gaitX = this.sx[h]; this.gaitY = this.sy[h];
      this.px[h] = w.x[h]; this.py[h] = w.y[h];
      const moving = (this.ipTick === g.tick && Math.hypot(w.x[h] - this.ipx[h], w.y[h] - this.ipy[h]) > 0.008) && sd < 3;
      this.walkAmp += ((moving ? 1 : 0) - this.walkAmp) * Math.min(1, dt * (moving ? 12 : 8));
      const prevStep = Math.floor(this.walk / Math.PI);
      if (moving) this.walk += sd * 2.3; else this.walk += (Math.round(this.walk / Math.PI) * Math.PI - this.walk) * Math.min(1, dt * 8); // settle feet together
      if (moving && Math.floor(this.walk / Math.PI) !== prevStep) this.puff(w.x[h] - Math.sin(ang) * 0.3, w.y[h] - Math.cos(ang) * 0.3);
      const amp = this.walkAmp, leg = Math.sin(this.walk) * 0.72 * amp;
      const hx = this.sx[h], hy = this.sy[h];
      // Melee swing: a bright arc that sweeps across the front of the hero.
      if (!this.slash) { this.slash = new THREE.Mesh(new THREE.RingGeometry(0.9, 2.0, 24, 1, -1.0, 2.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); this.scene.add(this.slash); }
      this.slash.visible = this.slashT > 0;
      if (this.slashT > 0) { this.slashT -= dt; const k = 1 - Math.max(0, this.slashT) / 0.22;
        this.slash.position.set(hx, 1.0 - k * 0.3, hy); const sw = this.combo === 1 ? -1 : 1; this.slash.rotation.y = ang - Math.PI / 2 + sw * (0.7 - k * 1.4); this.slash.scale.setScalar((this.combo === 2 ? 1.2 : 0.85) + k * 0.35);
        (this.slash.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI) * 0.75; }
      hero.position.set(hx + Math.sin(ang) * lunge, (1 - Math.cos(2 * this.walk)) * 0.065 * amp, hy + Math.cos(ang) * lunge);
      hero.rotation.order = 'YXZ'; hero.rotation.y = ang; hero.rotation.z = Math.sin(this.walk) * 0.06 * amp; // two bounces per stride, side-to-side sway
      // Lean into the run, flinch back when hit.
      this.hurtT = Math.max(0, this.hurtT - dt); this.lean += (0.16 * amp - this.hurtT * 1.2 - this.lean) * Math.min(1, dt * 10); hero.rotation.x = this.lean;
      const r = this.rig!;
      r.legL.rotation.x = leg; r.legR.rotation.x = -leg;
      // Attack: melee = wind-up, fast slash and a body twist; ranged = raise the weapon and recoil.
      // Cast: both arms up. Idle: slow breathing sway.
      const ranged = (content.heroes[cls]?.range ?? 2) > 3;
      this.atkT = Math.max(0, this.atkT - dt); this.castT = Math.max(0, this.castT - dt);
      const breathe = moving ? 0 : Math.sin(this.time * 2.2) * 0.06;
      // Idle fidgets after a few calm seconds: look around, then heft the weapon.
      this.idleT = moving || this.atkT > 0 || this.castT > 0 ? 0 : this.idleT + dt;
      const fg = this.idleT > 4 ? (this.idleT - 4) % 7 : -1, look = fg >= 0 && fg < 1.6 ? Math.sin(fg / 1.6 * Math.PI * 2) * 0.55 : 0, heft = fg >= 3.5 && fg < 4.4 ? Math.sin((fg - 3.5) / 0.9 * Math.PI) : 0;
      let armR = leg * 0.85 + breathe - heft * 1.3, armL = -leg * 0.85 - breathe, twist = look, armRz = -heft * 0.3, hop = 0;
      if (this.atkT > 0) {
        const k = 1 - this.atkT / (ranged ? 0.35 : 0.32);
        if (ranged) { armR = -1.35 - (k > 0.55 ? Math.sin((k - 0.55) / 0.45 * Math.PI) * 0.35 : 0); armL = -0.5; }
        else if (this.combo === 2) { // overhead: raise high, chop down, small hop
          armR = k < 0.4 ? -2.8 * (k / 0.4) : -2.8 + 3.4 * Math.min(1, (k - 0.4) / 0.2); armL = armR * 0.8; twist = 0; armRz = 0;
          hop = Math.sin(Math.min(1, k / 0.5) * Math.PI) * 0.25;
        } else { // side slashes, alternating direction
          const sgn = this.combo === 0 ? 1 : -1;
          armR = k < 0.35 ? 0.7 * (k / 0.35) : 0.7 - 2.6 * Math.min(1, (k - 0.35) / 0.25); twist = sgn * (k < 0.35 ? 0.3 * (k / 0.35) : 0.3 - 0.75 * Math.min(1, (k - 0.35) / 0.25)); armRz = -0.3 * sgn * Math.sin(k * Math.PI); armL = -0.7; }
        twist *= 1 - Math.max(0, (k - 0.75) / 0.25);
      }
      if (this.castT > 0) { const u = 1 - this.castT / 0.45, k = Math.sin(u * Math.PI);
        if (this.castKind === 1) { // thrust: draw back, then punch the casting hand forward
          const f = u < 0.35 ? -0.4 * (u / 0.35) : Math.min(1, (u - 0.35) / 0.2); armR = (f < 0 ? -f * 0.8 : -1.55 * f) * (1 - Math.max(0, (u - 0.75) / 0.25)) + armR * (1 - k); armL = 0.4 * k + armL * (1 - k); twist = (f < 0 ? -0.25 * -f / 0.4 : 0.2 * f) * k; }
        else if (this.castKind === 2) { // hurl: both hands high, then thrown down toward the target
          const up = u < 0.45 ? u / 0.45 : 1 - Math.min(1, (u - 0.45) / 0.2); armR = -2.7 * up - 0.9 * (u > 0.45 ? k : 0) + armR * (1 - k); armL = armR; armRz = 0.2 * k; hop = 0.12 * Math.sin(Math.min(1, u / 0.6) * Math.PI); }
        else { armR = -2.5 * k + armR * (1 - k); armL = -2.5 * k + armL * (1 - k); armRz = 0.25 * k; } }
      r.armR.rotation.x = armR; r.armL.rotation.x = armL; r.armR.rotation.z = armRz; r.armL.rotation.z = this.castT > 0 ? -armRz : 0;
      hero.rotation.y = ang + twist;
      hero.position.y += hop;
      if (!moving) hero.position.y += Math.max(0, breathe) * 0.15 + (this.castT > 0 ? Math.sin((1 - this.castT / 0.45) * Math.PI) * 0.18 : 0);
      for (const m of r.mats) (m as THREE.MeshLambertMaterial).opacity = g.stealthT > 0 ? 0.35 : 1;
      // Death mark above the assassin's marked enemy.
      const marked = g.markedEnemy();
      this.markIcon.visible = marked >= 0;
      if (marked >= 0) { this.markIcon.position.set(w.x[marked], w.r[marked] * 2.6 + 1.6 + Math.sin(this.time * 4) * 0.2, w.y[marked]); this.markIcon.rotation.y += dt * 3; }
      this.heroRing.position.set(hx, 0.23, hy);
      { // healing at the fountain: green motes rising around the hero
        const f = this.map.fountain, near = Math.hypot(w.x[h] - f.x, w.y[h] - f.y) <= f.radius + 2;
        if (near && (w.hp[h] < w.maxHp[h] || g.mana < g.maxMana()) && (this.healFxT -= dt) <= 0) { this.healFxT = 0.12; this.sparkle(hx, hy, 1.1, 0x7dff9a, 2, 2.2, 0.9); } }
      // Gear aura: two or more composite items = a soft glow underfoot; a legendary = rising sparks too.
      let nComp = 0, nLeg = 0; for (const id of g.hero.items) { const t = g.item(id)?.tier ?? 1; if (t === 2) nComp++; else if (t >= 3) nLeg++; }
      if (!this.aura) { this.aura = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); this.aura.renderOrder = 1; this.scene.add(this.aura); }
      const power = Math.min(1, (nComp + nLeg * 2) / 6);
      this.aura.visible = nComp + nLeg >= 2 || nLeg > 0;
      if (this.aura.visible) {
        this.aura.position.set(hx, 0.08, hy); this.aura.scale.setScalar(2.2 + power * 1.6 + Math.sin(this.time * 3) * 0.15);
        const am = this.aura.material as THREE.MeshBasicMaterial; am.color.setHex(nLeg > 0 ? 0xffd36a : HERO_COL[cls] ?? 0x9fd8ff); am.opacity = 0.3 + power * 0.3;
      }
      if (nLeg > 0 && (this.auraT -= dt) <= 0) { this.auraT = 0.3 / nLeg; this.sparkle(w.x[h], w.y[h], 1.3, 0xffe08a, 2, 2.5, 0.9); }
      (this.heroRing.material as THREE.MeshBasicMaterial).color.setHex(HERO_COL[cls] ?? 0xf2c14e).lerp(Renderer3D.HERO_RIM_LIGHT, 0.32);
      bar(hx, hy, 4.15, 2.4, w.hp[h] / w.maxHp[h], 0x76e39a, h, true);
      if (this.lunge[h] > 0) this.lunge[h] -= dt;
    }
    const shielded = alive && ((g.shieldT > 0 && g.shield > 0) || g.invulnT > 0);
    this.bubble.visible = shielded;
    if (shielded) { this.bubble.position.set(w.x[h], 1.3, w.y[h]); this.bubble.rotation.y += dt; (this.bubble.material as THREE.MeshBasicMaterial).color.setHex(g.invulnT > 0 ? 0xffffff : 0xf2e08a); }
    if (this.pillarT > 0) { this.pillarT -= dt; this.pillar.position.set(w.x[h], 7, w.y[h]); (this.pillar.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.pillarT) * 0.45; }
    this.pillar.visible = this.pillarT > 0;
    // Projectiles: small shards for attacks, glowing orbs for ability missiles.
    const sh = g.debugShapes();
    let np = 0, no = 0;
    let nb = 0;
    for (const p of sh.projectiles) if (p.h >= 0 && nb < 32) { // siege stones: tumbling boulders in a high arc, dust trailing
      if (this.pv.length < 440 && Math.random() < 0.5) this.pv.push({ x: p.x, y: p.h, z: p.y, vx: 0, vy: 0.1, vz: 0, t: 0.3, c: 0xb8a890 });
      this.m.compose(this.v.set(p.x, p.h, p.y), this.q.setFromEuler(this.eu.set(this.time * 5, this.time * 3, 0)), this.s.setScalar(1)); this.boulders.setMatrixAt(nb++, this.m); }
    this.boulders.count = nb; this.boulders.instanceMatrix.needsUpdate = true;
    for (const p of sh.projectiles) { if (p.h >= 0) continue; if (np >= 512) break; if (this.pv.length < 420 && Math.random() < 0.6) this.pv.push({ x: p.x, y: 1.2, z: p.y, vx: 0, vy: 0.2, vz: 0, t: 0.18, c: 0xffe6a0 }); this.m.compose(this.v.set(p.x, 1.2, p.y), this.q.setFromAxisAngle(UP, this.time * 10), this.s.setScalar(1)); this.shots.setMatrixAt(np++, this.m); }
    for (const p of sh.missiles) { if (Math.random() < 0.5) this.pv.push({ x: p.x, y: 1.2, z: p.y, vx: 0, vy: 0.5, vz: 0, t: 0.3, c: p.r > 0.3 ? 0xff8a3a : CAST_COL[cls] ?? 0xffffff }); if (no >= 256) break; this.m.compose(this.v.set(p.x, 1.2, p.y), this.q.identity(), this.s.setScalar(p.r > 0.3 ? 1.4 : 0.7)); this.orbs.setMatrixAt(no, this.m); this.orbs.setColorAt(no++, this.col.setHex(p.r > 0.3 ? 0xff8a3a : CAST_COL[cls] ?? 0xffffff)); }
    // Zones; delayed strikes fall from the sky as meteors.
    for (const d of sh.zones) if (cls === 'archer' && Math.random() < 0.6) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * d.r; this.pv.push({ x: d.x + Math.cos(a) * rr, y: 9, z: d.y + Math.sin(a) * rr, vx: 0, vy: -28, vz: 0, t: 0.35, c: 0xe9ffd0 }); }
    // Boss area-attack warnings: red outline at full radius, filling up until the blow lands.
    const tg = [...g.telegraphs().map(t=>({...t,brood:false})),...g.broodChannels().map(t=>({...t,brood:true}))];
    while (this.warns.length < Math.min(tg.length, 8)) {
      // Keep the thin danger outline readable through crowded models; the area fill remains depth-tested.
      const mk = (op: number, depthTest = true) => new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: op, depthWrite: false, depthTest });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.89, 1, 48).rotateX(-Math.PI / 2), mk(0.86, false));
      const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mk(0.25)); ring.add(fill);
      const edge = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.035, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x391219, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }));
      edge.renderOrder = 7; ring.add(edge); ring.renderOrder = 8; this.scene.add(ring); this.warns.push(ring);
    }
    this.warns.forEach((m, i) => {
      const t = tg[i]; m.visible = !!t; if (!t) return;
      m.position.set(t.x, 0.3, t.y); m.scale.setScalar(t.r);
      const fill = m.children[0] as THREE.Mesh, edge=m.children[1] as THREE.Mesh;
      (m.material as THREE.MeshBasicMaterial).color.setHex(t.brood?0xdba6ff:0xff3a2a);
      (fill.material as THREE.MeshBasicMaterial).color.setHex(t.brood?0xa458f2:0xff3a2a);
      (edge.material as THREE.MeshBasicMaterial).color.setHex(t.brood?0x45215f:0x391219);
      const pulse = t.k >= 1 ? 0.5 + 0.5 * Math.sin(this.time * 10) : 1;
      fill.scale.setScalar(Math.max(0.05, t.k)); (fill.material as THREE.MeshBasicMaterial).opacity = 0.13 + 0.22 * t.k * pulse;
      (m.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.2 * t.k * pulse;
    });
    this.zones.forEach((z, i) => { const d = sh.zones[i]; z.visible = !!d; if (d) { z.position.set(d.x, 0.15, d.y); z.scale.set(d.r, 1, d.r); (z.material as THREE.MeshBasicMaterial).color.setHex(CAST_COL[cls] ?? 0x9fe0ff); (z.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(this.time * 6) * 0.12; z.rotation.y = this.time * 0.8 * (i % 2 ? -1 : 1); } });
    for (const f of this.flashes) { if (f.t <= 0) { f.mesh.visible = false; continue; } f.t -= dt; const k = 1 - f.t / f.T; if (f.col) { f.mesh.scale.set(f.r * (1 - k * 0.6), 1, f.r * (1 - k * 0.6)); } else f.mesh.scale.setScalar(f.r * (0.4 + 0.6 * Math.sqrt(k))); (f.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (f.col ? 0.7 : 0.9); }
    this.meteors.forEach((mt, i) => { const d = sh.delayed[i]; mt.visible = !!d; if (d) { mt.position.set(d.x + d.t * 6, 0.8 + d.t * 26, d.y + d.t * 6); mt.rotation.x += dt * 4; } });
    // Rings and particles.
    for (const sp of this.spikes) { if (sp.t <= 0) { sp.mesh.visible = false; continue; } sp.t -= dt; const k = sp.t / 0.7; sp.mesh.position.y = Math.min(0.8, (1 - k) * 4) - (k < 0.3 ? (0.3 - k) * 3 : 0); (sp.mesh.material as THREE.MeshLambertMaterial).opacity = Math.min(1, k * 3); }
    for (const o of this.rings) { if (o.t <= 0) { o.mesh.visible = false; continue; } o.t -= dt; const k = 1 - o.t / o.T; o.mesh.scale.setScalar(Math.max(0.3, o.r * (0.3 + 0.7 * k))); (o.mesh.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k); }
    let npar = 0;
    { let k = 0; for (const p of this.pv) if ((p.t -= dt) > 0) this.pv[k++] = p; this.pv.length = k; } // in place: no new array per frame
    for (const p of this.pv) {
      p.vy -= (p.g ?? 18) * dt; p.x += p.vx * dt; p.y = Math.max(0.1, p.y + p.vy * dt); p.z += p.vz * dt;
      this.m.compose(this.v.set(p.x, p.y, p.z), this.q.setFromAxisAngle(UP, p.t * 9), this.s.setScalar(Math.min(1, p.t * 2.5)));
      this.parts.setMatrixAt(npar, this.m); this.parts.setColorAt(npar++, this.col.setHex(p.c));
    }
    const t = w.alive[h] ? w.validTarget(h) : -1;
    this.targetRing.visible = t >= 0 && w.kind[t] === KIND.enemy;
    if (this.targetRing.visible) { this.targetRing.position.set(w.x[t], 0.1, w.y[t]); this.targetRing.scale.setScalar(w.r[t] * 1.3); }
    this.marker.visible = this.markerT > 0;
    if (this.markerT > 0) { this.markerT -= dt; this.marker.scale.setScalar(1 + (0.8 - this.markerT)); (this.marker.material as THREE.MeshBasicMaterial).opacity = this.markerT; }
    if (this.stoneMat) { this.bastionHurt = Math.max(0, this.bastionHurt - dt); this.stoneMat.emissive.setRGB(this.bastionHurt * 1.2, 0, 0); }
    this.autoQuality(elapsed); this.drawPuffs(dt); this.drawCoins(dt, g); this.drawHook(dt, g);
    if (this.campFire) { const f = this.campFire, t = this.time, k = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3 + 1) * 0.1;
      f.children[0].scale.set(1 + Math.sin(t * 9) * 0.08, k, 1 + Math.cos(t * 8) * 0.08); f.children[1].scale.set(1, 1 + Math.sin(t * 17 + 2) * 0.2, 1); f.rotation.y = t * 0.8;
      if ((this.smokeFxT -= dt) <= 0 && this.pv.length < 470) { this.smokeFxT = 0.35; this.sparkle(f.position.x, f.position.z, 0.25, 0x8a8a8a, 1, 2.2, 1.4); } }
    { const h = g.heroId; if (g.w.alive[h] && g.campBuffT > 0 && (this.buffFxT -= dt) <= 0 && this.pv.length < 480) { this.buffFxT = 0.3; this.sparkle(this.sx[h], this.sy[h], 0.9, 0xb8ff6a, 2, 2.5, 0.6); } } // «Сила рощи»
    { const h = g.heroId; if (g.w.alive[h] && this.pv.length < 470 && Math.random() < dt * 5) { if (g.burning(h)) this.sparkle(this.sx[h], this.sy[h], 0.5, 0xff7a2a, 1, 2.5, 0.45); else if (g.poisoned(h)) this.sparkle(this.sx[h], this.sy[h], 0.5, 0x8ae04a, 1, 1.5, 0.6); } }
    { const h = g.heroId; if (g.w.alive[h] && g.w.slowT[h] > 0 && (this.slowFxT -= dt) <= 0 && this.pv.length < 500) { this.slowFxT = 0.22; this.sparkle(this.sx[h], this.sy[h], 0.7, this.theme === 'swamp' ? 0x9ac85a : 0xd8f4ff, 3, 1.2, 0.5); } } // slowed: mire bubbles / frost
    { // The Bastion shows its wounds: smoke below half health, fire below a quarter.
      const b = g.bastionId, k = w.hp[b] / w.maxHp[b], bx = this.map.bastion.x, by = this.map.bastion.y, br = this.map.bastion.radius;
      if (k < 0.5 && (this.smokeT -= dt) <= 0) { this.smokeT = k < 0.25 ? 0.06 : 0.14;
        const a = Math.random() * 6.283, rr = br * (0.4 + Math.random() * 0.6);
        this.smokes.push({ x: bx + Math.cos(a) * rr, y: 4 + Math.random() * 4, z: by + Math.sin(a) * rr, t: 0, dark: k < 0.25 });
        if (k < 0.25) this.burst(bx + Math.cos(a) * rr, by + Math.sin(a) * rr, Math.random() < 0.5 ? 0xff7a2a : 0xffc04a, 2, 0.6, 2.5, 4 + Math.random() * 3, 0.5); }
      if (this.smokes.length) {
        if (!this.smokeMesh) { this.smokeMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0x5a5650, transparent: true, opacity: 0.45, depthWrite: false }), 80); this.smokeMesh.frustumCulled = false; this.scene.add(this.smokeMesh); }
        let n = 0; for (const p of this.smokes) { p.t += dt; if (p.t > 2.4 || n >= 80) continue; const s2 = (0.6 + p.t * 1.1) * (1 - Math.max(0, p.t - 1.8) / 0.6);
          this.m.compose(this.v.set(p.x + p.t * 0.8, p.y + p.t * 2.2, p.z + p.t * 0.5), this.q.setFromAxisAngle(UP, p.t), this.s.setScalar(s2)); this.smokeMesh.setMatrixAt(n, this.m); this.smokeMesh.setColorAt(n++, this.col.setHex(p.dark ? 0x3a3632 : 0x7a7670)); }
        this.smokes = this.smokes.filter(p => p.t <= 2.4); this.smokeMesh.count = n; this.smokeMesh.instanceMatrix.needsUpdate = true; if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
      } else if (this.smokeMesh) this.smokeMesh.count = 0;
    }
    for (const p of this.portals) p.rotateZ(dt * 2.2);
    // Mood: evening comes with later waves; the sky reddens while a boss is alive.
    let bossAlive = false; for (let i = 0; i < w.n; i++) if (w.alive[i] && w.kind[i] === KIND.enemy && w.flags[i] & FLAG.boss) { bossAlive = true; break; }
    const dusk = Math.min(1, Math.max(0, (g.wave - g.chapter.waveOffset - 10) / Math.max(10, g.lastWave - g.chapter.waveOffset - 10)));
    uWind.value = this.time;
    if (this.glowMat) this.glowMat.opacity = Math.min(0.95, 0.22 + dusk * 0.65 + (this.theme === 'winter' ? 0.15 : 0) + (bossAlive ? 0.15 : 0)) * (0.92 + Math.sin(this.time * 7.3) * 0.04 + Math.sin(this.time * 3.1) * 0.04);
    const want = this.skyDay.clone().lerp(this.skyDusk, dusk * 0.7); if (bossAlive) want.lerp(this.skyBoss, 0.6);
    if (g.stormT > 0) want.lerp(STORM_SKY, 0.75); // sandstorm: the air turns ochre
    this.sky.lerp(want, Math.min(1, dt * 1.5));
    if (this.weather) { const wm = this.weather.material as THREE.ShaderMaterial; wm.uniforms.uFall.value += ((g.stormT > 0 ? 3.5 : this.theme === 'desert' ? 0.35 : wm.uniforms.uFall.value) - wm.uniforms.uFall.value) * Math.min(1, dt * 2); }
    (this.scene.background as THREE.Color).copy(this.sky); (this.scene.fog as THREE.Fog).color.copy(this.sky);
    this.hemi.color.copy(this.sky).lerp(Renderer3D.SKY_TINT, 0.6); this.sun.intensity = 1.9 - dusk * 0.5 - (bossAlive ? 0.35 : 0);

    const flag = this.bastion.getObjectByName('flag'); if (flag) flag.rotation.y = this.reducedMotion.matches?0:Math.sin(this.time*2)*.3;
    this.bastion.scale.setScalar(g.invulnT > 0 && g.invulnBastion ? 1.04 : 1);

    // Dying enemies: tip over backwards, sink and shrink for 0.6 s (drawn as extra instances of their type).
    const CT = 0.6;
    this.corpses = this.corpses.filter(c => (c.t += dt) < CT);
    for (const c of this.corpses) {
      const im = this.enemyMesh.get(c.type), n = this.enemyCount.get(c.type) ?? 0; if (!im || n >= im.instanceMatrix.count) continue;
      const k = c.t / CT, fall = Math.min(1, k * 2.2), sc = c.r * (c.boss ? 1.2 : 1.26) * (1 - Math.max(0, k - 0.5) * 1.6);
      this.q.setFromEuler(this.eu.set(-fall * 1.45, c.a, 0, 'YXZ'));
      this.m.compose(this.v.set(c.x, -Math.max(0, k - 0.45) * 1.2, c.y), this.q, this.s.set(sc, sc, sc));
      im.setMatrixAt(n, this.m); this.walkAttr.get(im)?.setXYZ(n, 0, 0, 0); im.setColorAt(n, this.col.setRGB(1 - k * 0.5, 1 - k * 0.6, 1 - k * 0.6));
      this.enemyCount.set(c.type, n + 1);
    }
    // Empty preallocated enemy/summon models have no pixels or shadows. Hide
    // them from Three's render-list traversal until a live instance exists.
    for (const [type, im] of this.enemyMesh) { im.count = this.enemyCount.get(type) ?? 0; im.visible = im.count > 0; }
    this.eliteRings.count = ne; markInstancePrefix(this.eliteRings.instanceMatrix,ne);
    const ol2 = this.sun.castShadow || location.hash === '#hq'; // contours cost a second pass: off on low quality
    for (const [im, ol] of this.outlines) { ol.count = im.count; ol.visible = ol2 && im.count > 0; }
    this.heroOutline.visible = ol2;
    this.summonMeshes.forEach((m, k) => { if (m) { m.count = sc2[k]; m.visible = m.count > 0; } }); if (this.clones) { this.clones.count = ncl; this.clones.visible = ncl > 0; }
    this.shadows.count = ns; this.shots.count = np; this.orbs.count = no; this.hpBg.count = nh; this.hpFg.count = nh; this.hpTr.count = nh; markInstancePrefix(this.hpTr.instanceMatrix,nh); this.parts.count = npar;
    for (const [im,a] of this.walkAttr) markInstancePrefix(a,im.count);
    for (const im of [...this.enemyMesh.values(), ...this.summonMeshes, this.clones, this.shadows, this.shots, this.orbs, this.hpBg, this.hpFg, this.parts]) {
      if (!im) continue; markInstancePrefix(im.instanceMatrix,im.count); markInstancePrefix(im.instanceColor,im.count);
    }
    this.renderer.render(this.scene, this.camera);
  }
  private warns: THREE.Mesh[] = [];
  private aimRing: THREE.Mesh | null = null; private aimLine: THREE.Mesh | null = null;
  /** Touch aiming marker: target circle and a line from the hero (red when the drag would cancel). */
  showAim(hx: number, hy: number, x: number, y: number, r: number, line: boolean, cancel: boolean) {
    if (!this.aimRing) {
      const m = () => new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.75, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
      this.aimRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), m());
      const fill = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40).rotateX(-Math.PI / 2), m()); (fill.material as THREE.MeshBasicMaterial).opacity = 0.22; this.aimRing.add(fill);
      this.aimLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), m());
      this.aimRing.renderOrder = this.aimLine.renderOrder = 9; this.scene.add(this.aimRing, this.aimLine);
    }
    const col = cancel ? 0xff5a4a : 0xfff2a0;
    (this.aimRing.material as THREE.MeshBasicMaterial).color.setHex(col); ((this.aimRing.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(col); (this.aimLine!.material as THREE.MeshBasicMaterial).color.setHex(col);
    this.aimRing.visible = true; this.aimRing.position.set(x, 0.2, y); this.aimRing.scale.setScalar(Math.max(1.3, r));
    const d = Math.hypot(x - hx, y - hy);
    this.aimLine!.visible = line || d > 0.5; this.aimLine!.position.set(hx, 0.19, hy); this.aimLine!.rotation.y = Math.atan2(x - hx, y - hy); this.aimLine!.scale.set(line ? 0.5 : 0.18, 1, d);
  }
  hideAim() { if (this.aimRing) { this.aimRing.visible = false; this.aimLine!.visible = false; } }
  /** Which co-op player this page plays (0 alone); forgets teammates' rigs from an earlier game. */
  setPlayer(p: number) { this.me = p; for (const o of this.others.values()) this.scene.remove(o.rig.root); this.others.clear(); }
  /** Numbers for the on-screen performance counter (Settings → counter). */
  perfInfo() {
    const i = this.renderer.info, gl = this.renderer.getContext();
    if (this.gpuName === undefined) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); this.gpuName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)); }
    return { calls: i.render.calls, tris: i.render.triangles, pr: this.pixelRatio, w: this.canvas.width, h: this.canvas.height, parts: this.pv.length + this.puffs.length + this.coins.length, corpses: this.corpses.length, shadows: this.sun.castShadow, quality: this.quality, gpu: this.gpuName, geos: i.memory.geometries, tex: i.memory.textures };
  }
  private gpuName: string | undefined;
  setQualityMode(m: 'auto' | 'low' | 'mid' | 'high') { this.qmode = m; this.qApplied = ''; this.timing.reset(); this.goodWindows = 0; }
  private autoQuality(dt: number) {
    const avg=this.timing.sample(dt);
    if (location.hash === '#hq') { this.sun.castShadow = true; this.quality = 'высокое (зафиксировано)'; return; }
    if (this.qmode !== 'auto') { // fixed by the player in settings
      if (this.qApplied === this.qmode) return; this.qApplied = this.qmode;
      const pr = this.qmode === 'low' ? 0.75 : this.qmode === 'mid' ? 1 : Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1);
      this.pixelRatio = pr; this.renderer.setPixelRatio(pr); this.resize();
      this.sun.castShadow = this.qmode !== 'low'; for (const d of this.deco) d.visible = this.qmode !== 'low';
      this.quality = { low: 'низкое', mid: 'среднее', high: 'высокое' }[this.qmode] + ' (выбрано)'; return;
    }
    if(avg===undefined)return;
    const steps = [2, 1.5, 1, 0.75, 0.6], cur = steps.findIndex(p => p <= this.pixelRatio + 1e-6);
    let next = this.pixelRatio;
    if (avg > 1 / 40 && cur < steps.length - 1) { next = steps[Math.min(steps.length - 1, cur + (avg > 1 / 22 ? 2 : 1))]; this.goodWindows = 0; } // slow: step down (two steps if very slow)
    else if (avg < 1 / 58) { if (++this.goodWindows >= 3 && cur > 0 && steps[cur - 1] <= Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1)) { next = steps[cur - 1]; this.goodWindows = 0; } } // smooth for ~4.5 s: step up
    else this.goodWindows = 0;
    if (next !== this.pixelRatio) { this.pixelRatio = next; this.renderer.setPixelRatio(next); this.resize(); }
    this.quality = next >= 1.5 ? 'высокое' : next >= 1 ? 'среднее' : 'низкое';
    this.sun.castShadow = next >= 1; // real shadows on medium/high, blob shadows on low
    for (const d of this.deco) d.visible = next >= 1; // grass and flowers only on medium/high
  }
  private outlines = new Map<THREE.InstancedMesh, THREE.InstancedMesh>();
  private heroOutline = outlineMaterial({ value: 0 }, 0.04);
  /** Contour for an instanced mesh: shares its geometry and instance matrices. */
  private addOutline(im: THREE.InstancedMesh, thickness: number) {
    const ol = new THREE.InstancedMesh(im.geometry, outlineMaterial(this.uTime, thickness), im.instanceMatrix.count);
    ol.instanceMatrix = im.instanceMatrix; ol.frustumCulled = false; ol.count = 0;
    this.outlines.set(im, ol); this.scene.add(ol);
  }
  private makeHero(cls: string) {
    this.heroCls = cls;
    if (this.hero) this.scene.remove(this.hero);
    if (this.clones) this.scene.remove(this.clones);
    const geo = heroModel(cls, HERO_COL[cls] ?? 0x5ab0ff);
    this.rig = heroRig(cls, HERO_COL[cls] ?? 0x5ab0ff);
    this.hero = this.rig.root;
    const parts: THREE.Mesh[] = []; this.hero.traverse(o => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh); });
    for (const p of parts) { p.castShadow = true; const ol = new THREE.Mesh(p.geometry, this.heroOutline); p.add(ol); }
    this.hero.scale.setScalar(1.55);
    this.clones = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), transparent: true, opacity: 0.55 }), 16);
    this.clones.count = 0; this.clones.frustumCulled = false;
    this.scene.add(this.hero, this.clones);
  }
}

/** Renders a still of each hero model into data URLs for the start screen (one short-lived WebGL context). */
export function heroPreviews(size = 240): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(size, size, false);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 0.1, 50);
    cam.position.set(2.9, 2.8, 5.4); cam.lookAt(0, 1.45, 0);
    scene.add(new THREE.HemisphereLight(0xfff4dc, 0x3a5a2a, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(3, 6, 4); scene.add(sun);
    const rim = new THREE.DirectionalLight(0xffe7a8, 1.6); rim.position.set(-4, 3, -5); scene.add(rim); // warm rim light separates the figure from the card
    for (const cls of Object.keys(content.heroes)) {
      const rig = heroRig(cls, HERO_COL[cls] ?? 0x5ab0ff);
      rig.root.rotation.y = 0.5; rig.armR.rotation.x = -0.5; rig.legL.rotation.x = 0.3; rig.legR.rotation.x = -0.3;
      scene.add(rig.root); r.render(scene, cam); out[cls] = r.domElement.toDataURL(); scene.remove(rig.root);
    }
    r.dispose(); r.forceContextLoss();
  } catch { /* previews are optional */ }
  return out;
}
