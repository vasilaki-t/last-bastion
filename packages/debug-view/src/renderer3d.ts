// Low-poly 3D renderer (spec 01 §11, spec 04 §5): reads the core's world arrays each frame and draws
// the map, the Bastion, units (instanced), projectiles, zones and HP bars. The game logic never sees it.
import * as THREE from 'three';
import { content } from '@lb/content';
import { FLAG, Game, KIND } from '@lb/core';

const MAX = 1024;
const TYPE_COL: Record<string, number> = { raider: 0xc8503a, hound: 0xd8893a, crossbow: 0xb06ad0, plate: 0x8a8f9a, healer: 0x5ab070, warlock: 0x7a5ae0, bomber: 0xe0b83a, guardian: 0x9a7a5a, swarm_queen: 0xb04aa0, rift_lord: 0x6a1a8a, frost_titan: 0x8ec8e8, void_herald: 0x3a1a5a };
const HERO_COL: Record<string, number> = { warrior: 0xe3b341, archer: 0x5fd08a, mage: 0x7aa8ff, assassin: 0x8a7ad8, paladin: 0xf0e0a0, necromancer: 0x9ac0a0 };

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const mat = (color: number, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

export class Renderer3D {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private target = new THREE.Vector3();
  zoom = 1;
  private enemies: THREE.InstancedMesh;
  private bosses: THREE.InstancedMesh;
  private allies: THREE.InstancedMesh;
  private shadows: THREE.InstancedMesh;
  private shots: THREE.InstancedMesh;
  private hpBg: THREE.InstancedMesh;
  private hpFg: THREE.InstancedMesh;
  private hero: THREE.Group;
  private heroBody: THREE.Mesh;
  private heroRing: THREE.Mesh;
  private zones: THREE.Mesh[] = [];
  private bastion: THREE.Group;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private col = new THREE.Color();
  private time = 0;

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'gl';
    parent.prepend(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.scene.background = new THREE.Color(0x9fc7e6);
    this.scene.fog = new THREE.Fog(0x9fc7e6, 70, 140);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    this.scene.add(new THREE.HemisphereLight(0xfff4dc, 0x3a5a2a, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(30, 60, 20); this.scene.add(sun);
    this.buildMap();
    this.bastion = this.buildBastion(); this.scene.add(this.bastion);

    const blob = new THREE.IcosahedronGeometry(1, 0);
    this.enemies = new THREE.InstancedMesh(blob, mat(0xffffff), MAX); this.enemies.count = 0;
    this.bosses = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(0xffffff), 16); this.bosses.count = 0;
    const ally = new THREE.CylinderGeometry(0.6, 0.8, 1.6, 6); ally.translate(0, 0.8, 0);
    this.allies = new THREE.InstancedMesh(ally, mat(0xffffff, { transparent: true, opacity: 0.85 }), 128); this.allies.count = 0;
    this.shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), MAX); this.shadows.count = 0;
    this.shots = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.25, 0), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), 512); this.shots.count = 0;
    const bar = new THREE.PlaneGeometry(1, 0.14);
    this.hpBg = new THREE.InstancedMesh(bar, new THREE.MeshBasicMaterial({ color: 0x111111, depthTest: false, transparent: true }), MAX); this.hpBg.count = 0; this.hpBg.renderOrder = 10;
    const fg = new THREE.PlaneGeometry(1, 0.1); fg.translate(0.5, 0, 0);
    this.hpFg = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }), MAX); this.hpFg.count = 0; this.hpFg.renderOrder = 11;
    for (const im of [this.enemies, this.bosses, this.allies, this.shadows, this.shots, this.hpBg, this.hpFg]) { im.frustumCulled = false; this.scene.add(im); }

    this.hero = new THREE.Group();
    this.heroBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.5, 7).translate(0, 0.75, 0), mat(0xffffff));
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0).translate(0, 1.85, 0), mat(0xf0d0b0));
    const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.3).translate(0.65, 1.0, 0.45), mat(0xdfe7ee));
    this.heroRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 24).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.8 }));
    this.hero.add(this.heroBody, head, weapon, this.heroRing);
    this.hero.scale.setScalar(1.3);
    this.scene.add(this.hero);
    for (let i = 0; i < 12; i++) {
      const z = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.22, depthWrite: false }));
      z.visible = false; this.zones.push(z); this.scene.add(z);
    }
    this.resize();
  }

  private buildMap() {
    const m = content.map, half = m.size / 2;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(m.size + 80, m.size + 80, 40, 40).rotateX(-Math.PI / 2), mat(0x5c9a48));
    const pos = ground.geometry.attributes.position, r = rng(7);
    for (let i = 0; i < pos.count; i++) pos.setY(i, (r() - 0.5) * 0.35); // gentle low-poly bumps
    ground.geometry.computeVertexNormals();
    this.scene.add(ground);
    const dirt = mat(0xb89a68);
    for (const g of m.gates) {
      for (let i = 0; i < g.road.length - 1; i++) {
        const [ax, ay] = g.road[i], [bx, by] = g.road[i + 1], len = Math.hypot(bx - ax, by - ay);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.12, 5), dirt);
        seg.position.set((ax + bx) / 2, 0.06, (ay + by) / 2); seg.rotation.y = -Math.atan2(by - ay, bx - ax);
        this.scene.add(seg);
      }
      const [gx, gy] = g.road[0];
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.8, 6, 10, Math.PI), mat(0x4a3a5a));
      arch.position.set(gx, 0, gy); arch.rotation.y = Math.atan2(gx, gy) + Math.PI / 2; this.scene.add(arch);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xb05ae0, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
      glow.position.copy(arch.position); glow.rotation.y = arch.rotation.y; this.scene.add(glow);
    }
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(m.plazaRadius, m.plazaRadius + 1, 0.2, 24), mat(0xc9b68e)); plaza.position.y = 0.05; this.scene.add(plaza);
    const f = m.fountain;
    const basin = new THREE.Mesh(new THREE.RingGeometry(f.radius * 0.85, f.radius, 16).rotateX(-Math.PI / 2), mat(0x9a9ea8)); basin.position.set(f.x, 0.2, f.y);
    const water = new THREE.Mesh(new THREE.CircleGeometry(f.radius * 0.85, 16).rotateX(-Math.PI / 2), mat(0x5ab0ff, { emissive: 0x1a4a8a, transparent: true, opacity: 0.7 })); water.position.set(f.x, 0.18, f.y);
    this.scene.add(basin, water);
    const shopCol: Record<string, number> = { xp_altar: 0x8a6ad0, training: 0xd05a4a, forge: 0x6a6a6a, arcane: 0x4a8ad0 };
    for (const s of m.shops) {
      const house = new THREE.Group();
      house.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 4).translate(0, 1.3, 0), mat(0xe8dcc0)));
      house.add(new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4).rotateY(Math.PI / 4).translate(0, 3.7, 0), mat(shopCol[s.id] ?? 0x888888)));
      house.position.set(s.x * 1.25, 0, s.y * 1.25); this.scene.add(house);
    }
    // Trees and rocks away from roads, plaza and gates.
    const near = (x: number, y: number) => {
      if (Math.hypot(x, y) < m.plazaRadius + 4) return true;
      for (const g of m.gates) for (let i = 0; i < g.road.length - 1; i++) {
        const [ax, ay] = g.road[i], [bx, by] = g.road[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
        if (Math.hypot(x - ax - t * dx, y - ay - t * dy) < 6) return true;
      }
      return false;
    };
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 1.4, 5).translate(0, 0.7, 0), mat(0x6a4a2a), 900);
    const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 3.6, 6).translate(0, 3.0, 0), mat(0x2f6a35), 900);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.9, 0), mat(0x8a8a8a), 120);
    let n = 0, k = 0;
    for (let i = 0; i < 4000 && n < 900; i++) {
      const x = (r() - 0.5) * (m.size + 60), y = (r() - 0.5) * (m.size + 60);
      if (near(x, y)) continue;
      const sc = 0.7 + r() * 0.8;
      this.m.compose(this.v.set(x, 0, y), this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), this.s.set(sc, sc * (0.8 + r() * 0.5), sc));
      trunks.setMatrixAt(n, this.m); crowns.setMatrixAt(n, this.m);
      crowns.setColorAt(n, this.col.setHSL(0.3 + r() * 0.08, 0.45, 0.25 + r() * 0.12)); n++;
      if (k < 120 && r() < 0.12) { this.m.compose(this.v.set(x + 2, 0.3, y + 1), this.q.identity(), this.s.set(sc, sc * 0.7, sc)); rocks.setMatrixAt(k++, this.m); }
    }
    trunks.count = crowns.count = n; rocks.count = k;
    this.scene.add(trunks, crowns, rocks);
    void half;
  }
  private buildBastion() {
    const g = new THREE.Group(), stone = mat(0xbdb6a8), roof = mat(0x2f5aa8), r = content.map.bastion.radius;
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.6, 3, 8).translate(0, 1.5, 0), stone));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.6, 4, 8).translate(0, 5, 0), stone));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(r * 0.75, 3, 8).translate(0, 8.5, 0), roof));
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 4.5, 6).translate(x, 2.25, z), stone));
      g.add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.8, 6).translate(x, 5.4, z), roof));
    }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1).translate(0.8, 0, 0), new THREE.MeshBasicMaterial({ color: 0xf2c14e, side: THREE.DoubleSide }));
    flag.position.set(0, 10.5, 0); g.add(flag);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5).translate(0, 10, 0), mat(0x4a3a2a)));
    return g;
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    const view = 26 / this.zoom, a = w / h;
    const halfH = a >= 1 ? view / 2 : view / 2 / a, halfW = halfH * a;
    Object.assign(this.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    this.camera.updateProjectionMatrix();
  }
  /** Screen point → ground point (core coordinates). */
  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const ndc = new THREE.Vector3((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1, 0).unproject(this.camera);
    const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
    const t = -ndc.y / dir.y;
    return { x: ndc.x + dir.x * t, y: ndc.z + dir.z * t };
  }
  /** Core point at height h → screen pixels (for overlay text). */
  project(x: number, y: number, h = 0) { const p = new THREE.Vector3(x, h, y).project(this.camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, on: p.z < 1 }; }

  render(g: Game, dt: number) {
    this.time += dt;
    const w = g.w, h = g.heroId;
    const tx = w.alive[h] ? w.x[h] : 0, ty = w.alive[h] ? w.y[h] : 0;
    this.target.lerp(this.v.set(tx, 0, ty), 0.15);
    this.camera.position.set(this.target.x + 40, 46, this.target.z + 40);
    this.camera.lookAt(this.target);
    const camQ = this.camera.quaternion;

    let ne = 0, nb = 0, na = 0, ns = 0, nh = 0;
    const bar = (x: number, y: number, top: number, width: number, frac: number, color: number) => {
      this.m.compose(this.v.set(x, top, y), camQ, this.s.set(width, 1, 1)); this.hpBg.setMatrixAt(nh, this.m);
      this.m.compose(this.v.set(x, top, y).add(new THREE.Vector3(-width / 2, 0, 0).applyQuaternion(camQ)), camQ, this.s.set(width * Math.max(0, frac), 1, 1));
      this.hpFg.setMatrixAt(nh, this.m); this.hpFg.setColorAt(nh, this.col.setHex(color)); nh++;
    };
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i]) continue;
      const k = w.kind[i], x = w.x[i], y = w.y[i], r = w.r[i];
      if (k === KIND.bastion) { bar(x, y, 12.5, 8, w.hp[i] / w.maxHp[i], 0xf2c14e); continue; }
      if (k !== KIND.hero) { this.m.compose(this.v.set(x, 0.05, y), this.q.identity(), this.s.set(r * 1.1, 1, r * 1.1)); this.shadows.setMatrixAt(ns++, this.m); }
      const bob = Math.abs(Math.sin(this.time * 8 + i)) * 0.15;
      if (k === KIND.enemy) {
        const boss = (w.flags[i] & FLAG.boss) !== 0, type = g.enemyTypes[w.type[i]];
        const sc = r * (boss ? 1.1 : 1.15);
        this.m.compose(this.v.set(x, sc + bob, y), this.q.setFromAxisAngle(this.v.clone().set(0, 1, 0), i), this.s.set(sc, sc * 1.15, sc));
        this.col.setHex(TYPE_COL[type] ?? 0xc04a3a);
        if (w.stun[i] > 0) this.col.lerp(new THREE.Color(0xffff88), 0.5);
        if (w.slowT[i] > 0) this.col.lerp(new THREE.Color(0x9fd8ff), 0.4);
        if (w.flags[i] & FLAG.elite) this.col.lerp(new THREE.Color(0xffd040), 0.25);
        if (boss) { this.bosses.setMatrixAt(nb, this.m); this.bosses.setColorAt(nb++, this.col); }
        else { this.enemies.setMatrixAt(ne, this.m); this.enemies.setColorAt(ne++, this.col); }
        if (w.hp[i] < w.maxHp[i]) bar(x, y, sc * 2.4 + 0.6, boss ? 5 : Math.max(1.4, r * 2.6), w.hp[i] / w.maxHp[i], 0xe0553d);
      } else if (k === KIND.summon) {
        this.m.compose(this.v.set(x, bob, y), this.q.identity(), this.s.set(r * 0.9, r * 1.1, r * 0.9));
        this.allies.setMatrixAt(na, this.m); this.allies.setColorAt(na++, this.col.setHex(w.type[i] === 1 ? HERO_COL[g.hero.def === content.heroes.assassin ? 'assassin' : 'warrior'] : 0xe8e8d8));
        if (w.hp[i] < w.maxHp[i]) bar(x, y, 2.2, 1.4, w.hp[i] / w.maxHp[i], 0x5ccf6a);
      }
    }
    // Hero
    this.hero.visible = w.alive[h] === 1;
    if (this.hero.visible) {
      this.hero.position.set(w.x[h], Math.abs(Math.sin(this.time * 9)) * 0.12, w.y[h]);
      this.hero.rotation.y = -Math.atan2(g.facing.y, g.facing.x) + Math.PI / 2;
      const cls = Object.keys(content.heroes).find(id => content.heroes[id] === g.hero.def) ?? 'warrior';
      (this.heroBody.material as THREE.MeshLambertMaterial).color.setHex(HERO_COL[cls] ?? 0x5ab0ff);
      for (const o of this.hero.children) { const mm = (o as THREE.Mesh).material as THREE.Material; mm.transparent = true; mm.opacity = g.stealthT > 0 ? 0.35 : 1; }
      (this.heroRing.material as THREE.MeshBasicMaterial).color.setHex(g.invulnT > 0 ? 0xffffff : g.shieldT > 0 && g.shield > 0 ? 0xf2e08a : 0xf2c14e);
      bar(w.x[h], w.y[h], 3.0, 2.2, w.hp[h] / w.maxHp[h], 0x5ccf6a);
    }
    // Projectiles and missiles
    const sh = g.debugShapes();
    let np = 0;
    for (const p of [...sh.projectiles, ...sh.missiles]) { if (np >= 512) break; this.m.compose(this.v.set(p.x, 1.2, p.y), this.q.identity(), this.s.set(1, 1, 1)); this.shots.setMatrixAt(np++, this.m); }
    // Zones and delayed strikes
    const zs = [...sh.zones.map(z => ({ ...z, c: 0x9fe0ff })), ...sh.delayed.map(d => ({ x: d.x, y: d.y, r: 6, c: 0xff7a3a }))];
    this.zones.forEach((z, i) => { const d = zs[i]; z.visible = !!d; if (d) { z.position.set(d.x, 0.15, d.y); z.scale.set(d.r, 1, d.r); (z.material as THREE.MeshBasicMaterial).color.setHex(d.c); } });
    // Bastion flash under invulnerability
    this.bastion.scale.setScalar(g.invulnT > 0 && g.invulnBastion ? 1.04 : 1);

    this.enemies.count = ne; this.bosses.count = nb; this.allies.count = na; this.shadows.count = ns; this.shots.count = np; this.hpBg.count = nh; this.hpFg.count = nh;
    for (const im of [this.enemies, this.bosses, this.allies, this.shadows, this.shots, this.hpBg, this.hpFg]) {
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
