import { heat, BaseGame, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';
import type { SfxName } from '../engine/audio';

/** Five gemstone fruits of the observatory, then five that belong to the sky. */
export const FRUIT = ['strawberry', 'kiwi', 'orange', 'peach', 'apple', 'melon', 'sun', 'dragon', 'moon', 'gold'] as const;
export type FruitKind = (typeof FRUIT)[number];
export type Curse = 'curse' | 'hole';
export const RADIUS: Record<FruitKind | Curse, number> = { strawberry: 44, kiwi: 42, orange: 45, peach: 45, apple: 46, melon: 56, sun: 48, dragon: 48, moon: 45, gold: 42, curse: 40, hole: 38 };
export const GLOW: Record<FruitKind | Curse, string> = { strawberry: '#b06cff', kiwi: '#4be38a', orange: '#ffa53a', peach: '#ff9fb8', apple: '#ff3f5e', melon: '#e05cff', sun: '#ffc53a', dragon: '#ff4fb8', moon: '#bcd0ff', gold: '#ffe08a', curse: '#ff2a6a', hole: '#a04aff' };
export type Element = 'fire' | 'lightning' | 'ice' | 'lunar' | 'crystal' | 'solar' | 'cosmic' | 'nature' | 'water';
/** The golden fruit has no element of its own. */
export const ELEMENT: Record<FruitKind, Element | null> = { strawberry: 'crystal', kiwi: 'nature', orange: 'fire', peach: 'water', apple: 'lightning', melon: 'cosmic', sun: 'solar', dragon: 'ice', moon: 'lunar', gold: null };
export type ReactionId = 'nova' | 'frozen' | 'transmute' | 'storm' | 'bloom';
/** Cut both fruits within WINDOW seconds and they react. */
export const REACTIONS: { id: ReactionId; name: string; need: [Element, Element]; fruit: [FruitKind, FruitKind]; hint: string }[] = [
  { id: 'nova', name: 'Supernova', need: ['fire', 'lightning'], fruit: ['orange', 'apple'], hint: 'Everything nearby bursts' },
  { id: 'bloom', name: 'Life Bloom', need: ['nature', 'water'], fruit: ['kiwi', 'peach'], hint: 'Wins back a life' },
  { id: 'transmute', name: 'Golden Transmutation', need: ['crystal', 'solar'], fruit: ['strawberry', 'sun'], hint: 'Flying fruit turns to gold' },
  { id: 'storm', name: 'Cosmic Storm', need: ['cosmic', 'lightning'], fruit: ['melon', 'apple'], hint: 'Lightning leaps between fruit' },
  { id: 'frozen', name: 'Frozen Time', need: ['ice', 'lunar'], fruit: ['dragon', 'moon'], hint: 'The sky slows down' },
];
export const WINDOW = 1.1, AWAKE = 12, G = 640, MAX_CLOCK = 40;
const ELS = Object.values(ELEMENT).filter(Boolean) as Element[], REALM = FRUIT.slice(0, 5), SKY = FRUIT.slice(5, 9);
export interface Fruit { on: boolean; kind: FruitKind | Curse; x: number; y: number; vx: number; vy: number; r: number; rot: number; spin: number; sway: number; age: number; id: number; wait: number }
export interface Half { on: boolean; kind: FruitKind; x: number; y: number; vx: number; vy: number; ang: number; side: 1 | -1; t: number; spin: number; r: number }
/** Things that happened, for the scene to draw. n counts up, so nothing is shown twice. */
export interface Mark { n: number; what: 'cut' | 'curse' | ReactionId | 'awake' | 'rest'; kind: FruitKind | Curse; x: number; y: number; ang: number; r: number }

/** Shortest distance from a point to a segment. The whole cutting test rests on this. */
export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
export const swipeBonus = (n: number) => (n < 3 ? 0 : n * 10 + (n - 3) * 10);

export default class AstralAlchemy extends BaseGame {
  w = 1200; h = 720; span = 1100; override soft = true;
  fruit: Fruit[] = Array.from({ length: 36 }, (_, i) => ({ on: false, kind: 'orange' as Fruit['kind'], x: 0, y: 0, vx: 0, vy: 0, r: 40, rot: 0, spin: 0, sway: 0, age: 0, id: i, wait: 0 }));
  halves: Half[] = Array.from({ length: 56 }, () => ({ on: false, kind: 'orange' as FruitKind, x: 0, y: 0, vx: 0, vy: 0, ang: 0, side: 1 as 1 | -1, t: 0, spin: 0, r: 40 }));
  marks: Mark[] = Array.from({ length: 40 }, () => ({ n: 0, what: 'cut' as Mark['what'], kind: 'orange' as Mark['kind'], x: 0, y: 0, ang: 0, r: 40 })); markN = 0;
  bolts: { t: number; n: number; pts: number[] }[] = Array.from({ length: 4 }, () => ({ t: 0, n: 0, pts: new Array(14).fill(0) }));
  /** The path of the blade, oldest first. Points are reused. */
  trail: { x: number; y: number; t: number }[] = Array.from({ length: 28 }, () => ({ x: 0, y: 0, t: 9 })); trailN = 0;
  cx = 600; cy = 420; cutting = false;
  /** 0 to 1: how full the moons are, and seconds of Awakening left. */
  charge = 0; awake = 0; freeze = 0; pace = 1; clock = 25; readonly full: number;
  /** When each element was last cut, for the reaction window. */
  private seen = Object.fromEntries(ELS.map((e) => [e, -9])) as Record<Element, number>;
  private kinds = new Set<ReactionId>(); private next = 0.8; private lastCut = 0; private swipe = 0; private sx = 0; private sy = 0; private uid = 100; private slowT = 0; private near: Fruit[] = []; private blade: SfxName; private swish = 0;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.showLives = o.mode === 'classic' || o.mode === 'endless'; this.full = this.lives = [5, 3, 3][o.difficulty]; this.blade = `blade-${o.picks?.blade ?? 'amethyst'}` as SfxName; }
  fitView(a: number) { this.span = clamp(this.h * a * 0.9, 400, 1120); }
  get chain() { return 1 + Math.min(4, Math.floor(this.combo / 12)); }
  get meter() { return this.awake > 0 ? this.awake / AWAKE : this.charge / this.need; }
  /** Each Awakening asks for more than the last, so it stays an event. */
  private get need() { return 1 + 0.6 * (this.stats.awakenings ?? 0); }
  private get livesOn() { return this.opt.mode === 'classic' || this.opt.mode === 'endless'; }
  override get timeLeft() { return this.opt.mode === 'survival' ? Math.max(0, this.clock) : super.timeLeft; }
  /** 1 just after an element was cut, falling to 0 as its chance to react runs out. */
  lit(e: Element) { return clamp(1 - (this.elapsed - this.seen[e]) / WINDOW, 0, 1); }
  private mark(what: Mark['what'], kind: Mark['kind'], x: number, y: number, ang = 0, r = 40) { const m = this.marks[this.markN % this.marks.length]; m.n = ++this.markN; m.what = what; m.kind = kind; m.x = x; m.y = y; m.ang = ang; m.r = r; }

  // ---- launching ----------------------------------------------------------------------------
  private launch(kind: Fruit['kind'], x: number, y: number, vx: number, vy: number, wait = 0, sway = 0) { const r = this.env.rng; for (const f of this.fruit) if (!f.on) { f.on = true; f.kind = kind; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.r = RADIUS[kind]; f.rot = r() * 6; f.spin = (r() - 0.5) * 4; f.sway = sway; f.age = r() * 6; f.id = this.uid++; f.wait = wait; return; } }
  /** Up from below, leaning towards the middle. */
  private lob(kind: Fruit['kind'], x = 600 + (this.env.rng() - 0.5) * this.span * 0.8, wait = 0, sway = 0) { const r = this.env.rng, peak = 90 + r() * 230; this.launch(kind, x, this.h + 60, ((600 - x) / (this.span / 2)) * (40 + r() * 100) + (r() - 0.5) * 50, -Math.sqrt(2 * G * (this.h + 60 - peak)), wait, sway); }
  private choose(): FruitKind { const r = this.env.rng, q = r(), sky = this.awake > 0 ? 0.72 : this.elapsed > 8 ? 0.34 : 0.12; return q < sky ? SKY[(r() * 4) | 0] : REALM[(r() * 5) | 0]; }
  private volley() {
    const r = this.env.rng, t = this.elapsed, hard = this.opt.mode === 'endless' ? Math.min(2.4, 0.7 + heat(t) * 0.55) : [0.75, 1, 1.3][this.opt.difficulty], awake = this.awake > 0, n = awake ? 3 + ((r() * 2) | 0) : 1 + Math.floor(r() * Math.min(6, 1.7 + (t / 15) * hard)), S = this.span, how = r(), pair = n > 1 && r() < (awake ? 0.6 : 0.36) ? REACTIONS[(r() * REACTIONS.length) | 0] : null, L = 600 - S / 2;
    for (let i = 0; i < n; i++) {
      const k = pair && i < 2 ? pair.fruit[i] : this.choose();
      if (how < 0.24 && n > 2) this.lob(k, 600 + (i - (n - 1) / 2) * Math.min(130, S / n), i * 0.09); // a row, rising one after another
      else if (how < 0.4 && t > 14) { const left = (i + n) % 2 === 0, v = Math.min(560, S * 0.62) + r() * 60; this.launch(k, left ? L - 50 : L + S + 50, 380 + r() * 150, left ? v : -v, -430 - r() * 130, i * 0.16); } // from both sides, crossing
      else if (how < 0.54 && t > 26) this.launch(k, 600 + (r() - 0.5) * 60, this.h + 60, (i - (n - 1) / 2) * Math.min(150, S / 6), -900 - r() * 70, 0.05 * i); // a fan from one point
      else this.lob(k, undefined, r() * 0.35, t > 38 && r() < 0.35 ? 150 : 0); // a few weave as they climb
    }
    if (r() < (awake ? 0.45 : 0.05)) this.lob('gold', undefined, 0.2);
    if (this.opt.mode !== 'zen' && !awake && t > 6 && r() < Math.min(0.75, Math.min(0.5, 0.16 + t * 0.003) * hard)) for (let i = 0, m = 1 + Math.min(2, Math.floor(t / 50)); i < m; i++) this.lob(t > 18 && r() < 0.4 ? 'hole' : 'curse', undefined, r() * 0.6);
    this.next = awake ? 0.62 : Math.max(0.62, 1.75 - t * 0.01) / hard;
  }

  // ---- cutting ------------------------------------------------------------------------------
  /** free cuts come from reactions. They score, but do not start reactions of their own. */
  cut(f: Fruit, ang: number, free = false) {
    if (!f.on) return; f.on = false;
    if (f.kind === 'curse' || f.kind === 'hole') {
      this.combo = 0; this.shake = 18; this.env.sfx('curse'); this.count('curses'); this.mark('curse', f.kind, f.x, f.y, ang, f.r); this.parts.burst(f.x, f.y, 24, GLOW[f.kind], 420, 0.9, 9);
      if (this.livesOn) { this.lives--; if (this.lives <= 0) return this.finish(false); this.float(f.x, f.y, f.kind === 'hole' ? 'Swallowed' : 'Cursed', '#ff9ab4', 28); } else if (this.opt.mode === 'survival') { this.clock -= 6; this.float(f.x, f.y, '-6 s', '#ff9ab4', 30); } else { this.score = Math.max(0, this.score - 50); this.float(f.x, f.y, '-50', '#ff9ab4', 30); } return;
    }
    const k = f.kind, now = this.elapsed, nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
    let made = 0; for (const h of this.halves) if (!h.on) { const side = made ? -1 : 1, push = k === 'moon' || k === 'melon' ? 90 : 130; h.on = true; h.kind = k; h.x = f.x; h.y = f.y; h.vx = f.vx * 0.45 + nx * side * push; h.vy = Math.min(f.vy, 40) * 0.45 + ny * side * push * 0.8 - 70; h.ang = ang; h.side = side as 1 | -1; h.t = 0; h.spin = side * (0.5 + this.env.rng() * 0.9); h.r = f.r; if (++made === 2) break; }
    this.mark('cut', k, f.x, f.y, ang, f.r); this.parts.burst(f.x, f.y, 14, GLOW[k], 330, 0.9, 7); this.env.sfx(`gem-${k}` as SfxName); if (!free) this.env.sfx('slice'); this.bumpCombo(); this.count('fruit');
    const pts = (k === 'gold' ? 40 : 10) * this.chain * (this.awake > 0 ? 2 : 1); this.score += pts; if (k === 'gold') { this.count('gold'); this.float(f.x, f.y, `+${pts}`, '#ffe7a4', 28); }
    if (this.opt.mode === 'survival') this.clock = Math.min(MAX_CLOCK, this.clock + Math.max(0.05, 0.6 - now * 0.006) * [1.6, 1.15, 0.85][this.opt.difficulty]); if (this.awake <= 0) this.charge += 0.005;
    if (free) return; if (now - this.lastCut > 0.28) this.closeSwipe(); this.swipe++; this.lastCut = now; this.sx = f.x; this.sy = f.y;
    const e = ELEMENT[k]; if (!e) return; this.seen[e] = now; for (const R of REACTIONS) { const i = R.need.indexOf(e); if (i < 0) continue; const o = R.need[1 - i]; if (now - this.seen[o] <= WINDOW) { this.seen[e] = this.seen[o] = -9; this.react(R, f.x, f.y, ang); break; } }
  }
  private edible(x: number, y: number, d: number, max: number) { const N = this.near; N.length = 0; for (const f of this.fruit) if (f.on && f.wait <= 0 && f.kind !== 'curse' && f.kind !== 'hole' && f.y < this.h + 30 && Math.hypot(f.x - x, f.y - y) < d) N.push(f); N.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); if (N.length > max) N.length = max; return N; }
  private react(R: (typeof REACTIONS)[number], x: number, y: number, ang: number) {
    const id = R.id, pts = 80 * (this.awake > 0 ? 2 : 1); this.score += pts; this.count('reactions'); this.count(id); this.kinds.add(id); this.stats.x_kinds = this.kinds.size; this.env.sfx(`react-${id}` as SfxName); this.mark(id, 'gold', x, y); this.float(x, y - 46, `${R.name} +${pts}`, '#fff4d2', 34); if (this.awake <= 0) this.charge += 0.13;
    if (id === 'nova') { this.shake = Math.max(this.shake, 9); for (const f of [...this.edible(x, y, 430, 12)]) this.cut(f, ang + 0.7, true); }
    else if (id === 'storm') { let ax = x, ay = y; const b = this.bolts.reduce((a, q) => (q.t < a.t ? q : a)); b.t = 0.4; b.n = 1; b.pts[0] = x; b.pts[1] = y; for (const f of [...this.edible(x, y, 900, 6)]) { b.pts[b.n * 2] = f.x; b.pts[b.n * 2 + 1] = f.y; b.n++; this.cut(f, Math.atan2(f.y - ay, f.x - ax) + 1, true); ax = f.x; ay = f.y; } }
    else if (id === 'frozen') this.freeze = 3.5;
    else if (id === 'transmute') { let n = 0; for (const f of this.fruit) if (f.on && f.kind !== 'gold' && n < 7) { if (f.wait <= 0) this.mark('transmute', 'gold', f.x, f.y); f.kind = 'gold'; f.r = RADIUS.gold; n++; } }
    else if (this.livesOn && this.lives < this.full) { this.lives++; this.float(x, y - 86, 'A life returns', '#b8ffd8', 24); } else if (this.opt.mode === 'survival') this.clock = Math.min(MAX_CLOCK, this.clock + 4); else this.score += 80;
  }
  private awaken() { this.awake = AWAKE; this.charge = 0; this.slowT = this.env.reduced ? 0 : 0.9; this.next = 0.9; this.count('awakenings'); this.env.sfx('awaken'); this.env.lift?.(true); this.mark('awake', 'gold', 600, 360); this.say('Astral Awakening', '', 2.2); for (const f of this.fruit) if (f.on && (f.kind === 'curse' || f.kind === 'hole')) { f.kind = 'gold'; f.r = RADIUS.gold; } }
  private closeSwipe() { const n = this.swipe, b = swipeBonus(n) * (this.awake > 0 ? 2 : 1); if (b) { this.score += b; if (this.awake <= 0) this.charge += 0.01 * n; this.float(this.sx, this.sy - 30, `${n} in one cut +${b}`, '#fff', 28); this.env.sfx('clear'); if (n >= 4 && !this.env.reduced) this.slowT = 0.42; } this.stats.x_swipe = Math.max(this.stats.x_swipe ?? 0, n); this.swipe = 0; }
  /** Moves the blade and cuts everything the path crosses, however fast it went. */
  sweep(x: number, y: number, edge = true) {
    const ax = this.cx, ay = this.cy, d = Math.hypot(x - ax, y - ay); if (!edge) { this.cx = x; this.cy = y; return; } if (d < 2) return; this.cx = x; this.cy = y; this.point(x, y); const ang = Math.atan2(y - ay, x - ax);
    if (d > 26 && this.elapsed - this.swish > 0.2) { this.swish = this.elapsed; this.env.sfx(this.blade); }
    for (const f of this.fruit) if (f.on && f.wait <= 0 && segDist(f.x, f.y, ax, ay, x, y) < f.r * 0.95 - (f.kind === 'curse' || f.kind === 'hole' ? 9 : 0)) { this.cut(f, ang); if (this.over) return; }
  }
  private point(x: number, y: number) { const T = this.trail; if (this.trailN === T.length) { const p = T.shift()!; T.push(p); this.trailN--; } const p = T[this.trailN++]; p.x = x; p.y = y; p.t = 0; }
  protected onPointer(k: PointerKind, x: number, y: number) { if (k === 'down') { this.cutting = true; this.cx = x; this.cy = y; this.trailN = 0; this.point(x, y); } else if (k === 'move') this.sweep(x, y, this.cutting); else { this.cutting = false; this.closeSwipe(); } }
  protected onAction(a: Action, d: boolean) { if (a === 'fire') { this.trailN = 0; if (!d) this.closeSwipe(); } }

  protected update(real: number) {
    this.freeze = Math.max(0, this.freeze - real); this.slowT = Math.max(0, this.slowT - real); this.pace += ((this.slowT > 0 ? 0.28 : this.freeze > 0 ? 0.4 : 1) - this.pace) * Math.min(1, real * 11); const dt = real * this.pace * (1 + Math.min(0.35, this.elapsed * 0.0022));
    if (this.awake > 0) { if ((this.awake -= real) <= 0) { this.awake = 0; this.env.lift?.(false); this.mark('rest', 'gold', 600, 360); } } else if (this.charge >= this.need) this.awaken();
    if (this.opt.mode === 'survival') { this.clock -= real * (1 + this.elapsed / 80); this.stats.x_survived = Math.floor(this.elapsed); if (this.clock <= 0) return this.finish(false); }
    const T = this.trail; for (let i = 0; i < this.trailN; i++) T[i].t += real; while (this.trailN && T[0].t > 0.24) { const p = T.shift()!; T.push(p); this.trailN--; } for (const b of this.bolts) b.t = Math.max(0, b.t - real);
    const kx = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0), ky = (this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0); if (kx || ky) this.sweep(clamp(this.cx + kx * 1150 * real, 40, this.w - 40), clamp(this.cy + ky * 1150 * real, 40, this.h - 20), this.held.has('fire')); if (this.over) return;
    if (this.swipe && this.elapsed - this.lastCut > 0.28) this.closeSwipe(); if ((this.next -= dt) <= 0) this.volley(); const m = 600 - this.span / 2 + 20;
    for (const h of this.fruit) if (h.on && h.kind === 'hole' && h.wait <= 0) for (const f of this.fruit) if (f.on && f !== h && f.wait <= 0) { const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy); if (d < 240 && d > 30) { const a = (380 * (1 - d / 240) * dt) / d; f.vx += dx * a; f.vy += dy * a; } }
    for (const f of this.fruit) {
      if (!f.on) continue; if (f.wait > 0) { f.wait -= dt; continue; } f.age += dt; f.vy += G * dt; f.x += (f.vx + (f.sway ? Math.cos(f.age * 5) * f.sway : 0)) * dt; f.y += f.vy * dt; f.rot += f.spin * dt; if (f.x < m && f.vx < 0) f.vx *= -0.6; if (f.x > this.w - m && f.vx > 0) f.vx *= -0.6;
      if (f.y > this.h + 90 && f.vy > 0) { f.on = false; if (f.kind === 'curse' || f.kind === 'hole' || f.kind === 'gold' || this.awake > 0) continue; this.combo = 0; if (this.livesOn) { this.lives--; this.env.sfx('miss'); this.float(clamp(f.x, m + 40, this.w - m - 40), this.h - 40, 'Missed', '#ffc0d0', 24); if (this.lives <= 0) return this.finish(false); } }
    }
    for (const h of this.halves) if (h.on) { h.t += dt; h.vy += G * (h.kind === 'moon' ? 0.5 : 0.92) * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.y > this.h + 150) h.on = false; }
    this.level = 1 + Math.floor(this.elapsed / 20); this.note = this.awake > 0 ? 'Astral Awakening' : `x${this.chain}`;
  }
  /** Flat version, for browsers without 3D. */
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, this.h), A = this.awake > 0; g.addColorStop(0, A ? '#2b1a6e' : '#120a30'); g.addColorStop(1, A ? '#c86fb8' : '#3b2270'); c.fillStyle = g; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) c.fillRect((i * 173) % this.w, (i * 97) % this.h, 2, 2);
    for (const h of this.halves) if (h.on) { c.save(); c.translate(h.x, h.y); c.rotate(h.ang + h.spin * h.t); c.fillStyle = GLOW[h.kind]; c.beginPath(); c.arc(0, 0, h.r, h.side > 0 ? 0 : Math.PI, h.side > 0 ? Math.PI : 0); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.restore(); }
    for (const f of this.fruit) if (f.on && f.wait <= 0) { const bad = f.kind === 'curse' || f.kind === 'hole'; c.fillStyle = bad ? '#0a0412' : GLOW[f.kind]; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = bad ? '#ff2a6a' : 'rgba(255,255,255,.7)'; c.stroke(); c.fillStyle = bad ? '#ff8aa8' : '#1a0f33'; c.font = '16px "Sora Variable"'; c.textAlign = 'center'; c.fillText(bad ? '!' : f.kind, f.x, f.y + 5); }
    for (const b of this.bolts) if (b.t > 0) { c.strokeStyle = '#d8c0ff'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < b.n; i++) (i ? c.lineTo(b.pts[i * 2], b.pts[i * 2 + 1]) : c.moveTo(b.pts[0], b.pts[1])); c.stroke(); }
    c.strokeStyle = '#efe2ff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < this.trailN; i++) (i ? c.lineTo(this.trail[i].x, this.trail[i].y) : c.moveTo(this.trail[i].x, this.trail[i].y)); c.stroke();
  }
}
