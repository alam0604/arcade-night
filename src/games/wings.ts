import { BaseGame, heat, mulberry, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';
import { Powers, drawPower, weigh, type Took } from './flight/powers';
import { AWAKE, AWAKE_X, BOX, BOX_PAPERS, CHARGE, CHARM_TIME, DIMS, DIM_TIME, EVENTS, MIRROR, MODES, POWERS, SCORE, type CharmId, type DimId, type EventId, type Mode, type PowerId, type Reward } from './flight/rules';

export type Form = 'crane' | 'dart' | 'butterfly' | 'phoenix' | 'dragon' | 'owl' | 'hummingbird';
export type GateKind = 'bamboo' | 'mountain' | 'tree' | 'torii' | 'lantern' | 'temple' | 'float' | 'fan' | 'bridge' | 'windmill' | 'platform' | 'fall' | 'arch';
/** still, sliding up and down, opening and closing, swinging sideways, turning. */
export type Motion = 'still' | 'slide' | 'breathe' | 'swing' | 'spin';
/** Two paper columns with a gap. Some also have a slot: a second, very narrow way through that only the dart fits. zone tells the journey from the bonus worlds. */
export interface Gate { on: boolean; x: number; w: number; gap: number; size: number; kind: GateKind; mo: Motion; amp: number; ph: number; slotY: number; slotH: number; land: number; passed: boolean; id: number; zone: number; /** How far the bird was from the middle when it crossed, or -1. */ mid: number; near: boolean; /** 0 is whole, above 0 it is falling apart. */ gone: number }
export interface Pose { x: number; y: number; size: number }
export interface Pick { on: boolean; x: number; y: number; kind: 'frag' | 'star' | 'feather' | 'petal'; c: number; zone: number; /** 1: only the owl sees it. 2: seen from close by. */ hid: number; /** Comes down from the sky. */ fall: number; /** Caught by the magnet. */ pull: number }
export type ItemKind = 'power' | 'box' | 'charm' | 'portal' | 'chest' | 'rider';
export interface Item { on: boolean; x: number; y: number; kind: ItemKind; id: string; roll: number; roll2: number; zone: number; rare: boolean; t: number; /** Seconds since it was taken, or -1. */ got: number; what: string }
export interface Wind { on: boolean; x: number; w: number; f: number; zone: number; soft: boolean }
export interface Cue { on: boolean; id: EventId; x0: number; x1: number; told: boolean }
export const BIRD_X = 230, GROUND = 508;
/** r is the size that counts for collisions. Every form flies by these numbers and nothing else. */
export const FORMS: Record<Form, { r: number; grav: number; flap: number; max: number; cost: number; name: string }> = {
  crane: { r: 14, grav: 1250, flap: -395, max: 520, cost: 0, name: 'Crane' },
  dart: { r: 7, grav: 1900, flap: -210, max: 700, cost: 0.3, name: 'Paper Dart' },
  butterfly: { r: 15, grav: 430, flap: -215, max: 105, cost: 0.12, name: 'Butterfly' },
  phoenix: { r: 16, grav: 1050, flap: -370, max: 440, cost: 0, name: 'Phoenix' },
  dragon: { r: 13, grav: 1100, flap: -380, max: 460, cost: 0, name: 'Paper Dragon' },
  owl: { r: 14, grav: 900, flap: -335, max: 360, cost: 0, name: 'Moon Owl' },
  hummingbird: { r: 9, grav: 1500, flap: -300, max: 480, cost: 0, name: 'Hummingbird' },
};
export const SLOT = 36, DART_TIME = 1.35, DART_LINE = 0.6, REGEN = 0.1, DRAIN = 0.2, WHEEL = 56;
export const LANDS = ['Sakura Valley', 'Paper Village', 'Floating Kingdom', 'Moonlit Garden'];
/** Obstacle number at which each land begins. After the last one the journey starts over, faster. */
export const LAND_GATE = [0, 14, 34, 60];
export const landOf = (i: number) => (i >= 60 ? 3 + Math.floor((i - 60) / 26) : i >= 34 ? 2 : i >= 14 ? 1 : 0);
const KINDS: GateKind[][] = [['bamboo', 'mountain', 'tree', 'windmill', 'bamboo'], ['torii', 'lantern', 'temple', 'arch', 'bamboo'], ['float', 'fall', 'platform', 'fan', 'bridge', 'temple'], ['lantern', 'tree', 'fan', 'arch', 'windmill', 'torii']];
const SLOTTED: GateKind[] = ['bamboo', 'lantern', 'bridge', 'lantern'];
/** How each kind moves when it moves, and how far in pixels. */
export const MOVES: Partial<Record<GateKind, [Motion, number]>> = { bamboo: ['slide', 24], temple: ['slide', 22], float: ['slide', 18], platform: ['slide', 30], lantern: ['swing', 26], torii: ['slide', 18], fan: ['breathe', 24], arch: ['breathe', 26], fall: ['breathe', 24], bridge: ['slide', 16], windmill: ['spin', 0] };
/** Outline of a column in pixels: [depth behind the edge of the gap, half width there]. The models are built to the same numbers. */
export const PROFILE: Record<GateKind, [number, number][]> = {
  bamboo: [[0, 30]], mountain: [[0, 5], [70, 45]], tree: [[0, 5], [36, 38]], torii: [[0, 46]], lantern: [[0, 27]], temple: [[0, 20], [18, 28], [32, 46]], float: [[0, 4], [36, 32]], fan: [[0, 8], [6, 20], [18, 33], [40, 40], [43, 14]], bridge: [[0, 48]],
  windmill: [[0, 12], [50, 24]], platform: [[0, 42], [26, 42], [27, 26]], fall: [[0, 27]], arch: [[0, 10], [12, 32], [32, 44]],
};
export const WIDTH = { ...(Object.fromEntries(Object.entries(PROFILE).map(([k, p]) => [k, 2 * Math.max(...p.map((q) => q[1]))])) as Record<GateKind, number>), windmill: WHEEL * 2 + 8 };

const seg2 = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0, x = px - ax - dx * t, y = py - ay - dy * t; return x * x + y * y; };
/** Does a circle touch a column? d is how far its centre is behind the edge of the gap. */
export function touches(kind: GateKind, dx: number, d: number, r: number): boolean {
  const P = PROFILE[kind], x = Math.abs(dx); if (d < -r) return false; let half = P[P.length - 1][1]; for (let i = 1; i < P.length; i++) if (d < P[i][0]) { const a = P[i - 1], b = P[i]; half = a[1] + ((b[1] - a[1]) * Math.max(0, d - a[0])) / (b[0] - a[0]); break; }
  if (d >= 0 && x <= half) return true; const q = r * r; if (seg2(x, d, 0, 0, P[0][1], 0) < q) return true;
  for (let i = 1; i < P.length; i++) if (seg2(x, d, P[i - 1][1], P[i - 1][0], P[i][1], P[i][0]) < q) return true; const l = P[P.length - 1]; return seg2(x, d, l[1], l[0], l[1], 2000) < q;
}
/** Where a gate is at a given moment of the course clock. A moving gap is never smaller than its written size. */
export function poseOf(g: Gate, t: number, out: Pose): Pose { const s = g.amp ? Math.sin(t * (g.mo === 'swing' ? 1.5 : 1.25) + g.ph) : 0; out.x = g.x + (g.mo === 'swing' ? s * g.amp : 0); out.y = g.gap + (g.mo === 'slide' ? s * g.amp : 0); out.size = g.size + (g.mo === 'breathe' ? (1 - s) * g.amp : 0); return out; }
export const bladeAngle = (g: Gate, t: number) => t * 1.5 + g.ph;
/** The one collision test. The game, the renderer and the course checker all use it. */
export function solidAt(g: Gate, p: Pose, t: number, x: number, y: number, r: number): boolean {
  const dx = x - p.x; if (Math.abs(dx) > g.w / 2 + r) return false; const top = p.y - p.size / 2, bot = p.y + p.size / 2;
  if (g.kind === 'windmill') { const hub = bot + WHEEL + 4; if (touches(g.kind, dx, top - y, r) || touches(g.kind, dx, y - hub, r)) return true; const a = bladeAngle(g, t), q = (r + 5) * (r + 5); for (let i = 0; i < 4; i++) { const b = a + (i * Math.PI) / 2; if (seg2(dx, y, 0, hub, Math.cos(b) * WHEEL, hub + Math.sin(b) * WHEEL) < q) return true; } return false; }
  if (!g.slotH) return touches(g.kind, dx, y - bot, r) || touches(g.kind, dx, top - y, r);
  const a = g.slotY - g.slotH / 2, b = g.slotY + g.slotH / 2, low = g.slotY > p.y, cx = Math.max(0, Math.abs(dx) - g.w / 2), mid = low ? [bot, a] : [b, top], cy = y < mid[0] ? mid[0] - y : y > mid[1] ? y - mid[1] : 0;
  return cx * cx + cy * cy < r * r || (low ? touches(g.kind, dx, top - y, r) || touches(g.kind, dx, y - b, r) : touches(g.kind, dx, y - bot, r) || touches(g.kind, dx, a - y, r));
}

const ZONE = 1e6, SHOUTS: Record<number, string> = { 5: 'PERFECT FLIGHT', 10: 'SKY DANCER', 20: 'WING MASTER', 30: 'LEGENDARY FLIGHT' };
export default class PaperWings extends BaseGame {
  w = 960; h = 540; override soft = true; readonly rule: Mode = MODES[this.opt.mode] ?? MODES.adventure;
  y = 250; vy = 0; dist = 0; inv = 0; tilt = 0; started = false; /** Runs slower while time is folded. Everything that moves in the world uses it. */ clock = 0;
  form: Form = 'crane'; from: Form = 'crane'; formT = 9; flapT = 9; hurtT = 9; joyT = 9; nearT = 9; /** Time left in a borrowed form. */ guest = 0;
  /** Folding energy for the dart and the butterfly. */ energy = 1; /** Origami Energy, 0 to 1. At 1 the phoenix can wake. */ charge = 0; awake = 0;
  gates: Gate[] = Array.from({ length: 22 }, (_, i) => ({ on: false, x: 0, w: 60, gap: 250, size: 170, kind: 'bamboo' as GateKind, mo: 'still' as Motion, amp: 0, ph: 0, slotY: 0, slotH: 0, land: 0, passed: false, id: i, zone: 0, mid: -1, near: false, gone: 0 }));
  picks: Pick[] = Array.from({ length: 150 }, () => ({ on: false, x: 0, y: 0, kind: 'frag' as Pick['kind'], c: 0, zone: 0, hid: 0, fall: 0, pull: 0 }));
  items: Item[] = Array.from({ length: 14 }, () => ({ on: false, x: 0, y: 0, kind: 'power' as ItemKind, id: '', roll: 0, roll2: 0, zone: 0, rare: false, t: 0, got: -1, what: '' }));
  winds: Wind[] = Array.from({ length: 9 }, () => ({ on: false, x: 0, w: 0, f: 0, zone: 0, soft: false }));
  cues: Cue[] = Array.from({ length: 4 }, () => ({ on: false, id: 'sakura' as EventId, x0: 0, x1: 0, told: false }));
  /** Where each land begins, in course pixels. */
  marks: { x: number; land: number }[] = [{ x: -1e9, land: 0 }];
  readonly powers: Powers = new Powers({ fused: (f) => this.fused(f.name, f.hint, f.id), ended: (id) => { if (id !== 'shield' && !this.over) this.env.sfx('pw-end'); }, stuck: () => this.tight() });
  frags = 0; stars = 0; streak = 0; private pure = 0; private used = 0; private lost = false;
  /** Bonus world: which one, time left, and how much of its task is done. */
  dim: DimId | null = null; dimT = 0; dimN = 0; zone = 0; private zones = 0; private home = { dist: 0 };
  /** Folding through a portal: 0 to 1, or -1. The place changes at 0.5. */
  warp = -1; private warpTo: DimId | 'home' = 'home';
  /** Gravity: 1 is normal, -1 is upside down. mirT counts the whole Mirror World. */
  grav = 1; mirT = -1; private mirTold = 0;
  /** The dragon's wave: where it is on the course and how many obstacles it can still clear. */
  waveX = 0; waveN = 0; reviveT = 9; breakT = 9; fuseT = 9; private boost = 1; private flow = 1; private shrink = 1;
  private nextX = 780; private made = 0; private lastGap = 250; private r: () => number; private ri: () => number; private toPower = 3; private toBox = 9; private toCharm = 16; private toEvent = 0; private ev: Cue | null = null; private evLeft = 0; private lastEv = -1; private p: Pose = { x: 0, y: 0, size: 0 };
  /** The course depends only on the seed and the mode, never on how it is flown. */
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.r = o.seed === undefined ? e.rng : mulberry(o.seed); this.ri = o.seed === undefined ? e.rng : mulberry(o.seed ^ 0x5bd1e995); const M = this.rule; this.lives = M.lives; this.showLives = !M.zen; this.toPower = Math.min(3, M.powers); this.toBox = Math.ceil(M.boxes * 0.6); this.toCharm = Math.ceil(M.charms * 0.7); this.toEvent = M.first; this.fill(); }
  static pace(mode: string, dist: number) { const M = MODES[mode] ?? MODES.adventure; return Math.min(M.top, M.base + Math.min(M.gain, dist / 95)); }
  get pace() { return this.zone ? 235 : this.opt.mode === 'endless' ? Math.min(340, 158 + heat(this.elapsed) * 76) : PaperWings.pace(this.opt.mode, this.dist); }
  get speed() { return this.pace * this.boost * this.flow; }
  landAt(x: number) { for (let i = this.marks.length - 1; i >= 0; i--) if (this.marks[i].x <= x) return this.marks[i].land; return 0; }
  get land() { return this.landAt((this.zone ? this.home.dist : this.dist) + BIRD_X) % 4; }
  get radius() { return FORMS[this.form].r * this.powers.mods.size; }
  get meter() { return this.charge; }
  /** Untouchable for any reason, strongest first: phoenix, portal, power-up. The short blink after a hit is separate. */
  get ghost() { return this.awake > 0 || this.warp >= 0 || this.powers.mods.ghost > 0; }
  get auto() { return this.powers.mods.auto > 0 && this.awake <= 0; }
  get combo3() { for (const [n, x] of SCORE.combo) if (this.streak >= n) return x; return 1; }
  /** Every multiplier together, with one ceiling. */
  get times() { return Math.min(SCORE.cap, this.combo3 * Math.max(this.powers.mods.gain, this.awake > 0 ? AWAKE_X : 1, this.dim === 'kingdom' ? 2 : 1)); }
  get event(): EventId | null { if (this.zone) return null; const b = this.dist + BIRD_X; for (const c of this.cues) if (c.on && b >= c.x0 && b < c.x1) return c.id; return null; }
  protected override bannerAt = 0.27; protected override bannerSize = 46;
  get goal() { return this.dim ? DIMS[this.dim].goal : 0; }
  /** Which place the scene should show: a land, a bonus world, or one of two kinds of golden light. */
  get scene(): string { return this.awake > 0 ? 'phoenix' : this.dim ?? (this.event === 'golden' ? 'golden' : `${this.land}`); }
  /** A short prompt, shown only while it is still needed. */
  get hint() {
    if (!this.started) return 'fly'; if (this.over || this.zone) return ''; if (this.charge >= 1 && !this.stats.awakenings && this.awake <= 0) return 'ult'; if (this.powers.ready && !this.stats.spent && this.awake <= 0) return 'boost'; if (this.form !== 'crane' || !this.rule.forms) return ''; const b = this.dist + BIRD_X;
    if (!this.stats.darts) for (const g of this.gates) if (g.on && g.slotH && g.x > b && g.x - b < 420) return 'dart'; if (!this.stats.glides) for (const w of this.trails) if (b > w - 330 && b < w + 60) return 'glide'; return '';
  }
  /** Start of each gliding trail still ahead. */
  private trails: number[] = [];
  poseOf(g: Gate) { return poseOf(g, this.clock, this.p); }
  pickY(p: Pick) { return p.fall ? p.y - Math.max(0, p.x - this.dist - BIRD_X - 250) * 0.75 : p.y; }
  /** Can this be seen and collected now? */
  shown(p: Pick) { return !p.hid || (p.hid === 1 ? this.form === 'owl' : Math.abs(p.x - this.dist - BIRD_X) < 250); }

  // ---- the course ------------------------------------------------------------------------------
  private pick(x: number, y: number, kind: Pick['kind'] = 'frag', hid = 0, fall = 0) { for (const p of this.picks) if (!p.on) { p.on = true; p.x = x; p.y = clamp(y, 34, GROUND - 34); p.kind = kind; p.c = Math.floor(Math.abs(x) / 34) % 4; p.zone = this.making; p.hid = hid; p.fall = fall; p.pull = 0; return; } }
  private making = 0;
  private item(x: number, y: number, kind: ItemKind, id: string, roll: number, roll2: number, rare = false) { for (const q of this.items) if (!q.on) { q.on = true; q.x = x; q.y = clamp(y, 56, GROUND - 56); q.kind = kind; q.id = id; q.roll = roll; q.roll2 = roll2; q.zone = this.making; q.rare = rare; q.t = 0; q.got = -1; q.what = ''; return; } }
  private gate(x: number, gap: number, size: number, kind: GateKind, land: number, ph: number, move: boolean) { for (const g of this.gates) if (!g.on) { const m = move || kind === 'windmill' ? MOVES[kind] : undefined; g.on = true; g.x = x; g.w = WIDTH[kind]; g.gap = gap; g.size = size; g.kind = kind; g.mo = m?.[0] ?? 'still'; g.amp = m?.[1] ?? 0; g.ph = ph; g.slotY = 0; g.slotH = 0; g.land = land; g.passed = false; g.zone = this.making; g.mid = -1; g.near = false; g.gone = 0; return g; } return null; }
  /**
   * Lays the course well ahead of the bird. The next gap is never further than a crane can climb or
   * fall in the time between two obstacles, so the plain crane can always finish. Everything else is an extra.
   */
  private fill() {
    if (this.zone) return; const r = this.r, M = this.rule, endless = this.opt.mode === 'endless'; this.making = 0;
    while (this.nextX < this.dist + 1700) {
      const x = this.nextX, i = this.made++, lvl = Math.min(1, i / 60), L = landOf(i), K = KINDS[L % 4]; if (L > this.marks[this.marks.length - 1].land) this.marks.push({ x: x - 190, land: L });
      const slot = M.forms && i % 9 === 5, glide = M.forms && i % 11 === 8, kind = slot ? SLOTTED[L % 4] : K[(r() * K.length) | 0], size = endless ? Math.max(134, 214 - i * 0.62) : M.size - lvl * M.shrink; let spacing = 320 + r() * 50 - lvl * 16;
      const moving = r() < M.moves[0] + (M.moves[1] - M.moves[0]) * (endless ? Math.min(1, i / 120) : lvl) && !slot && i > 3, amp = moving ? MOVES[kind]?.[1] ?? 0 : 0, side = MOVES[kind]?.[0] === 'swing' ? 0 : amp, reach = Math.min(150, ((spacing - 95) / 345) * 225), lo = 58 + size / 2 + side, hi = GROUND - 44 - size / 2 - side, roll = r(); let gap = clamp(this.lastGap + (roll - 0.5) * 2 * reach, lo, hi), slotY = 0;
      if (slot) { const up = gap > 262; gap = clamp(gap, up ? 262 : lo, up ? hi : 262); slotY = up ? gap - size / 2 - 62 : gap + size / 2 + 62; } const before = this.lastGap;
      const g = this.gate(x, gap, size, kind, L % 4, r() * 6, moving); if (g) { g.id = i + 1; if (slot) { g.slotY = slotY; g.slotH = SLOT; } }
      if (slot) this.pick(x, slotY, 'star'); this.lastGap = gap; const m = x + spacing / 2 + 10, a = r(), b = r(), c = r();
      if (glide) { spacing += 330; const y0 = clamp(gap - 30, 90, 200); this.trails.push(x + 120); if (this.trails.length > 3) this.trails.shift(); for (let k = 0; k < 10; k++) this.pick(x + 120 + k * 40, y0 + k * 17); this.pick(x + 120 + 410, y0 + 174, 'star'); this.lastGap = clamp(y0 + 150, 170, 340); }
      else if (a < 0.62) for (let k = -1; k < 2; k++) this.pick(m + k * 38, gap + (b - 0.5) * 60 - (k ? 0 : 16)); else if (a < 0.72 || M.rich) this.pick(m, gap + (b < 0.5 ? -105 : 105), 'star');
      const cue = this.extra(i, x, m, gap, spacing, before);
      if (!glide && cue !== 'wind' && M.events && i > 9 && c < 0.2) this.wind(x + 85, spacing - 150, c < 0.1 ? -330 : 260, false);
      this.nextX += spacing;
    }
  }
  private wind(x: number, w: number, f: number, soft: boolean) { for (const q of this.winds) if (!q.on) { q.on = true; q.x = x; q.w = w; q.f = f; q.zone = this.making; q.soft = soft; return; } }
  /** Power-ups, boxes, forms and events, drawn from their own seed so the obstacles never depend on them. */
  private extra(i: number, x: number, m: number, gap: number, spacing: number, before: number): EventId | null {
    const q = this.ri, M = this.rule, r1 = q(), r2 = q(), r3 = q(), r4 = q(), off = (r3 < 0.5 ? -1 : 1) * (80 + r4 * 45); let full = false;
    if (M.events && !this.ev && --this.toEvent < 0) {
      const ids = Object.keys(EVENTS) as EventId[]; let n = (r1 * ids.length) | 0; if (n === this.lastEv) n = (n + 1 + ((r2 * (ids.length - 1)) | 0)) % ids.length; this.lastEv = n; this.evLeft = EVENTS[ids[n]].gates;
      for (const c of this.cues) if (!c.on) { c.on = true; c.id = ids[n]; c.x0 = x + 60; c.x1 = 1e9; c.told = false; this.ev = c; break; } if (!this.ev) this.toEvent = 2;
    }
    const e = this.ev; if (e) {
      const n = EVENTS[e.id].gates - this.evLeft;
      if (e.id === 'sakura') { for (let k = 0; k < 4; k++) this.pick(x + 100 + k * 62, gap + Math.sin(i + k * 0.9) * 62, 'petal', 0, k % 2); if (n === 3) { this.item(m, gap, 'power', r2 < 0.5 ? 'magnet' : 'shield', r1, r2); full = true; } }
      if (e.id === 'starfall') { this.pick(x + 120, gap + (r1 - 0.5) * 120, 'star', 0, 1); if (r2 < 0.6) this.pick(x + 210, gap + (r3 - 0.5) * 150, 'star', 0, 1); }
      if (e.id === 'wind') { this.wind(x + 80, Math.max(120, spacing - 140), n % 2 ? 190 : -210, true); for (let k = 0; k < 4; k++) this.pick(x + 110 + k * 46, gap + (n % 2 ? k * 15 - 20 : 20 - k * 15)); if (n % 2) this.pick(x + 110 + 4 * 46, gap + 45, 'star'); }
      if (e.id === 'golden') { this.pick(m - 46, gap - 26, 'star'); if (r1 < 0.5) this.pick(m + 46, gap + 30, 'star'); if (r2 < 0.35) this.pick(m, gap, 'feather'); }
      if (e.id === 'parade' && n > 0) { this.item(m, clamp(gap + off * 0.7, 90, GROUND - 90), 'rider', ['butterfly', 'crane', 'dragon'][(r1 * 3) | 0], r2, r3); full = true; }
      if ((e.id === 'portal' || e.id === 'mirror') && n === 1) { this.item(m, clamp(gap + off, 100, GROUND - 100), 'portal', e.id === 'mirror' ? 'mirror' : (['garden', 'kingdom', 'forest'] as const)[(r1 * 3) | 0], r2, r3, true); full = true; }
      if (--this.evLeft <= 0) { e.x1 = x + spacing + 40; this.ev = null; this.toEvent = M.events + ((r4 * 4) | 0); }
    }
    this.toPower--; this.toBox--; this.toCharm--; const busy = full || i % 11 === 8;
    if (M.charms && this.toCharm <= 0 && !busy) { this.toCharm = M.charms + ((r1 * 5) | 0); this.item(m, clamp(gap + off * 0.8, 80, GROUND - 80), 'charm', ['dragon', 'owl', 'hummingbird'][(r2 * 3) | 0], r3, r4, true); }
    else if (M.boxes && this.toBox <= 0 && !busy) { this.toBox = M.boxes + ((r1 * 4) | 0); this.item(m, clamp(gap + off, 70, GROUND - 70), 'box', '', r2, r3, true); }
    else if (M.powers && this.toPower <= 0 && !busy) { this.toPower = M.powers + ((r1 * 3) | 0); const id = drawPower(r2, M.ban), rare = POWERS[id].rarity !== 'common'; this.item(m, clamp(gap + (rare ? off : (gap - before) * 0.15), 70, GROUND - 70), 'power', id, r3, r4, rare); }
    else if (M.powers && r1 < 0.16) this.pick(m, clamp(gap + off * 0.5, 50, GROUND - 50), 'feather');
    if (M.powers && r2 > 0.72) for (let k = 0; k < 3; k++) this.pick(x + 110 + k * 50, clamp(gap - off * 1.1, 50, GROUND - 50), 'star', 1); return e?.id ?? null;
  }

  // ---- what the player does ----------------------------------------------------------------------
  flap() { this.started = true; this.vy = FORMS[this.form].flap * (this.grav < 0 ? -1 : 1); this.flapT = 0; this.env.sfx('rustle'); }
  /** Folds into another everyday form, or back into the crane when that form is already worn. */
  fold(to: Form): boolean {
    if (!this.started || this.over || !this.rule.forms || this.guest > 0 || this.awake > 0 || this.warp >= 0) return false; if (to === this.form) to = 'crane'; const cost = FORMS[to].cost; if (this.energy < cost) { this.env.sfx('foul'); return false; }
    if (to === 'crane' && this.tight()) return false; this.energy -= cost; this.wear(to); this.env.sfx(to === 'butterfly' ? 'unfold' : 'fold'); if (to === 'crane') return true;
    this.pure = 0; this.count('folds'); this.count(to === 'dart' ? 'darts' : 'glides'); this.vy *= to === 'dart' ? 0.12 : 0.4; this.parts.burst(BIRD_X, this.y, 9, '#fff6e6', 230, 0.6, 5); return true;
  }
  /** One button goes through the three everyday forms in turn. */
  swap() { return this.fold(this.form === 'crane' ? 'dart' : this.form === 'dart' ? 'butterfly' : 'crane'); }
  private wear(f: Form) { this.from = this.form; this.form = f; this.formT = 0; this.lost = false; if (f === 'crane' || f === 'dart' || f === 'butterfly') this.guest = 0; }
  /** Uses the power-up in the pocket. */
  spend(): boolean { if (!this.started || this.over || this.warp >= 0 || this.awake > 0) return false; const id = this.powers.spend(); if (!id) { this.env.sfx('foul'); return false; } this.count('spent'); this.lit(id); return true; }
  /** Phoenix Awakening. */
  awaken(): boolean {
    if (!this.started || this.over || this.charge < 1 || this.awake > 0 || this.warp >= 0) { if (this.started && !this.over && this.awake <= 0) this.env.sfx('foul'); return false; }
    this.charge = 0; this.awake = AWAKE; this.wear('phoenix'); this.count('awakenings'); this.env.sfx('awaken'); this.env.lift?.(true); this.env.buzz?.(60); this.say('PHOENIX AWAKENING', '', 1.8); this.parts.burst(BIRD_X, this.y, 40, '#ffd76a', 460, 1.3, 8); return true;
  }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'fire' || a === 'up') this.flap(); else if (a === 'special' || a === 'down') this.fold('dart'); else if (a === 'alt' || a === 'right') this.fold('butterfly'); else if (a === 'swap') this.swap(); else if (a === 'boost') this.spend(); else if (a === 'ult') this.awaken(); }
  protected onPointer(k: PointerKind) { if (k === 'down') this.flap(); }

  // ---- effects ------------------------------------------------------------------------------------
  /** True while there is no room here to be a full-sized, solid crane, so nothing protective ever ends inside a wall. */
  private tight() { const b = this.dist + BIRD_X, ahead = this.boost > 1.05 ? 110 : 40; for (const g of this.gates) { if (!g.on || g.gone > 0 || g.zone !== this.zone || Math.abs(g.x - b) > g.w / 2 + ahead + 30) continue; const p = this.poseOf(g); if (solidAt(g, p, this.clock, clamp(b, p.x - g.w / 2, p.x + g.w / 2), this.y, FORMS.crane.r + 6) || solidAt(g, p, this.clock, b + ahead * 0.5, this.y, FORMS.crane.r + 4)) return true; } return false; }
  private lit(id: PowerId) { this.env.sfx(`pw-${id}`); this.env.buzz?.(18); this.count('powers'); this.count(`pw_${id}`); this.parts.burst(BIRD_X, this.y, 16, POWERS[id].color, 300, 0.8, 6); if (!this.powers.fusion || this.fuseT > 0.1) this.float(BIRD_X + 40, this.y - 44, POWERS[id].name, '#fff', 24); }
  private took(id: PowerId, how: Took) { if (how === 'on' || how === 'again' || how === 'fused') return this.lit(id); this.env.sfx(how === 'feather' ? 'pw-phoenix' : 'pw-keep'); this.env.buzz?.(18); if (how === 'none') { this.charged(CHARGE.feather); this.float(BIRD_X + 40, this.y - 40, 'Energy', '#ffe9a8', 22); } else this.float(BIRD_X + 40, this.y - 44, how === 'feather' ? 'Phoenix Feather' : `${POWERS[id].name} kept`, '#fff', 24); }
  private fused(name: string, hint: string, id: string) { this.fuseT = 0; this.count('fusions'); this.count(`fus_${id}`); this.say(name, hint, 1.7); this.env.sfx(`fu-${id}` as any); this.env.buzz?.(40); this.parts.burst(BIRD_X, this.y, 34, '#fff3c4', 420, 1.1, 7); this.charged(CHARGE.combo); }
  private charged(n: number) { if (this.awake > 0 || !this.rule.powers) return; const was = this.charge; this.charge = Math.min(1, this.charge + n); if (was < 1 && this.charge >= 1) { this.env.sfx('ready'); this.env.buzz?.(30); } }
  private gain(n: number) { this.score += n * this.times; return n * this.times; }
  /** Lets every obstacle fall apart between here and a distance ahead. */
  private clearAhead(px: number, most = 99) { const b = this.dist + BIRD_X; for (const g of this.gates) if (most > 0 && g.on && !g.gone && g.zone === this.zone && g.x > b - g.w && g.x - b < px) { this.dissolve(g); most--; } }
  private dissolve(g: Gate) { g.gone = 0.001; const p = this.poseOf(g), x = p.x - this.dist; this.env.sfx('crumple'); for (const y of [p.y - p.size / 2 - 50, p.y + p.size / 2 + 50]) this.parts.burst(x, y, 12, '#ffdf94', 260, 1.1, 8); }
  private borrow(id: CharmId) {
    if (this.awake > 0) return this.charged(CHARGE.feather); this.wear(id); this.guest = CHARM_TIME[id]; this.pure = 0; this.count(`form_${id}`); this.env.sfx(`form-${id}`); this.env.buzz?.(30); this.say(FORMS[id].name, id === 'dragon' ? 'Its breath clears the way' : id === 'owl' ? 'Time slows, hidden stars appear' : 'Small, quick wings', 1.6); this.parts.burst(BIRD_X, this.y, 22, id === 'dragon' ? '#8fd6b0' : id === 'owl' ? '#d8ccff' : '#8fe0e6', 340, 1, 6);
    if (id === 'dragon') { this.waveX = this.dist + BIRD_X; this.waveN = 3; }
  }
  /** What a box holds was settled when the course was laid, so a daily flight is the same for everyone. */
  private unbox(q: Item) {
    let R: Reward = weigh(BOX, q.roll); if (R === 'feather' && (this.rule.ban.includes('phoenix') || this.powers.feather)) R = 'stars'; if (R === 'dimension' && (this.zone || this.mirT >= 0 || this.awake > 0)) R = 'energy'; const left = BOX_PAPERS.filter((p) => !this.opt.owned?.includes(p) && !this.stats[`gift_${p}`]); if (R === 'paper' && (!left.length || this.opt.seed !== undefined)) R = 'stars';
    this.count('boxes'); this.env.sfx('box'); this.env.buzz?.(25); q.what = R;
    if (R === 'boost') { const id = drawPower(q.roll2, [...this.rule.ban, 'phoenix']); q.what = id; this.took(id, this.powers.take(id)); } else if (R === 'feather') this.took('phoenix', this.powers.take('phoenix')); else if (R === 'charm') this.borrow((['dragon', 'owl', 'hummingbird'] as const)[(q.roll2 * 3) | 0]);
    else if (R === 'energy') { this.charged(CHARGE.challenge); this.float(BIRD_X + 40, this.y - 40, 'Origami Energy', '#ffe9a8', 24); } else if (R === 'paper') { const id = left[(q.roll2 * left.length) | 0]; this.count(`gift_${id}`); this.float(BIRD_X + 40, this.y - 40, 'A new paper', '#fff', 26); } else if (R === 'dimension') this.enter((['garden', 'kingdom', 'forest'] as const)[(q.roll2 * 3) | 0]); else this.starry(3);
  }
  private starry(n: number) { const k = n * (this.powers.mods.gain > 1 ? 2 : 1); this.stars += k; this.count('stars', k); const s = this.gain(SCORE.star * n); this.env.sfx('chime'); this.float(BIRD_X + 40, this.y - 40, `${n} ${n === 1 ? 'star' : 'stars'} +${s}`, '#ffe9a8', 26); this.parts.burst(BIRD_X, this.y, 18, '#f2c65a', 280, 0.9, 6); }

  // ---- other places -------------------------------------------------------------------------------
  private enter(id: DimId) { if (this.warp >= 0 || this.zone) return; this.warp = 0; this.warpTo = id; this.env.sfx('portal'); this.env.buzz?.(40); }
  private cross() {
    if (this.warpTo === 'home') {
      for (const list of [this.gates, this.picks, this.items, this.winds]) for (const q of list) if (q.zone === this.zone) q.on = false; const won = this.dimN >= DIMS[this.dim!].goal; this.zone = 0; this.dist = this.home.dist; this.dim = null; this.y = 250; this.vy = 0; this.clearAhead(430); this.inv = Math.max(this.inv, 2);
      if (won) { const s = this.gain(SCORE.dimension); this.count('dims_won'); this.charged(CHARGE.challenge); this.say(`Bonus world +${s}`, '', 1.5); this.env.sfx('big-chime'); } return;
    }
    const id = this.warpTo; this.home.dist = this.dist; this.zone = ++this.zones; this.making = this.zone; this.dist = this.zone * ZONE; this.dim = id; this.dimT = DIM_TIME; this.dimN = 0; this.y = 250; this.vy = 0; this.count(`dim_${id}`); this.count('dims'); this.say(DIMS[id].name, DIMS[id].task, 2); const x0 = this.dist + BIRD_X + 300, q = mulberry((this.opt.seed ?? 1) + Math.round(this.home.dist)); // its own seed: a detour must not change the course
    if (id === 'garden') for (let k = 0; k < 34; k++) { const x = x0 + k * 72, y = 250 + Math.sin(k * 0.42) * 120; this.pick(x, y, k % 6 === 5 ? 'star' : 'frag'); if (k % 9 === 4) this.pick(x, y > 250 ? y - 150 : y + 150, 'feather'); }
    if (id === 'kingdom') for (let k = 0; k < 6; k++) { const x = x0 + 120 + k * 400, gap = 250 + Math.sin(k * 1.9) * 80; this.gate(x, gap, 236, k % 2 ? 'arch' : 'temple', 2, k, k > 1); this.item(x + 200, gap + (k % 2 ? 70 : -70), 'chest', '', q(), q()); for (let j = 0; j < 3; j++) this.pick(x + 90 + j * 45, gap, 'frag'); }
    if (id === 'forest') for (let k = 0; k < 28; k++) { const x = x0 + k * 88, lane = Math.floor(k / 4) % 3, y = [140, 260, 380][lane] + Math.sin(k) * 22; this.pick(x, y, k % 7 === 6 ? 'star' : 'frag', 2); if (k % 8 === 3) this.item(x, [380, 140, 260][lane], 'rider', 'butterfly', q(), q()); }
    this.making = 0;
  }
  private mirror() { if (this.mirT >= 0) return; this.mirT = 0; this.mirTold = 0; this.count('mirrors'); this.env.sfx('portal'); this.say('Mirror World', 'Gravity turns over', 1.6); }

  private hit() {
    if (this.inv > 0 || this.ghost || this.over) return; this.streak = 0; this.combo = 0; this.pure = 0; const up = this.grav < 0 ? -1 : 1;
    if (this.powers.spendGuard()) { this.inv = 1.2; this.breakT = 0; this.vy = -300 * up; this.env.sfx('pw-break'); this.env.buzz?.(50); this.parts.burst(BIRD_X, this.y, 30, '#f2c65a', 380, 1, 8); return; }
    this.inv = 1.8; this.hurtT = 0; this.shake = 11; this.vy = -330 * up; this.env.sfx('tear'); this.env.buzz?.(80); this.parts.burst(BIRD_X, this.y, 16, '#fff6e6', 260, 0.9, 7); if (this.form !== 'crane') this.wear('crane'); if (this.rule.zen) return;
    this.lives--; if (this.lives > 0) return;
    if (this.powers.spendFeather()) { this.lives = 1; this.reviveT = 0; this.inv = 2; this.shake = 0; this.clearAhead(330); this.y = clamp(this.y, 120, 380); this.vy = -180 * up; this.count('revived'); this.env.sfx('pw-phoenix'); this.say('Phoenix Feather', 'Folded back together', 1.5); return; } this.finish(false);
  }

  // ---- every step -----------------------------------------------------------------------------------
  protected update(dt: number) {
    if (!this.started) { this.y = 250 + Math.sin(this.elapsed * 3) * 8; this.flapT += dt; this.clock += dt; if (this.elapsed > 2.4) this.flap(); return; }
    this.flapT += dt; this.formT += dt; this.hurtT += dt; this.joyT += dt; this.nearT += dt; this.reviveT += dt; this.breakT += dt; this.fuseT += dt; this.inv = Math.max(0, this.inv - dt); const safe = this.ghost; this.powers.tick(dt); if (safe && !this.ghost) this.inv = Math.max(this.inv, 0.7); this.fill();
    if (this.warp >= 0) { const was = this.warp; this.warp += dt / 1.1; this.vy = 0; if (was < 0.5 && this.warp >= 0.5) this.cross(); if (this.warp >= 1) { this.warp = -1; this.vy = -120; } if (this.warp >= 0) return; }
    const M = this.powers.mods, F = FORMS[this.form];
    // Borrowed forms and the phoenix end only where there is room
    if (this.awake > 0) { this.awake -= dt; this.clearAhead(430); if (this.awake <= 0) { this.clearAhead(this.pace * 1.9); this.inv = Math.max(this.inv, 1.4); this.wear('crane'); this.env.sfx('fold'); this.env.lift?.(false); } }
    else if (this.guest > 0) { this.guest -= dt; if (this.guest <= 0) { if (this.tight()) this.guest = 0.001; else { this.wear('crane'); this.env.sfx('fold'); } } }
    if (this.form === 'butterfly') { this.energy = Math.max(0, this.energy - DRAIN * dt); if (this.energy <= 0) this.lost = true; } else if (this.form === 'dart') { if (this.formT > DART_TIME) this.lost = true; } else this.energy = Math.min(1, this.energy + REGEN * dt);
    if (this.lost && !this.tight()) { this.wear('crane'); this.env.sfx('fold'); }
    if (this.waveN > 0) { this.waveX += 950 * dt; for (const g of this.gates) if (this.waveN > 0 && g.on && !g.gone && g.zone === this.zone && g.x > this.dist + BIRD_X && g.x < this.waveX) { this.dissolve(g); this.waveN--; } if (this.waveX - this.dist > 1500) this.waveN = 0; }
    if (this.mirT >= 0) this.turn(dt); if (this.dim && (this.dimT -= dt) <= 0) { this.warp = 0; this.warpTo = 'home'; this.env.sfx('portal'); return; }
    // Forward
    const ease = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, dt * k); this.boost = ease(this.boost, M.speed, 5); this.flow = ease(this.flow, Math.min(M.flow, this.form === 'owl' ? 0.62 : 1), 5); this.shrink = ease(this.shrink, M.size, 9); this.clock += dt * this.flow; const bx0 = this.dist + BIRD_X; this.dist += this.speed * dt; const bx = this.dist + BIRD_X, up = this.grav;
    // Up and down
    if (this.auto) { const g = this.ahead(), p = g ? this.poseOf(g) : null, to = p ? p.y : 250; this.vy = clamp((to - this.y) * 9, -900, 900); this.y += this.vy * dt; }
    else {
      let pull = F.grav; if (this.form === 'dart' && this.formT < DART_LINE) pull = 60; this.vy += pull * up * dt; for (const w of this.winds) if (w.on && w.zone === this.zone && bx0 > w.x && bx0 < w.x + w.w) this.vy += w.f * dt * (this.form === 'butterfly' ? 0.7 : this.form === 'dart' ? 0.4 : 1);
      if (this.vy * up > F.max) this.vy += (F.max * up - this.vy) * Math.min(1, dt * 14); this.y += this.vy * dt;
    }
    if (this.y < 20) { this.y = 20; this.vy = Math.max(0, this.vy); } const floor = GROUND - this.radius; if (this.y > floor) { this.y = floor; if (up < 0 || this.ghost || this.inv > 0 || this.zone) this.vy = Math.min(this.vy, up < 0 ? 0 : -260); else { this.hit(); if (this.over) return; this.vy = -420; } }
    this.tilt += (clamp(this.vy / (this.form === 'butterfly' ? 420 : 620), -0.6, 0.95) - this.tilt) * Math.min(1, dt * 9);
    this.meet(bx, dt); if (this.over) return; this.gather(bx, dt); if (this.over) return; this.finds(bx, dt);
    for (const w of this.winds) if (w.on && w.zone === this.zone && w.x + w.w < this.dist - 120) w.on = false;
    if (!this.zone) for (const c of this.cues) if (c.on) { if (!c.told && bx > c.x0) { c.told = true; this.count('events'); if (c.id !== 'portal' && c.id !== 'mirror') { this.say(EVENTS[c.id].name, '', 1.5); this.env.sfx('event'); } } if (bx > c.x1) c.on = false; }
    if (!this.zone) { const n = this.landAt(bx); if (n + 1 > this.level) { this.level = n + 1; if (this.opt.mode !== 'endless' && !this.event) { this.say(LANDS[n % 4], '', 1.8); this.env.sfx('unfold'); } } this.stats.x_distance = Math.max(this.stats.x_distance ?? 0, Math.floor(this.dist / 30)); }
    this.stats.x_land = this.stats.x_paper = this.level; this.note = this.form;
  }
  private ahead() { let n: Gate | null = null; const b = this.dist + BIRD_X; for (const g of this.gates) if (g.on && !g.gone && g.zone === this.zone && g.x + g.w / 2 + 20 > b && (!n || g.x < n.x)) n = g; return n; }
  private meet(bx: number, dt: number) {
    const r = this.radius, solid = this.inv <= 0 && !this.ghost; let struck = false;
    for (const g of this.gates) {
      if (!g.on || g.zone !== this.zone) continue; if (g.x + g.w < this.dist - 200) { g.on = false; continue; } if (g.gone > 0) g.gone = Math.min(1, g.gone + dt / 0.9);
      if (!g.passed && g.x + g.w / 2 + (g.mo === 'swing' ? g.amp : 0) < bx - r) { this.pass(g); continue; } if (g.passed || Math.abs(g.x - bx) > 120) continue; const p = this.poseOf(g); if (g.mid < 0 && p.x <= bx) g.mid = Math.abs(this.y - p.y) / Math.max(1, p.size); if (g.gone > 0) continue;
      if (solid && !struck && solidAt(g, p, this.clock, bx, this.y, r)) struck = true; else if (!g.near && solid && solidAt(g, p, this.clock, bx, this.y, r + 10)) g.near = true;
    }
    if (struck) this.hit();
  }
  private pass(g: Gate) {
    g.passed = true; if (this.zone) return; const hurt = this.inv > 1.2 && this.hurtT < 1 && !this.rule.zen; if (hurt) return; this.bumpCombo(); this.count('gates'); this.env.sfx('pass');
    if (g.gone > 0 || this.ghost) { const s = this.gain(SCORE.pass); if (this.awake > 0) this.float(BIRD_X + 30, this.y - 34, `+${s}`, '#ffe9a8', 20); this.charged(CHARGE.pass); return; }
    const slot = !!g.slotH && Math.abs(this.y - g.slotY) < g.slotH / 2, perfect = !slot && g.mid >= 0 && g.mid < 0.155; this.pure++; this.stats.x_pure = Math.max(this.stats.x_pure ?? 0, this.pure); const bit = this.form === 'crane' ? 1 : this.form === 'dart' ? 2 : this.form === 'butterfly' ? 4 : 0; this.used |= bit; this.stats.x_forms = (this.used & 1) + ((this.used >> 1) & 1) + (this.used >> 2);
    if (perfect) { this.streak++; this.count('perfects'); this.stats.x_streak = Math.max(this.stats.x_streak ?? 0, this.streak); this.charged(CHARGE.perfect); const s = this.gain(SCORE.perfect), word = SHOUTS[this.streak]; if (word) { this.say(word, this.streak === 5 ? 'Double score' : this.streak === 10 ? 'Triple score' : '', 1.5); this.env.sfx('streak'); this.env.buzz?.(20); this.charged(CHARGE.combo); this.parts.burst(BIRD_X, this.y, 22, '#ffe08a', 340, 0.9, 6); } else this.float(BIRD_X + 34, this.y - 36, `Perfect +${s}`, '#ffe9a8', 22); }
    else { if (this.streak >= 5) this.float(BIRD_X + 30, this.y + 46, 'Combo lost', '#fff', 18); this.streak = 0; this.gain(SCORE.pass); this.charged(CHARGE.pass); }
    if (slot) { const s = this.gain(SCORE.slot); this.count('slots'); this.float(BIRD_X + 40, this.y - 34, `Threaded +${s}`, '#fff', 24); } else if (g.near) { this.nearT = 0; const s = this.gain(SCORE.narrow); this.count('closes'); if (this.stats.closes % 5 === 0) { this.say('INCREDIBLE DODGE', '', 1.2); this.env.sfx('streak'); } else this.float(BIRD_X + 30, this.y - 34, `Close +${s}`, '#fff', 20); }
  }
  private gather(bx: number, dt: number) {
    const reach = this.powers.mods.pull * (this.awake > 0 ? 1.3 : 1) || (this.awake > 0 ? 130 : 0);
    for (const p of this.picks) {
      if (!p.on || p.zone !== this.zone) continue; if (p.x < this.dist - 80) { p.on = false; continue; } if (!this.shown(p)) continue; let y = this.pickY(p), dx = p.x - bx, dy = y - this.y;
      if (reach && (p.pull > 0 || dx * dx + dy * dy < reach * reach)) { p.fall = 0; p.y = y; p.pull = Math.min(1, p.pull + dt * 1.8); const k = Math.min(1, dt * (2 + p.pull * 13)); p.x -= dx * k - this.speed * dt * p.pull; p.y -= dy * k * (0.5 + p.pull * 0.5); dx = p.x - bx; dy = p.y - this.y; y = p.y; } else if (p.pull > 0) p.pull = 0;
      if (dx * dx + dy * dy > (p.kind === 'star' || p.kind === 'feather' ? 1500 : 1250)) continue; p.on = false; this.joyT = 0; const two = this.powers.mods.gain > 1 || this.awake > 0 ? 2 : 1; if (this.dim === 'garden' || this.dim === 'forest') this.dimN++;
      if (p.kind === 'frag') { this.frags += two; this.count('frags', two); this.energy = Math.min(1, this.energy + 0.012); this.charged(CHARGE.frag); this.env.sfx('pickup'); if (this.awake > 0) this.gain(1); }
      else if (p.kind === 'petal') { this.gain(SCORE.petal); this.count('petals'); this.charged(CHARGE.petal); this.env.sfx('pickup'); }
      else if (p.kind === 'feather') { const s = this.gain(SCORE.feather); this.count('feathers'); this.charged(CHARGE.feather); this.env.sfx('feather'); this.float(BIRD_X + 30, this.y - 34, `Golden feather +${s}`, '#ffe9a8', 20); this.parts.burst(BIRD_X, this.y, 10, '#ffcf66', 220, 0.8, 5); }
      else { const s = this.gain(SCORE.star); this.stars += two; this.count('stars', two); this.energy = Math.min(1, this.energy + 0.35); this.charged(CHARGE.star); this.env.sfx('chime'); this.float(BIRD_X + 30, this.y - 34, `+${s}`, '#ffe9a8', 24); this.parts.burst(BIRD_X, this.y, 12, '#f2c65a', 240, 0.8, 5); }
    }
  }
  private finds(bx: number, dt: number) {
    for (const q of this.items) {
      if (!q.on) continue; if (q.got >= 0) { q.got += dt; if (q.got > 1.1) q.on = false; continue; } if (q.zone !== this.zone) continue; q.t += dt; if (q.x < this.dist - 120) { q.on = false; continue; } if (q.kind === 'rider') q.x += 34 * dt * this.flow;
      const dx = q.x - bx, dy = this.itemY(q) - this.y, r = q.kind === 'portal' ? 46 : 38; if (dx * dx + dy * dy > r * r) continue; q.got = 0; this.joyT = 0;
      if (q.kind === 'power') { const id = q.id as PowerId; this.took(id, this.powers.take(id)); } else if (q.kind === 'box') this.unbox(q); else if (q.kind === 'charm') this.borrow(q.id as CharmId); else if (q.kind === 'portal') { if (q.id === 'mirror') this.mirror(); else if (this.mirT < 0 && this.awake <= 0) this.enter(q.id as DimId); else this.charged(CHARGE.challenge); }
      else if (q.kind === 'chest') { this.dimN++; this.count('chests'); this.env.sfx('box'); this.starry(2); } else { this.count('riders'); if (this.dim === 'forest') this.dimN++; if (q.roll < 0.3 && this.rule.powers && !this.zone) { const id = drawPower(q.roll2, [...this.rule.ban, 'phoenix']); this.took(id, this.powers.take(id)); } else this.starry(1); }
    }
  }
  itemY(q: Item) { return q.y + Math.sin(q.t * (q.kind === 'rider' ? 2.6 : 1.8) + q.roll * 6) * (q.kind === 'rider' ? 16 : 7); }
  /** Mirror World: a countdown, a slow turn, and the same on the way back. */
  private turn(dt: number) {
    const t = (this.mirT += dt), a = MIRROR.warn, b = a + MIRROR.time, n = t < a ? Math.ceil(a - t) : t > b - a && t < b ? Math.ceil(b - t) : 0; if (n && n !== this.mirTold) { this.say(String(n), t < a ? 'Gravity turns over' : 'Back to normal', 0.95); this.env.sfx('tick'); } this.mirTold = n;
    const to = t >= a && t < b ? -1 : 1; if (this.grav !== to) { const s = (2 / MIRROR.turn) * dt; this.grav = to > this.grav ? Math.min(to, this.grav + s) : Math.max(to, this.grav - s); this.inv = Math.max(this.inv, 0.7); } else if (t > b) { this.mirT = -1; this.env.sfx('unfold'); }
  }
  /** Flat version, for browsers without 3D. */
  protected paint(c: CanvasRenderingContext2D) {
    const n = this.land, bg = this.awake > 0 || this.event === 'golden' || this.dim === 'kingdom' ? '#ffdf9a' : this.dim === 'garden' ? '#d9ccf4' : this.dim === 'forest' ? '#2c5560' : ['#f5e6d3', '#f3c3a4', '#cfc3ea', '#3a4470'][n], hill = ['#a6c8b5', '#c98a7a', '#e9dff5', '#56639a'][n], col = ['#7fae8c', '#c8614f', '#8f7fc4', '#b9a5df'][n]; c.fillStyle = bg; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = hill; for (let i = 0; i < 9; i++) { const x = ((i * 190 - this.dist * 0.2) % 1700 + 1700) % 1700 - 300; c.beginPath(); c.moveTo(x, GROUND); c.lineTo(x + 170, 210 + ((i * 53) % 90)); c.lineTo(x + 340, GROUND); c.fill(); } c.fillStyle = col; c.fillRect(-20, GROUND, this.w + 40, 60);
    const column = (g: Gate, edge: number, s: number) => { const x = this.poseOf(g).x - this.dist, P = PROFILE[g.kind]; c.beginPath(); c.moveTo(x - P[0][1], edge); for (const [d, w] of P) c.lineTo(x + w, edge + d * s); const l = P[P.length - 1][1]; c.lineTo(x + l, edge + 700 * s); c.lineTo(x - l, edge + 700 * s); for (const [d, w] of [...P].reverse()) c.lineTo(x - w, edge + d * s); c.fill(); };
    for (const g of this.gates) { if (!g.on || g.zone !== this.zone || g.gone > 0) continue; const q = this.poseOf(g), y = q.y, t = y - q.size / 2, b = y + q.size / 2 + (g.kind === 'windmill' ? WHEEL + 4 : 0); c.fillStyle = col; if (g.kind === 'windmill') { const a = bladeAngle(g, this.clock), X = g.x - this.dist; c.strokeStyle = '#f2c65a'; c.lineWidth = 10; for (let i = 0; i < 2; i++) { const u = a + (i * Math.PI) / 2; c.beginPath(); c.moveTo(X - Math.cos(u) * WHEEL, b - Math.sin(u) * WHEEL); c.lineTo(X + Math.cos(u) * WHEEL, b + Math.sin(u) * WHEEL); c.stroke(); } } if (!g.slotH) { column(g, b, 1); column(g, t, -1); } else { const a = g.slotY - g.slotH / 2, e = g.slotY + g.slotH / 2, low = g.slotY > y; column(g, low ? e : b, 1); column(g, low ? t : a, -1); c.fillRect(g.x - this.dist - g.w / 2, low ? b : e, g.w, low ? a - b : t - e); } }
    for (const p of this.picks) if (p.on && p.zone === this.zone && this.shown(p)) { c.fillStyle = p.kind === 'frag' ? '#e9a9bc' : '#e2ac3a'; c.save(); c.translate(p.x - this.dist, this.pickY(p)); c.rotate(0.78); const s = p.kind === 'star' ? 12 : 7; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); }
    c.textAlign = 'center'; c.font = '600 13px "Sora Variable", sans-serif'; for (const q of this.items) if (q.on && q.got < 0 && q.zone === this.zone) { const X = q.x - this.dist, Y = this.itemY(q); c.fillStyle = q.kind === 'power' ? POWERS[q.id as PowerId].color : q.kind === 'portal' ? '#b7a2ff' : '#f2c65a'; c.fillRect(X - 17, Y - 17, 34, 34); c.fillStyle = '#30364f'; c.fillText(q.kind === 'power' ? POWERS[q.id as PowerId].name : q.kind === 'portal' ? 'Portal' : q.kind === 'charm' ? FORMS[q.id as Form].name : 'Gift', X, Y + 34); }
    if (this.powers.mods.guard) { c.strokeStyle = '#f2c65a'; c.lineWidth = 3; c.beginPath(); c.arc(BIRD_X, this.y, 32, 0, 7); c.stroke(); }
    if (this.inv <= 0 || ((this.inv * 12) | 0) % 2) { c.save(); c.translate(BIRD_X, this.y); c.rotate(this.tilt); c.scale(this.shrink, this.shrink * (this.grav < 0 ? -1 : 1)); c.fillStyle = this.awake > 0 || this.powers.mods.gain > 1 ? '#f2c65a' : this.powers.mods.ghost ? '#cdb6ff' : '#fffaf0'; const up = Math.max(-14, 22 - this.flapT * 130), k = this.form; c.beginPath(); if (k === 'dart') { c.moveTo(30, 0); c.lineTo(-24, -9); c.lineTo(-16, 0); c.lineTo(-24, 7); } else { c.moveTo(34, -14); c.lineTo(22, -20); c.lineTo(8, 4); c.lineTo(-30, -18); c.lineTo(-6, 10); } c.fill(); if (k !== 'dart') { c.fillStyle = '#e4d6c4'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-4, -up * (k === 'butterfly' ? 1.5 : 1) - 8); c.lineTo(-10, 2); c.fill(); } c.restore(); }
  }
}
