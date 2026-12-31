import { BaseGame, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';

export const LANE = 2.3, ROOF = 2.9, AHEAD = 165;
export const DISTRICTS = ['harbour', 'historic', 'metro', 'festival', 'winter'] as const;
export type District = (typeof DISTRICTS)[number];
export const DISTRICT_NAME: Record<District, string> = { harbour: 'Harbour', historic: 'Old town', metro: 'Metro', festival: 'Festival', winter: 'Winter' };
/** low: jump it. high: slide under it. block: go round. train: long and coming at you. roof: has a ramp, run on top. bike: low and moving. */
export type ObsKind = 'low' | 'high' | 'block' | 'train' | 'roof' | 'bike';
export interface Obs { on: boolean; kind: ObsKind; lane: number; z: number; len: number; k: number; id: number; hit: boolean }
export type ItemKind = 'coin' | 'magnet' | 'shield' | 'double' | 'board' | 'star';
export interface Item { on: boolean; kind: ItemKind; x: number; y: number; z: number }
/** A marked spot for a parkour move. */
export interface Spot { on: boolean; kind: 'wall' | 'vault' | 'leap'; lane: number; z: number; len: number; used: boolean }
const GRAV = 36, JUMP = 12.8;
export const LEN: Record<ObsKind, number> = { low: 0.7, high: 0.7, block: 2.2, train: 26, roof: 34, bike: 1.8 };

export default class NordicRush extends BaseGame {
  raw = true;
  dist = 0; lane = 1; x = 0; vx = 0; y = 0; vy = 0; slideT = 0; inv = 0; energy = 0.5; magnet = 0; double = 0; shield = false; board = 0; move: Spot['kind'] | null = null; moveT = 0; moveLen = 1; moveSide = 1; stumble = 9; coins = 0; landT = 9; steps = 0;
  obs: Obs[] = Array.from({ length: 46 }, (_, i) => ({ on: false, kind: 'low' as ObsKind, lane: 0, z: 0, len: 1, k: 0, id: i, hit: false }));
  items: Item[] = Array.from({ length: 190 }, () => ({ on: false, kind: 'coin' as ItemKind, x: 0, y: 0, z: 0 }));
  spots: Spot[] = Array.from({ length: 6 }, () => ({ on: false, kind: 'wall' as Spot['kind'], lane: 0, z: 0, len: 10, used: false }));
  /** Districts in the order they were chosen, each with its starting distance. */
  route: { z: number; d: District }[] = [{ z: -200, d: 'harbour' }];
  fork: { z: number; left: District; right: District; done: boolean } | null = null;
  private nextZ = 55; private safe = 1; private uid = 100; private n = 0; private start: [number, number] | null = null; private swiped = false; private lastTap = -9; private powerIn = 5; private spotIn = 6; private slow = 0;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = o.mode === 'dare' ? 1 : [4, 3, 2][o.difficulty]; this.planFork(); this.fill(); }
  get cruise() { return Math.min(29, [12, 14, 16.5][this.opt.difficulty] + this.elapsed * 0.11); }
  get speed() { return this.cruise * (1 - this.slow * 0.45) * (this.board > 0 ? 1.08 : 1); }
  get mult() { return (1 + Math.min(4, Math.floor(this.combo / 25))) * (this.double > 0 ? 2 : 1); }
  get meter() { return this.energy; }
  districtAt(z: number): District { for (let i = this.route.length - 1; i >= 0; i--) if (this.route[i].z <= z) return this.route[i].d; return this.route[0].d; }
  get here() { return this.districtAt(this.dist); }
  /** Where an obstacle starts right now. Trains and bikes come toward the player and always meet them at z. */
  obsZ(o: Obs) { return o.z + (o.z - this.dist) * o.k; }
  /** Height of the ground, ramp or roof under a point. */
  floorAt(lane: number, z: number) { for (const o of this.obs) if (o.on && o.kind === 'roof' && o.lane === lane) { if (z >= o.z && z <= o.z + o.len) return ROOF; if (z > o.z - 5 && z < o.z) return (ROOF * (z - o.z + 5)) / 5; } return 0; }
  private planFork() { const last = this.route[this.route.length - 1], z = Math.max(0, last.z) + (this.opt.timeLimit ? 330 : 460), i = DISTRICTS.indexOf(last.d); this.fork = { z: z - AHEAD - 12, left: DISTRICTS[(i + 1) % 5], right: DISTRICTS[(i + 2) % 5], done: false }; }
  private put(kind: ObsKind, lane: number, z: number, len = LEN[kind], k = 0) { const o = this.obs.find((q) => !q.on); if (o) Object.assign(o, { on: true, kind, lane, z, len, k, id: this.uid++, hit: false }); }
  private item(kind: ItemKind, x: number, y: number, z: number) { const o = this.items.find((q) => !q.on); if (o) Object.assign(o, { on: true, kind, x, y, z }); }
  private row(lane: number, z: number, n: number, y = 0.7, arc = 0) { for (let i = 0; i < n; i++) this.item('coin', (lane - 1) * LANE, y + Math.sin((i / Math.max(1, n - 1)) * Math.PI) * arc, z + i * 1.7); }
  /** Adds stretches of course. One lane is always passable, and it never moves by more than one lane at a time. */
  private fill() {
    const r = this.env.rng;
    while (this.nextZ < this.dist + AHEAD) {
      const z = this.nextZ, i = this.n++, v = Math.min(29, [12, 14, 16.5][this.opt.difficulty] + (this.elapsed + (z - this.dist) / this.speed) * 0.11), lvl = Math.min(1, i / 45), breath = v * (1.18 - lvl * 0.4); const old = this.safe; if (r() < 0.6) this.safe = clamp(this.safe + (r() < 0.5 ? -1 : 1), 0, 2); const s = this.safe, others = [0, 1, 2].filter((l) => l !== s); let len = 4;
      if (this.fork && !this.fork.done && Math.abs(z - this.fork.z) < 24) { this.row(0, z, 6); this.row(2, z, 6); this.nextZ += 26; continue; }
      const roll = r();
      if (--this.spotIn <= 0 && i > 4) {
        this.spotIn = 6 + ((r() * 4) | 0); const p = this.spots.find((q) => !q.on), kind = (['wall', 'vault', 'leap'] as const)[(r() * 3) | 0];
        if (p) { const lane = kind === 'wall' ? (r() < 0.5 ? 0 : 2) : s; Object.assign(p, { on: true, kind, lane, z, len: 9, used: false }); const zz = z + 9;
          if (kind === 'wall') { this.put('block', lane, zz + 6); this.put('low', 1, zz + 6); for (let q = 0; q < 12; q++) this.item('coin', (lane - 1) * (LANE + 0.75), 2.3 + Math.sin((q / 11) * Math.PI) * 0.9, zz + q * 1.6); if (r() < 0.5) this.item('star', (lane - 1) * (LANE + 0.75), 4, zz + 10); this.safe = 1; }
          else if (kind === 'vault') { for (const l of [0, 1, 2]) this.put('low', l, zz + 1); for (let q = 0; q < 6; q++) this.item('coin', (lane - 1) * LANE, 3 + Math.sin((q / 5) * Math.PI) * 0.8, zz - 1 + q * 1.8); }
          else { for (let q = 0; q < 14; q++) this.item('coin', (lane - 1) * LANE, 2 + Math.sin((q / 13) * Math.PI) * 3.2, zz + q * 1.9); for (const l of [0, 1, 2]) if (l !== lane) this.put('block', l, zz + 8); this.put('low', lane, zz + 8); if (r() < 0.6) this.item('star', (lane - 1) * LANE, 6, zz + 13); }
          this.nextZ += 9 + 24 + breath * 0.6; continue; }
      }
      if (roll < 0.2 && i > 3) { const l = others[(r() * 2) | 0]; len = 34; this.put('roof', l, z + 5); this.row(l, z + 10, 12, ROOF + 0.7); if (r() < 0.3) this.item('star', (l - 1) * LANE, ROOF + 2.2, z + 36); this.put(r() < 0.5 ? 'low' : 'high', s, z + 20); if (old !== s || r() < 0.5) this.row(s, z + 2, 5); }
      else if (roll < 0.42 && i > 2) { const k = 0.55; for (const l of others) if (r() < 0.45 + lvl * 0.45) this.put('train', l, z, LEN.train, k); len = LEN.train / (1 + k); this.row(s, z, 9); }
      else if (roll < 0.62) { this.put(r() < 0.5 ? 'low' : 'high', s, z); for (const l of others) this.put(r() < 0.3 + lvl * 0.4 ? 'block' : r() < 0.5 ? 'low' : 'high', l, z); const o = this.obs.find((q) => q.on && q.z === z && q.lane === s); if (o?.kind === 'low') this.row(s, z - 4.2, 6, 0.8, 1.7); else this.row(s, z - 3, 5, 0.5); }
      else if (roll < 0.78 && i > 6) { this.put('bike', others[(r() * 2) | 0], z, LEN.bike, 0.45); if (r() < 0.5) this.put('bike', s, z + 5, LEN.bike, 0.45); this.row(s, z - 6, 5); len = 7; }
      else { for (const l of others) if (r() < 0.5 + lvl * 0.4) this.put('block', l, z); this.row(s, z - 2, 7); if (r() < 0.4) this.put(r() < 0.5 ? 'low' : 'high', s, z + v * 0.75); len = v * 0.75 + 1; }
      if (--this.powerIn <= 0) { this.powerIn = 7 + ((r() * 5) | 0); this.item((['magnet', 'shield', 'double', 'board'] as ItemKind[])[(r() * 4) | 0], (s - 1) * LANE, 1.1, z + len + breath * 0.5); }
      this.nextZ += len + breath;
    }
  }
  steer(d: number) { if (this.move) return; const n = clamp(this.lane + d, 0, 2); if (n !== this.lane) { this.lane = n; this.env.sfx('move'); } }
  jump() { if (this.move) return; if (this.near()) { if (this.parkour()) return; } if (this.y <= this.floorAt(this.lane, this.dist) + 0.08) { this.vy = JUMP; this.slideT = 0; this.env.sfx('jump'); this.count('jumps'); } }
  duck() { if (this.move) return; if (this.y > this.floorAt(this.lane, this.dist) + 0.1) this.vy = Math.min(this.vy, -20); if (this.slideT <= 0) { this.env.sfx('slide'); this.count('slides'); } this.slideT = 0.72; }
  near() { return this.spots.find((p) => p.on && !p.used && p.lane === this.lane && this.dist > p.z - 1 && this.dist < p.z + p.len) ?? null; }
  parkour() {
    const p = this.near(); if (!p || this.energy < 0.34 || this.move) { if (p) this.env.sfx('foul'); return false; } p.used = true; this.energy -= 0.34; this.move = p.kind; this.moveSide = p.lane === 0 ? -1 : 1; const end = p.z + p.len + (p.kind === 'wall' ? 21 : p.kind === 'vault' ? 9.5 : 26); this.moveLen = Math.max(8, end - this.dist); this.moveT = 0; this.vy = 0; this.slideT = 0; const pts = { wall: 60, vault: 40, leap: 80 }[p.kind] * this.mult; this.score += pts; this.count('moves'); this.bumpCombo(5); this.float(270, 300, `${{ wall: 'Wall run', vault: 'Vault', leap: 'Big leap' }[p.kind]} +${pts}`, '#ffe27a', 30); this.env.sfx('shift'); return true;
  }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'left') this.steer(-1); else if (a === 'right') this.steer(1); else if (a === 'up' || a === 'fire') this.jump(); else if (a === 'down') this.duck(); else this.parkour(); }
  /** Pointer arrives in screen pixels: a swipe steers, a double tap is the parkour move. */
  protected onPointer(k: PointerKind, x: number, y: number) {
    if (k === 'down') { this.start = [x, y]; this.swiped = false; return; } if (!this.start) return; const dx = x - this.start[0], dy = y - this.start[1];
    if (k === 'move' && Math.max(Math.abs(dx), Math.abs(dy)) > 26) { this.swiped = true; this.start = [x, y]; if (Math.abs(dx) > Math.abs(dy)) this.steer(Math.sign(dx)); else if (dy < 0) this.jump(); else this.duck(); this.start = null; }
    if (k === 'up') { if (!this.swiped) { if (this.elapsed - this.lastTap < 0.32) this.parkour(); this.lastTap = this.elapsed; } this.start = null; }
  }
  private crash(o: Obs | null) {
    if (o) o.hit = true; if (this.inv > 0 || this.move) return; if (this.board > 0) { this.board = 0; this.inv = 1.4; this.env.sfx('ice'); this.burstAt('#ffd23d'); return; } if (this.shield) { this.shield = false; this.inv = 1.4; this.env.sfx('ice'); this.burstAt('#7fe3ff'); return; }
    this.lives--; this.combo = 0; this.inv = 2; this.stumble = 0; this.slow = 1; this.shake = 18; this.env.sfx('hurt'); this.burstAt('#ffffff'); if (this.lives <= 0) this.finish(false);
  }
  burstAt(c: string) { this.parts.burst(270, 420, 24, c, 320, 0.8, 7); }
  protected update(dt: number) {
    const v = this.speed; this.dist += v * dt; this.score += v * dt * 0.5 * this.mult; this.steps += v * dt; for (const k of ['stumble', 'landT'] as const) this[k] += dt; for (const k of ['inv', 'magnet', 'double', 'board', 'slideT'] as const) this[k] = Math.max(0, this[k] - dt); this.slow = Math.max(0, this.slow - dt * 0.9); this.energy = Math.min(1, this.energy + dt * 0.03);
    const ice = this.here === 'winter', goal = (this.lane - 1) * LANE; if (ice) { this.vx += ((goal - this.x) * 95 - this.vx * 11) * dt; this.x += this.vx * dt; } else { const m = 15 * dt * Math.max(1, v / 17), d = goal - this.x; this.vx = Math.sign(d) * Math.min(Math.abs(d), m) / Math.max(dt, 1e-6); this.x += clamp(d, -m, m); }
    if (this.move) { this.moveT += (v * dt) / this.moveLen; const k = Math.min(1, this.moveT), up = Math.sin(k * Math.PI); this.y = this.move === 'wall' ? Math.min(1, up * 2.2) * 1.9 : up * (this.move === 'vault' ? 2.7 : 4.6); if (this.move === 'wall') this.x = this.moveSide * (LANE + Math.min(1, up * 2.5) * 0.75); if (k >= 1) { this.move = null; this.vy = 0; this.inv = Math.max(this.inv, 0.35); this.landT = 0; } }
    else { const f = this.floorAt(this.lane, this.dist); this.vy -= GRAV * dt; this.y += this.vy * dt; if (this.y <= f && (f - this.y < 1.1 || f < ROOF - 0.01)) { if (this.vy < -4) { this.landT = 0; } this.y = f; this.vy = 0; } }
    const roofed = this.floorAt(this.lane, this.dist) > 0.2;
    for (const o of this.obs) {
      if (!o.on) continue; const z = this.obsZ(o); if (z + o.len < this.dist - 12) { o.on = false; if (!o.hit) { this.count('dodged'); } continue; }
      if (o.hit || this.inv > 0 || this.move || z > this.dist + 0.4 || z + o.len < this.dist - 0.3 || Math.abs((o.lane - 1) * LANE - this.x) > (o.kind === 'train' || o.kind === 'roof' ? 1.35 : 1.25)) continue;
      if (o.kind === 'roof') { if (this.y < ROOF - 0.7 && !(o.lane === this.lane && roofed && this.y > ROOF - 1.6)) this.crash(o); } else if (o.kind === 'low' || o.kind === 'bike') { if (this.y < 0.85) this.crash(o); } else if (o.kind === 'high') { if (this.slideT <= 0 && this.y < 2.3) this.crash(o); } else if (this.y < 2.5) this.crash(o); if (this.over) return;
    }
    const reach = this.magnet > 0 ? 7 : 1.15;
    for (const t of this.items) {
      if (!t.on) continue; if (t.z < this.dist - 4) { t.on = false; continue; } const dz = t.z - this.dist; if (dz > reach + 1) continue; const dy = t.y - (this.y + (this.slideT > 0 ? 0.4 : 0.9)), dx = t.x - this.x;
      if (this.magnet > 0 && t.kind === 'coin') { const m = Math.min(1, dt * 14); t.x -= dx * m; t.y -= dy * m; t.z -= dz * m * 0.6; } if (Math.abs(dx) > 1.1 || Math.abs(dy) > 1.25 || Math.abs(dz) > 1.1) continue; t.on = false;
      if (t.kind === 'coin') { this.coins++; this.count('coins'); this.bumpCombo(); this.score += 5 * this.mult; this.energy = Math.min(1, this.energy + 0.012); if (this.coins % 2) this.env.sfx('pickup'); }
      else if (t.kind === 'star') { this.count('stars'); this.score += 150; this.float(270, 280, 'Secret star +150', '#ffe27a', 28); this.env.sfx('big'); } else { this.count('powers'); this.env.sfx('power'); if (t.kind === 'magnet') this.magnet = 9; if (t.kind === 'shield') this.shield = true; if (t.kind === 'double') this.double = 10; if (t.kind === 'board') this.board = 12; this.float(270, 280, { magnet: 'Magnet', shield: 'Shield', double: 'Double points', board: 'Hoverboard' }[t.kind], '#fff', 28); }
    }
    for (const p of this.spots) if (p.on && p.z + p.len < this.dist - 30) p.on = false;
    if (this.fork && !this.fork.done && this.dist > this.fork.z) { const f = this.fork; f.done = true; const d = this.lane === 0 ? f.left : this.lane === 2 ? f.right : this.env.rng() < 0.5 ? f.left : f.right; this.route.push({ z: f.z + AHEAD + 12, d }); this.say(`To the ${DISTRICT_NAME[d].toLowerCase()}`, '', 1.4); this.env.sfx('big'); }
    const top = this.route[this.route.length - 1]; if (this.fork?.done && this.dist > top.z) { this.level++; this.count('districts'); this.score += 100; this.say(DISTRICT_NAME[top.d], top.d === 'winter' ? 'Slippery' : '', 1.5); this.planFork(); }
    this.fill(); this.stats.x_distance = Math.floor(this.dist); this.stats[`x_d_${this.here}`] = 1;
    const p = this.near(), f = this.fork; this.note = p && this.energy >= 0.34 ? { wall: 'Wall run!', vault: 'Vault!', leap: 'Leap!' }[p.kind] : f && !f.done && f.z - this.dist < 90 ? `← ${DISTRICT_NAME[f.left]}  |  ${DISTRICT_NAME[f.right]} →` : `${DISTRICT_NAME[this.here]}, x${this.mult}`;
  }
  protected paint(c: CanvasRenderingContext2D) {
    const night = this.here === 'metro' || this.here === 'festival', g = c.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, night ? '#20205a' : '#7ec8f0'); g.addColorStop(0.45, night ? '#6a3a8a' : '#ffe0b0'); c.fillStyle = g; c.fillRect(-20, -20, this.w + 40, this.h + 40);
    const P = (x: number, y: number, z: number): [number, number, number] => { const k = 5.2 / Math.max(0.6, z + 5.2); return [270 + (x - this.x * 0.5) * 118 * k, 250 + (4.4 - y) * 100 * k, k]; }; const [ax, ay] = P(-LANE * 1.5, 0, 90), [bx] = P(LANE * 1.5, 0, 90), [cx, cy] = P(-LANE * 1.5, 0, -3), [dx] = P(LANE * 1.5, 0, -3); c.fillStyle = night ? '#38345a' : '#b9a894'; c.fillRect(-20, ay, this.w + 40, this.h); c.fillStyle = night ? '#4a4672' : '#d9cbb6'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, ay); c.lineTo(dx, cy); c.lineTo(cx, cy); c.fill();
    const slab = (x: number, w: number, y0: number, y1: number, z: number, f: string) => { if (z < -3.5 || z > 90) return; const [a, t] = P(x - w / 2, y1, z), [b, u] = P(x + w / 2, y0, z); c.fillStyle = f; c.fillRect(a, t, b - a, u - t); };
    const list: [number, () => void][] = []; for (const o of this.obs) if (o.on) { const z = this.obsZ(o) - this.dist, x = (o.lane - 1) * LANE; list.push([z, () => o.kind === 'low' || o.kind === 'bike' ? slab(x, 2, 0, 0.9, z, o.kind === 'bike' ? '#3aa0d0' : '#e2553f') : o.kind === 'high' ? (slab(x, 2.1, 1.3, 2.4, z, '#e8b04a'), slab(x - 1, 0.15, 0, 1.3, z, '#555')) : (slab(x, 2.1, 0, o.kind === 'roof' ? ROOF : 3.2, z + o.len, '#2a4a7a'), slab(x, 2.1, 0, o.kind === 'roof' ? ROOF : 3.2, z, { train: '#c8323c', roof: '#3a8a6a', block: '#7a5a8a' }[o.kind as 'train'] ?? '#888'))]); }
    for (const t of this.items) if (t.on) list.push([t.z - this.dist, () => slab(t.x, 0.5, t.y - 0.25, t.y + 0.25, t.z - this.dist, t.kind === 'coin' ? '#ffd23d' : t.kind === 'star' ? '#fff' : '#ff6fae')]); for (const p of this.spots) if (p.on) list.push([p.z + 2 - this.dist, () => slab((p.lane - 1) * LANE, 2, 0, 0.06, p.z + 2 - this.dist, '#3df0ff')]);
    list.push([0, () => { if (this.inv > 0 && ((this.inv * 12) | 0) % 2) return; slab(this.x, 0.9, this.y, this.y + (this.slideT > 0 ? 0.8 : 1.8), 0, this.shield ? '#7fe3ff' : '#2f6fe0'); }]); for (const [, f] of list.sort((a, b) => b[0] - a[0])) f();
  }
}
