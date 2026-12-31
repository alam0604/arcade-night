import * as THREE from 'three';
import { H, W } from '../engine/base';
import { Stage } from './stage';
import { Swarm, col } from './kit';

export type Shot = 'intro' | 'menu' | 'play';
export const U = 30; // game pixels per world unit
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; w: number; life: number; max: number; size: number; c: THREE.Color; g: number }

/**
 * A place that a game happens in. The game object stays the only source of truth:
 * a world reads it once per frame and never writes to it.
 */
export abstract class World {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  /** Everything on the playfield lives here, in playfield units. */
  field = new THREE.Group();
  t = 0;
  /** Playfield size, matching the game's w and h. */
  gw: number = W; gh: number = H;
  protected bits: Bit[] = []; protected debris!: Swarm; private bitAt = 0;
  private shot: Shot = 'intro'; private k = 1; private from = new THREE.Vector3(); private fromLook = new THREE.Vector3(); private look = new THREE.Vector3(); private dur = 1;
  private yaw = 0; private pitch = 0; protected playPos = new THREE.Vector3(); protected playLook = new THREE.Vector3(); side = 0; private slide = 1; private shake = 0;
  /** true: a board you look down on. false: an upright screen. */
  abstract flat: boolean;
  /** View direction from the board toward the camera while playing. */
  abstract view: [number, number, number];
  abstract menu: { pos: [number, number, number]; look: [number, number, number] };
  abstract intro: { pos: [number, number, number]; look: [number, number, number] };
  /** A camera that follows the action. When set, it replaces the fixed play shot. */
  protected chase: ((g: any, pos: THREE.Vector3, look: THREE.Vector3, dt: number) => void) | null = null;
  /** Temporary look-around during play, in radians. Eases back to zero. */
  peek = 0; peeking = false;
  bloom = 0.6; exposure = 1; margin = { x: 0.02, top: 0.03, bottom: 0.03 };
  /** Pixels the scene moves right and up to clear a menu panel. */
  lift = 0;
  /** Points that must stay in view while playing, in game pixels. */
  bounds: [number, number, number][] = [[0, 0, 0], [W, 0, 0], [0, H, 0], [W, H, 0]];

  constructor(readonly stage: Stage, readonly reduced: boolean) {}
  protected abstract build(): void | Promise<void>;
  protected abstract sync(g: any, dt: number): void;
  protected debrisGeo(): THREE.BufferGeometry { return new THREE.BoxGeometry(1, 1, 1); }
  protected debrisMat(): THREE.Material { return new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0 }); }
  get dense() { return this.stage.tier.density; }

  async init() {
    this.scene.add(this.field); await this.build();
    this.debris = new Swarm(this.debrisGeo(), this.debrisMat(), 420, this.field);
    for (let i = 0; i < 420; i++) this.bits.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, w: 0, life: 0, max: 1, size: 1, c: col('#fff'), g: 0 });
    this.stage.attach(this.scene, this.camera, this.bloom, this.exposure); this.stage.fit(); this.reframe(); this.cut('intro');
    this.stage.renderer.compile(this.scene, this.camera);
  }
  /** Game pixels to playfield units. h is height off the board. */
  lx(x: number) { return (x - this.gw / 2) / U; }
  ly(y: number) { return (this.gh / 2 - y) / U; }
  protected put(o: THREE.Object3D, x: number, y: number, h = 0) { if (this.flat) o.position.set(this.lx(x), h, -this.ly(y)); else o.position.set(this.lx(x), this.ly(y), h); }
  private v = new THREE.Vector3();
  /** Game pixels to CSS pixels, for text drawn over the scene. */
  project(x: number, y: number, h = 0.4): [number, number] {
    const v = this.v; if (this.flat) v.set(this.lx(x), h, -this.ly(y)); else v.set(this.lx(x), this.ly(y), h);
    this.field.localToWorld(v).project(this.camera); return [((v.x + 1) / 2) * this.stage.canvas.clientWidth, ((1 - v.y) / 2) * this.stage.canvas.clientHeight];
  }
  private ray = new THREE.Raycaster(); private inv = new THREE.Matrix4();
  /** CSS pixels on the canvas back to game pixels. */
  unproject(px: number, py: number): [number, number] {
    this.ray.setFromCamera(new THREE.Vector2((px / this.stage.canvas.clientWidth) * 2 - 1, 1 - (py / this.stage.canvas.clientHeight) * 2), this.camera);
    const r = this.ray.ray.clone().applyMatrix4(this.inv.copy(this.field.matrixWorld).invert()), o = r.origin, d = r.direction, k = this.flat ? -o.y / d.y : -o.z / d.z, x = o.x + d.x * k, y = this.flat ? -(o.z + d.z * k) : o.y + d.y * k;
    return [x * U + this.gw / 2, this.gh / 2 - y * U];
  }
  /** Called when the game or the screen shape changes. */
  setView(g: any) { this.gw = g.w; this.gh = g.h; }
  /** Finds the nearest camera distance at which the whole playfield fits the screen. */
  reframe() {
    this.camera.aspect = this.stage.aspect; this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); this.field.updateMatrixWorld(true);
    const c = this.field.localToWorld(new THREE.Vector3(0, 0, 0)), d = new THREE.Vector3(...this.view).normalize(), cam = this.camera.clone(), pts = this.bounds.map(([x, y, z]) => this.field.localToWorld(this.flat ? new THREE.Vector3(this.lx(x), z, -this.ly(y)) : new THREE.Vector3(this.lx(x), this.ly(y), z)));
    let lo = 8, hi = 260, off = 0;
    for (let pass = 0; pass < 2; pass++) { lo = 8; hi = 260; for (let i = 0; i < 26; i++) { const D = (lo + hi) / 2; cam.position.copy(c).addScaledVector(d, D); cam.lookAt(c); cam.updateMatrixWorld(true); let x = 0, top = -9, bot = 9; for (const p of pts) { const q = p.clone().project(cam); x = Math.max(x, Math.abs(q.x)); top = Math.max(top, q.y); bot = Math.min(bot, q.y); } off = (top + bot) / 2 - (this.margin.bottom - this.margin.top); if (x < 1 - this.margin.x * 2 && (top - bot) / 2 < 1 - this.margin.top - this.margin.bottom) hi = D; else lo = D; } }
    this.playPos.copy(c).addScaledVector(d, hi);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), sh = off * hi * Math.tan((this.camera.fov * Math.PI) / 360); this.playPos.addScaledVector(up, sh); this.playLook.copy(c).addScaledVector(up, sh);
  }
  private goal(s: Shot, p: THREE.Vector3, l: THREE.Vector3) {
    if (s === 'play') { p.copy(this.playPos); l.copy(this.playLook); return; }
    const q = s === 'menu' ? this.menu : this.intro; l.set(...q.look); p.set(...q.pos);
    if (this.camera.aspect < 1) p.sub(l).multiplyScalar(1.15 / Math.max(0.5, this.camera.aspect)).add(l);
    if (s === 'menu') { const o = p.sub(l), sp = new THREE.Spherical().setFromVector3(o), idle = this.reduced ? 0 : Math.sin(this.t * 0.16) * 0.14; sp.theta += this.yaw + idle; sp.phi = Math.min(1.5, Math.max(0.35, sp.phi + this.pitch)); p.setFromSpherical(sp).add(l); }
  }
  cut(s: Shot) { this.shot = s; this.k = 1; this.goal(s, this.camera.position, this.look); this.camera.lookAt(this.look); }
  fly(s: Shot, seconds: number) { if (this.reduced) return this.cut(s); this.from.copy(this.camera.position); this.fromLook.copy(this.look); this.shot = s; this.k = 0; this.dur = seconds; }
  get playing() { return this.shot === 'play'; }
  get flying() { return this.k < 1; }
  orbit(dx: number, dy: number) { this.yaw -= dx * 0.006; this.pitch = Math.min(0.7, Math.max(-0.5, this.pitch - dy * 0.004)); }

  burst(x: number, y: number, n: number, color: string, speed: number, life: number, size: number) {
    const c = col(color);
    for (let i = 0; i < n; i++) { const b = this.bits[this.bitAt]; this.bitAt = (this.bitAt + 1) % this.bits.length; const a = Math.random() * 6.28, s = (speed / U) * (0.3 + Math.random() * 0.8), up = Math.random(); b.x = this.lx(x); b.c = c; b.life = b.max = life * (0.7 + Math.random() * 0.9); b.size = (size / U) * (0.8 + Math.random() * 1.1); b.r = Math.random() * 6; b.w = (Math.random() - 0.5) * 16; b.vx = Math.cos(a) * s; if (this.flat) { b.y = 0.4; b.z = -this.ly(y); b.vz = Math.sin(a) * s; b.vy = 2 + up * s * 0.8; b.g = 14; } else { b.y = this.ly(y); b.z = 0.3; b.vy = Math.sin(a) * s + 1; b.vz = 1 + up * s * 0.8; b.g = 11; } }
  }
  /** Colours for the end-of-game celebration. */
  party: string[] = ['#ffffff'];
  celebrate() { for (let i = 0; i < 9; i++) this.burst(60 + Math.random() * (this.gw - 120), 100 + Math.random() * (this.gh - 300), 16, this.party[i % this.party.length], 420, 1.8, 9); }

  private fog0: [number, number] | null = null;
  frame(g: any, dt: number) {
    this.t += dt; if (this.stage.fit()) this.reframe();
    if (this.k < 1) this.k = Math.min(1, this.k + dt / this.dur);
    if (g && this.chase) this.chase(g, this.playPos, this.playLook, dt);
    const p = this.v, l = new THREE.Vector3(); this.goal(this.shot, p, l); const e = this.k < 0.5 ? 4 * this.k ** 3 : 1 - Math.pow(-2 * this.k + 2, 3) / 2;
    if (this.k < 1) { p.lerpVectors(this.from, p.clone(), e); l.lerpVectors(this.fromLook, l.clone(), e); } this.camera.position.copy(p); this.look.copy(l);
    this.shake = this.reduced ? 0 : g?.shake ?? 0; if (this.shake > 0) { const s = this.shake * 0.012; this.camera.position.x += (Math.random() - 0.5) * s; this.camera.position.y += (Math.random() - 0.5) * s; }
    this.camera.lookAt(this.look);
    // Tall screens stand further back, so the haze steps back with them.
    const fog = this.scene.fog as THREE.Fog | null; if (fog) { this.fog0 ??= [fog.near, fog.far]; const m = this.menu, d = Math.hypot(m.pos[0] - m.look[0], m.pos[1] - m.look[1], m.pos[2] - m.look[2]) * 1.2, k = Math.max(1, this.camera.position.distanceTo(this.look) / d); fog.near = this.fog0[0] * k; fog.far = this.fog0[1] * k; }
    // In the menu the scene sits beside the panel instead of behind it.
    const W0 = this.stage.canvas.clientWidth, H0 = this.stage.canvas.clientHeight, f = this.shot === 'play' ? 0 : 1; this.slide += (f - this.slide) * (this.reduced ? 1 : Math.min(1, dt * 3.2)); const sx = this.side * this.slide, sy = this.lift * this.slide; if (Math.abs(sx) + Math.abs(sy) > 0.5) this.camera.setViewOffset(W0, H0, -sx, sy, W0, H0); else if (this.camera.view) this.camera.clearViewOffset();
    if (g) this.sync(g, dt);
    this.debris.begin();
    for (const b of this.bits) { if (b.life <= 0) continue; b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt; if (this.flat && b.y < 0.1 && b.vy < 0) { b.y = 0.1; b.vy *= -0.35; b.vx *= 0.6; b.vz *= 0.6; } const s = b.size * Math.min(1, (b.life / b.max) * 2.5); if (s > 0) this.debris.add(b.c, b.x, b.y, b.z, s, s, s, b.r, b.r * 1.3, b.r * 0.7); }
    this.debris.end();
    this.stage.render(this.scene, this.camera);
  }
  /** Sun or moon with a shadow box that just covers the given radius. */
  protected sun(color: string, power: number, pos: [number, number, number], r: number, target: [number, number, number] = [0, 0, 0]) {
    const l = new THREE.DirectionalLight(col(color), power); l.position.set(...pos); l.target.position.set(...target); this.scene.add(l, l.target);
    if (this.stage.tier.shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(this.stage.tier.shadow); const c = l.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 160; l.shadow.normalBias = 0.05; l.shadow.bias = -0.0004; } return l;
  }
  /** Small blurred environment for metal, glass and polish to reflect. */
  protected env(paint: (s: THREE.Scene) => void, k = 1) { const s = new THREE.Scene(); paint(s); const g = new THREE.PMREMGenerator(this.stage.renderer), rt = g.fromScene(s, 0.04); this.scene.environment = rt.texture; this.scene.environmentIntensity = k; g.dispose(); s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
  protected panel(s: THREE.Scene, c: string, k: number, pos: [number, number, number], size: [number, number, number]) { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: col(c).clone().multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); s.add(m); }
  dispose() {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const ms = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const q of ms) { for (const v of Object.values(q)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose(); q.dispose(); } if ((m as any).isInstancedMesh) (m as any).dispose(); });
    this.scene.environment?.dispose(); (this.scene.background as THREE.Texture)?.dispose?.(); this.stage.dispose();
  }
}
