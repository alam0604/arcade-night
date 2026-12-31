import { BaseGame, heat, mulberry, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';

export type Form = 'crane' | 'dart' | 'butterfly';
export type GateKind = 'bamboo' | 'mountain' | 'tree' | 'torii' | 'lantern' | 'temple' | 'float' | 'fan' | 'bridge';
/** Two paper columns with a gap. Some also have a slot: a second, very narrow way through that only the dart fits. */
export interface Gate { on: boolean; x: number; w: number; gap: number; size: number; kind: GateKind; amp: number; ph: number; slotY: number; slotH: number; land: number; passed: boolean; id: number }
export interface Pick { on: boolean; x: number; y: number; kind: 'frag' | 'star'; c: number }
export interface Wind { on: boolean; x: number; w: number; f: number }
export const BIRD_X = 230, GROUND = 508;
/** r is the size that counts for collisions, hold is how long the form keeps its line before it falls. */
export const FORMS: Record<Form, { r: number; grav: number; flap: number; max: number; cost: number }> = {
  crane: { r: 14, grav: 1250, flap: -395, max: 520, cost: 0 },
  dart: { r: 7, grav: 1900, flap: -210, max: 700, cost: 0.3 },
  butterfly: { r: 15, grav: 430, flap: -215, max: 105, cost: 0.12 },
};
export const SLOT = 36, DART_TIME = 1.35, DART_LINE = 0.6, REGEN = 0.1, DRAIN = 0.2;
export const LANDS = ['Sakura Valley', 'Paper Village', 'Floating Kingdom', 'Moonlit Garden'];
/** Obstacle number at which each land begins. After the last one the journey starts over, faster. */
export const LAND_GATE = [0, 14, 34, 60];
export const landOf = (i: number) => (i >= 60 ? 3 + Math.floor((i - 60) / 26) : i >= 34 ? 2 : i >= 14 ? 1 : 0);
const KINDS: GateKind[][] = [['bamboo', 'mountain', 'tree', 'bamboo'], ['torii', 'lantern', 'temple', 'bamboo'], ['float', 'temple', 'bridge', 'fan'], ['lantern', 'tree', 'fan', 'mountain', 'torii']];
const SLOTTED: GateKind[] = ['bamboo', 'lantern', 'bridge', 'lantern'];
/** Outline of a column in pixels: [depth behind the edge of the gap, half width there]. The models are built to the same numbers. */
export const PROFILE: Record<GateKind, [number, number][]> = {
  bamboo: [[0, 30]], mountain: [[0, 5], [70, 45]], tree: [[0, 5], [36, 38]], torii: [[0, 46]], lantern: [[0, 27]], temple: [[0, 20], [18, 28], [32, 46]], float: [[0, 4], [36, 32]], fan: [[0, 8], [6, 20], [18, 33], [40, 40], [43, 14]], bridge: [[0, 48]],
};
export const WIDTH = Object.fromEntries(Object.entries(PROFILE).map(([k, p]) => [k, 2 * Math.max(...p.map((q) => q[1]))])) as Record<GateKind, number>;

const seg2 = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0, x = px - ax - dx * t, y = py - ay - dy * t; return x * x + y * y; };
/** Does a circle touch a column? d is how far its centre is behind the edge of the gap. */
export function touches(kind: GateKind, dx: number, d: number, r: number): boolean {
  const P = PROFILE[kind], x = Math.abs(dx); if (d < -r) return false; let half = P[P.length - 1][1]; for (let i = 1; i < P.length; i++) if (d < P[i][0]) { const a = P[i - 1], b = P[i]; half = a[1] + ((b[1] - a[1]) * Math.max(0, d - a[0])) / (b[0] - a[0]); break; }
  if (d >= 0 && x <= half) return true; const q = r * r; if (seg2(x, d, 0, 0, P[0][1], 0) < q) return true;
  for (let i = 1; i < P.length; i++) if (seg2(x, d, P[i - 1][1], P[i - 1][0], P[i][1], P[i][0]) < q) return true; const l = P[P.length - 1]; return seg2(x, d, l[1], l[0], l[1], 2000) < q;
}
/** The one collision test. The game, the renderer and the course checker all use it. */
export function solidAt(g: Gate, gy: number, x: number, y: number, r: number): boolean {
  const dx = x - g.x; if (Math.abs(dx) > g.w / 2 + r) return false; const top = gy - g.size / 2, bot = gy + g.size / 2; if (!g.slotH) return touches(g.kind, dx, y - bot, r) || touches(g.kind, dx, top - y, r);
  const a = g.slotY - g.slotH / 2, b = g.slotY + g.slotH / 2, low = g.slotY > gy, cx = Math.max(0, Math.abs(dx) - g.w / 2), mid = low ? [bot, a] : [b, top], cy = y < mid[0] ? mid[0] - y : y > mid[1] ? y - mid[1] : 0;
  return cx * cx + cy * cy < r * r || (low ? touches(g.kind, dx, top - y, r) || touches(g.kind, dx, y - b, r) : touches(g.kind, dx, y - bot, r) || touches(g.kind, dx, a - y, r));
}

export default class PaperWings extends BaseGame {
  w = 960; h = 540; override soft = true;
  y = 250; vy = 0; dist = 0; energy = 1; inv = 0; tilt = 0; started = false;
  form: Form = 'crane'; from: Form = 'crane'; formT = 9; flapT = 9; hurtT = 9; joyT = 9; nearT = 9;
  gates: Gate[] = Array.from({ length: 14 }, (_, i) => ({ on: false, x: 0, w: 60, gap: 250, size: 170, kind: 'bamboo' as GateKind, amp: 0, ph: 0, slotY: 0, slotH: 0, land: 0, passed: false, id: i }));
  picks: Pick[] = Array.from({ length: 60 }, () => ({ on: false, x: 0, y: 0, kind: 'frag' as Pick['kind'], c: 0 }));
  winds: Wind[] = Array.from({ length: 4 }, () => ({ on: false, x: 0, w: 0, f: 0 }));
  /** Where each land begins, in course pixels. */
  marks: { x: number; land: number }[] = [{ x: -1e9, land: 0 }];
  frags = 0; stars = 0; private pure = 0; private used = 0; private lost = false;
  private nextX = 780; private made = 0; private lastGap = 250; private r: () => number;
  /** The course depends only on the seed and the difficulty, never on how it is flown. */
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.r = o.seed === undefined ? e.rng : mulberry(o.seed); this.lives = [4, 3, 1][o.difficulty]; this.fill(); }
  static pace(difficulty: number, dist: number) { return [168, 196, 230][difficulty] + Math.min(110, dist / 95); }
  get speed() { return this.opt.mode === 'endless' ? Math.min(340, 158 + heat(this.elapsed) * 76) : PaperWings.pace(this.opt.difficulty, this.dist); }
  landAt(x: number) { for (let i = this.marks.length - 1; i >= 0; i--) if (this.marks[i].x <= x) return this.marks[i].land; return 0; }
  get land() { return this.landAt(this.dist + BIRD_X) % 4; }
  get radius() { return FORMS[this.form].r; }
  get meter() { return this.energy; }
  /** A short prompt, shown only while it is still needed. */
  get hint() {
    if (!this.started) return 'fly'; if (this.over || this.form !== 'crane') return ''; const b = this.dist + BIRD_X;
    if (!this.stats.darts) for (const g of this.gates) if (g.on && g.slotH && g.x > b && g.x - b < 420) return 'dart'; if (!this.stats.glides) for (const w of this.trails) if (b > w - 330 && b < w + 60) return 'glide'; return '';
  }
  /** Start of each gliding trail still ahead. */
  private trails: number[] = [];
  gateY(g: Gate) { return g.gap + (g.amp ? Math.sin(this.elapsed * 1.25 + g.ph) * g.amp : 0); }
  private pick(x: number, y: number, kind: Pick['kind'] = 'frag') { for (const p of this.picks) if (!p.on) { p.on = true; p.x = x; p.y = clamp(y, 34, GROUND - 34); p.kind = kind; p.c = Math.floor(Math.abs(x) / 34) % 4; return; } }
  /**
   * Lays the course well ahead of the bird. The next gap is never further than a crane can climb or
   * fall in the time between two obstacles, so the plain crane can always finish. Slots and trails are extras.
   */
  private fill() {
    const r = this.r, hard = this.opt.difficulty;
    while (this.nextX < this.dist + 1700) {
      const x = this.nextX, i = this.made++, lvl = Math.min(1, i / 60), L = landOf(i), K = KINDS[L % 4]; if (L > this.marks[this.marks.length - 1].land) this.marks.push({ x: x - 190, land: L });
      const slot = i % 9 === 5, glide = i % 11 === 8, kind = slot ? SLOTTED[L % 4] : K[(r() * K.length) | 0], endless = this.opt.mode === 'endless', size = endless ? Math.max(134, 214 - i * 0.62) : [212, 188, 168][hard] - lvl * 34; let spacing = 320 + r() * 50 - lvl * 16;
      const amp = slot ? 0 : kind === 'fan' ? 26 : kind === 'float' ? 16 : i > 24 && r() < (endless ? Math.min(0.6, 0.1 + i / 300) : 0.2) ? 18 : 0, reach = Math.min(150, ((spacing - 95) / 345) * 225), lo = 58 + size / 2 + amp, hi = GROUND - 44 - size / 2 - amp, roll = r(); let gap = clamp(this.lastGap + (roll - 0.5) * 2 * reach, lo, hi), slotY = 0;
      if (slot) { const up = gap > 262; gap = clamp(gap, up ? 262 : lo, up ? hi : 262); slotY = up ? gap - size / 2 - 62 : gap + size / 2 + 62; }
      for (const g of this.gates) if (!g.on) { g.on = true; g.x = x; g.w = WIDTH[kind]; g.gap = gap; g.size = size; g.kind = kind; g.amp = amp; g.ph = r() * 6; g.slotY = slotY; g.slotH = slot ? SLOT : 0; g.land = L % 4; g.passed = false; g.id = i + 1; break; }
      if (slot) this.pick(x, slotY, 'star'); this.lastGap = gap; const m = x + spacing / 2 + 10, a = r(), b = r(), c = r();
      if (glide) { spacing += 330; const y0 = clamp(gap - 30, 90, 200); this.trails.push(x + 120); if (this.trails.length > 3) this.trails.shift(); for (let k = 0; k < 10; k++) this.pick(x + 120 + k * 40, y0 + k * 17); this.pick(x + 120 + 410, y0 + 174, 'star'); this.lastGap = clamp(y0 + 150, 170, 340); }
      else if (a < 0.62) for (let k = -1; k < 2; k++) this.pick(m + k * 38, gap + (b - 0.5) * 60 - (k ? 0 : 16)); else if (a < 0.72) this.pick(m, gap + (b < 0.5 ? -105 : 105), 'star');
      if (!glide && i > 9 && c < 0.24) for (const w of this.winds) if (!w.on) { w.on = true; w.x = x + 85; w.w = spacing - 150; w.f = c < 0.12 ? -330 : 260; break; }
      this.nextX += spacing;
    }
  }
  flap() { this.started = true; this.vy = FORMS[this.form].flap; this.flapT = 0; this.env.sfx('rustle'); }
  /** Folds into another form, or back into the crane when that form is already worn. */
  fold(to: Form): boolean {
    if (!this.started || this.over) return false; if (to === this.form) to = 'crane'; const cost = FORMS[to].cost; if (this.energy < cost) { this.env.sfx('foul'); return false; }
    if (to === 'crane' && this.tight()) return false; this.energy -= cost; this.wear(to); this.env.sfx(to === 'butterfly' ? 'unfold' : 'fold'); if (to === 'crane') return true;
    this.pure = 0; this.count('folds'); this.count(to === 'dart' ? 'darts' : 'glides'); this.vy *= to === 'dart' ? 0.12 : 0.4; this.parts.burst(BIRD_X, this.y, 9, '#fff6e6', 230, 0.6, 5); return true;
  }
  private wear(f: Form) { this.from = this.form; this.form = f; this.formT = 0; this.lost = false; }
  /** True while there is no room here to be a crane again, so a fold never ends inside a wall. */
  private tight() { const b = this.dist + BIRD_X; for (const g of this.gates) if (g.on && Math.abs(g.x - b) < g.w / 2 + 40 && solidAt(g, this.gateY(g), clamp(b, g.x - g.w / 2, g.x + g.w / 2), this.y, FORMS.crane.r + 6)) return true; return false; }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'fire' || a === 'up') this.flap(); else if (a === 'special' || a === 'down') this.fold('dart'); else if (a === 'alt' || a === 'right') this.fold('butterfly'); }
  protected onPointer(k: PointerKind) { if (k === 'down') this.flap(); }
  private hit() {
    if (this.inv > 0) return; this.lives--; this.inv = 1.8; this.hurtT = 0; this.combo = 0; this.pure = 0; this.shake = 11; this.vy = -330; this.env.sfx('tear'); this.parts.burst(BIRD_X, this.y, 16, '#fff6e6', 260, 0.9, 7); if (this.form !== 'crane') this.wear('crane'); if (this.lives <= 0) this.finish(false);
  }
  protected update(dt: number) {
    if (!this.started) { this.y = 250 + Math.sin(this.elapsed * 3) * 8; this.flapT += dt; if (this.elapsed > 2.4) this.flap(); return; }
    this.flapT += dt; this.formT += dt; this.hurtT += dt; this.joyT += dt; this.nearT += dt; this.inv = Math.max(0, this.inv - dt); const F = FORMS[this.form];
    if (this.form === 'butterfly') { this.energy = Math.max(0, this.energy - DRAIN * dt); if (this.energy <= 0) this.lost = true; } else if (this.form === 'dart') { if (this.formT > DART_TIME) this.lost = true; } else this.energy = Math.min(1, this.energy + REGEN * dt);
    if (this.lost && !this.tight()) { this.wear('crane'); this.env.sfx('fold'); }
    const v = this.speed, bx0 = this.dist + BIRD_X; this.dist += v * dt; let grav = F.grav; if (this.form === 'dart' && this.formT < DART_LINE) grav = 60;
    this.vy += grav * dt; for (const w of this.winds) if (w.on) { if (bx0 > w.x && bx0 < w.x + w.w) this.vy += w.f * dt * (this.form === 'butterfly' ? 0.7 : this.form === 'dart' ? 0.4 : 1); if (w.x + w.w < this.dist - 120) w.on = false; }
    if (this.vy > F.max) this.vy += (F.max - this.vy) * Math.min(1, dt * 14); this.y += this.vy * dt; if (this.y < 20) { this.y = 20; this.vy = Math.max(0, this.vy); } if (this.y > GROUND - F.r) { this.y = GROUND - F.r; this.hit(); this.vy = -420; if (this.over) return; }
    this.tilt += (clamp(this.vy / (this.form === 'butterfly' ? 420 : 620), -0.6, 0.95) - this.tilt) * Math.min(1, dt * 9); const bx = this.dist + BIRD_X;
    for (const g of this.gates) {
      if (!g.on) continue; if (g.x + g.w < this.dist - 200) { g.on = false; continue; }
      if (!g.passed && g.x + g.w / 2 < bx - F.r) this.pass(g);
      if (this.inv <= 0 && Math.abs(g.x - bx) < 90 && solidAt(g, this.gateY(g), bx, this.y, F.r)) { this.hit(); if (this.over) return; }
    }
    for (const p of this.picks) {
      if (!p.on) continue; if (p.x < this.dist - 80) { p.on = false; continue; } const dx = p.x - bx, dy = p.y - this.y; if (dx * dx + dy * dy > (p.kind === 'star' ? 1500 : 1250)) continue; p.on = false; this.joyT = 0;
      if (p.kind === 'frag') { this.score += 2; this.frags++; this.count('frags'); this.energy = Math.min(1, this.energy + 0.012); this.env.sfx('pickup'); } else { this.score += 25; this.stars++; this.count('stars'); this.energy = Math.min(1, this.energy + 0.35); this.env.sfx('chime'); this.float(BIRD_X + 30, this.y - 34, '+25', '#ffe9a8', 24); this.parts.burst(BIRD_X, this.y, 12, '#f2c65a', 240, 0.8, 5); }
    }
    this.fill(); const n = this.landAt(bx); if (n + 1 > this.level) { this.level = n + 1; if (this.opt.mode !== 'endless') { this.say(LANDS[n % 4], '', 2.4); this.env.sfx('unfold'); this.score += 50; } }
    this.stats.x_distance = Math.floor(this.dist / 30); this.stats.x_land = this.stats.x_paper = this.level; this.note = `${this.form}, ${LANDS[this.land]}`;
  }
  private pass(g: Gate) {
    g.passed = true; if (this.inv > 1.2) return; const gy = this.gateY(g), slot = !!g.slotH && Math.abs(this.y - g.slotY) < g.slotH / 2; this.bumpCombo(); this.count('gates'); this.pure++; this.stats.x_pure = Math.max(this.stats.x_pure ?? 0, this.pure); this.used |= this.form === 'crane' ? 1 : this.form === 'dart' ? 2 : 4; this.stats.x_forms = (this.used & 1) + ((this.used >> 1) & 1) + (this.used >> 2);
    this.score += 10 * (1 + Math.min(3, Math.floor(this.combo / 10))); this.env.sfx('pass');
    if (slot) { this.score += 30; this.count('slots'); this.float(BIRD_X + 40, this.y - 34, 'Threaded +30', '#fff', 24); } else if (g.size / 2 - Math.abs(this.y - gy) - this.radius < 11) { this.nearT = 0; this.score += 5; this.count('closes'); this.float(BIRD_X + 30, this.y - 34, 'Close +5', '#fff', 20); }
  }
  /** Flat version, for browsers without 3D. */
  protected paint(c: CanvasRenderingContext2D) {
    const n = this.land, bg = ['#f5e6d3', '#f3c3a4', '#cfc3ea', '#3a4470'][n], hill = ['#a6c8b5', '#c98a7a', '#e9dff5', '#56639a'][n], col = ['#7fae8c', '#c8614f', '#8f7fc4', '#b9a5df'][n]; c.fillStyle = bg; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = hill; for (let i = 0; i < 9; i++) { const x = ((i * 190 - this.dist * 0.2) % 1700 + 1700) % 1700 - 300; c.beginPath(); c.moveTo(x, GROUND); c.lineTo(x + 170, 210 + ((i * 53) % 90)); c.lineTo(x + 340, GROUND); c.fill(); } c.fillStyle = col; c.fillRect(-20, GROUND, this.w + 40, 60);
    const column = (g: Gate, edge: number, s: number) => { const x = g.x - this.dist, P = PROFILE[g.kind]; c.beginPath(); c.moveTo(x - P[0][1], edge); for (const [d, w] of P) c.lineTo(x + w, edge + d * s); const l = P[P.length - 1][1]; c.lineTo(x + l, edge + 700 * s); c.lineTo(x - l, edge + 700 * s); for (const [d, w] of [...P].reverse()) c.lineTo(x - w, edge + d * s); c.fill(); };
    for (const g of this.gates) { if (!g.on) continue; const y = this.gateY(g), t = y - g.size / 2, b = y + g.size / 2; c.fillStyle = col; if (!g.slotH) { column(g, b, 1); column(g, t, -1); } else { const a = g.slotY - g.slotH / 2, e = g.slotY + g.slotH / 2, low = g.slotY > y; column(g, low ? e : b, 1); column(g, low ? t : a, -1); c.fillRect(g.x - this.dist - g.w / 2, low ? b : e, g.w, low ? a - b : t - e); } }
    for (const p of this.picks) if (p.on) { c.fillStyle = p.kind === 'star' ? '#e2ac3a' : '#e9a9bc'; c.save(); c.translate(p.x - this.dist, p.y); c.rotate(0.78); const s = p.kind === 'star' ? 12 : 7; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); }
    if (this.inv <= 0 || ((this.inv * 12) | 0) % 2) { c.save(); c.translate(BIRD_X, this.y); c.rotate(this.tilt); c.fillStyle = '#fffaf0'; const up = Math.max(-14, 22 - this.flapT * 130), k = this.form; c.beginPath(); if (k === 'dart') { c.moveTo(30, 0); c.lineTo(-24, -9); c.lineTo(-16, 0); c.lineTo(-24, 7); } else { c.moveTo(34, -14); c.lineTo(22, -20); c.lineTo(8, 4); c.lineTo(-30, -18); c.lineTo(-6, 10); } c.fill(); if (k !== 'dart') { c.fillStyle = '#e4d6c4'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-4, -up * (k === 'butterfly' ? 1.5 : 1) - 8); c.lineTo(-10, 2); c.fill(); } c.restore(); }
  }
}
