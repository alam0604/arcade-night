import { BaseGame, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';

/** Fruit you would find at a Far North Queensland roadside stall, with two natives. */
export const FRUIT = ['mango', 'papaya', 'melon', 'dragon', 'coconut', 'pineapple', 'lime', 'passion', 'quandong', 'banana'] as const;
export type FruitKind = (typeof FRUIT)[number] | 'gold';
export const RADIUS: Record<FruitKind, number> = { mango: 40, papaya: 44, melon: 54, dragon: 42, coconut: 42, pineapple: 46, lime: 30, passion: 30, quandong: 27, banana: 42, gold: 34 };
export const JUICE: Record<FruitKind, string> = { mango: '#ffb02e', papaya: '#ff7a45', melon: '#ff4d5e', dragon: '#ff5fb0', coconut: '#fff6e2', pineapple: '#ffd84a', lime: '#b9ea4f', passion: '#e8a13a', quandong: '#e8323c', banana: '#ffe98a', gold: '#ffe27a' };
export type Element = 'fire' | 'ice' | 'zap' | 'wind';
export const ELEMENTS: Record<Element, { name: string; color: string; hint: string }> = { fire: { name: 'Fire blade', color: '#ff6a2a', hint: 'Fruit bursts and sets off its neighbours' }, ice: { name: 'Ice blade', color: '#7fe3ff', hint: 'Everything falls slowly' }, zap: { name: 'Lightning blade', color: '#c9a2ff', hint: 'Cuts jump to nearby fruit' }, wind: { name: 'Wind blade', color: '#8ff0c0', hint: 'Every cut sends out a wave' } };
export const RECIPES: { name: string; need: FruitKind[] }[] = [
  { name: 'Island punch', need: ['mango', 'lime', 'coconut'] }, { name: 'Reef sunset', need: ['papaya', 'dragon', 'passion'] }, { name: 'Beach picnic', need: ['melon', 'pineapple', 'banana'] }, { name: 'Bush tucker', need: ['quandong', 'lime', 'mango'] }, { name: 'Breakfast bowl', need: ['banana', 'passion', 'papaya'] },
];
export interface Fruit { on: boolean; kind: FruitKind | 'stone' | Element; x: number; y: number; vx: number; vy: number; r: number; rot: number; spin: number; id: number; wait: number }
export interface Half { on: boolean; kind: FruitKind; x: number; y: number; vx: number; vy: number; ang: number; side: 1 | -1; t: number; spin: number; r: number }
export interface Wave { on: boolean; x: number; y: number; r: number; hit: Set<number> }

/** Shortest distance from a point to a segment. The whole cutting test rests on this. */
export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
export const swipeBonus = (n: number) => (n < 3 ? 0 : n * 10 + (n - 3) * 10);
const G = 640;

export default class TropicalSlice extends BaseGame {
  w = 900; h = 720; span = 900;
  fruit: Fruit[] = Array.from({ length: 34 }, (_, i) => ({ on: false, kind: 'mango' as Fruit['kind'], x: 0, y: 0, vx: 0, vy: 0, r: 40, rot: 0, spin: 0, id: i, wait: 0 }));
  halves: Half[] = Array.from({ length: 60 }, () => ({ on: false, kind: 'mango' as FruitKind, x: 0, y: 0, vx: 0, vy: 0, ang: 0, side: 1 as 1 | -1, t: 0, spin: 0, r: 40 }));
  waves: Wave[] = Array.from({ length: 6 }, () => ({ on: false, x: 0, y: 0, r: 0, hit: new Set<number>() }));
  bolts: { pts: number[]; t: number }[] = [];
  trail: { x: number; y: number; t: number }[] = [];
  element: Element | null = null; elemT = 0; recipe = 0; got = new Set<FruitKind>(); frenzy = 0;
  cx = 450; cy = 420; cutting = false;
  private next = 0.8; private lastCut = 0; private swipe = 0; private swipeAt = [0, 0]; private uid = 100; private clockT = 0; private elemNext = 14;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.showLives = o.mode === 'classic'; this.recipe = (e.rng() * RECIPES.length) | 0; }
  fitView(a: number) { this.span = clamp(this.h * a * 0.92, 400, 900); }
  get chain() { return 1 + Math.min(4, Math.floor(this.combo / 12)); }
  get meter() { return this.element ? this.elemT / 8 : null; }
  private launch(kind: Fruit['kind'], x?: number, wait = 0) {
    const f = this.fruit.find((q) => !q.on); if (!f) return; const r = this.env.rng, half = this.span / 2, X = x ?? 450 + (r() - 0.5) * this.span * 0.8;
    const peak = 90 + r() * 230; Object.assign(f, { on: true, kind, x: X, y: this.h + 60, r: kind === 'stone' ? 36 : kind in ELEMENTS ? 32 : RADIUS[kind as FruitKind], vy: -Math.sqrt(2 * G * (this.h + 60 - peak)), vx: ((450 - X) / half) * (40 + r() * 90) + (r() - 0.5) * 50, rot: r() * 6, spin: (r() - 0.5) * 5, id: this.uid++, wait });
  }
  private volley() {
    const r = this.env.rng, t = this.elapsed, hard = [0.75, 1, 1.3][this.opt.difficulty], zen = this.opt.mode === 'zen', n = this.frenzy > 0 ? 3 : 1 + Math.floor(r() * Math.min(6, 1.6 + (t / 15) * hard)), need = RECIPES[this.recipe].need;
    const row = r() < 0.3 && n > 2; for (let i = 0; i < n; i++) { const kind = r() < 0.36 ? need[(r() * 3) | 0] : FRUIT[(r() * FRUIT.length) | 0]; this.launch(kind, row ? 450 + (i - (n - 1) / 2) * Math.min(130, this.span / n) : undefined, row ? i * 0.09 : r() * 0.35); }
    if (r() < 0.05) this.launch('gold', undefined, 0.2);
    if (!zen && this.frenzy <= 0 && t > 6 && r() < Math.min(0.5, 0.16 + t * 0.003) * hard) for (let i = 0, m = 1 + Math.min(2, Math.floor(t / 50)); i < m; i++) this.launch('stone', undefined, r() * 0.6);
    this.next = this.frenzy > 0 ? 0.32 : Math.max(0.6, 1.75 - t * 0.01) / hard;
  }
  setElement(e: Element) { this.element = e; this.elemT = 8; this.count('elements'); this.say(ELEMENTS[e].name, ELEMENTS[e].hint, 1.5); this.env.sfx(e === 'zap' ? 'zap' : e === 'ice' ? 'ice' : e === 'fire' ? 'fire' : 'wind'); }
  cut(f: Fruit, ang: number, free = false) {
    if (!f.on) return; f.on = false; const now = this.elapsed;
    if (f.kind === 'stone') {
      this.combo = 0; this.shake = 20; this.env.sfx('boom'); this.parts.burst(f.x, f.y, 40, '#ff8a3a', 420, 0.9, 9); this.parts.burst(f.x, f.y, 20, '#3a2a2a', 300, 0.9, 10); this.count('stones');
      if (this.opt.mode === 'classic') { this.lives--; if (this.lives <= 0) return this.finish(false); this.say('Ember stone', 'Those cost a life', 1.1); } else { this.score = Math.max(0, this.score - 50); this.float(f.x, f.y, '-50', '#ff8a6a', 30); } return;
    }
    if (f.kind in ELEMENTS) { this.parts.burst(f.x, f.y, 30, ELEMENTS[f.kind as Element].color, 380, 0.9, 7); this.setElement(f.kind as Element); return; }
    const k = f.kind as FruitKind; for (const side of [1, -1] as const) { const h = this.halves.find((q) => !q.on); if (h) Object.assign(h, { on: true, kind: k, x: f.x, y: f.y, vx: f.vx * 0.5 + Math.cos(ang + Math.PI / 2) * side * 110, vy: Math.min(f.vy, 40) * 0.5 + Math.sin(ang + Math.PI / 2) * side * 90 - 60, ang, side, t: 0, spin: side * (1.2 + this.env.rng() * 2), r: f.r }); }
    this.parts.burst(f.x, f.y, 18, JUICE[k], 330, 0.9, 7); this.env.sfx('slice'); this.bumpCombo(); this.count('fruit');
    const pts = (k === 'gold' ? 100 : 10) * this.chain; this.score += pts; if (k === 'gold') { this.count('gold'); this.env.sfx('coin'); this.float(f.x, f.y, `Golden mango +${pts}`, '#ffe27a', 26); }
    if (!free) { if (now - this.lastCut > 0.28) this.closeSwipe(); this.swipe++; this.lastCut = now; this.swipeAt = [f.x, f.y]; }
    const R = RECIPES[this.recipe]; if (R.need.includes(k)) { this.got.add(k); if (R.need.every((q) => this.got.has(q))) { this.got.clear(); this.score += 150; this.count('recipes'); this.frenzy = 4; this.next = 0.2; this.say(R.name, '+150. Fruit storm!', 1.4); this.env.sfx('big'); this.recipe = (this.recipe + 1 + ((this.env.rng() * 3) | 0)) % RECIPES.length; } }
    // Elements act on whatever is close by
    const near = (d: number) => this.fruit.filter((q) => q.on && q.wait <= 0 && q.kind !== 'stone' && !(q.kind in ELEMENTS) && Math.hypot(q.x - f.x, q.y - f.y) < d).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y));
    if (this.element === 'fire' && !free) { this.parts.burst(f.x, f.y, 22, '#ff6a2a', 460, 0.6, 8); for (const q of near(150)) this.cut(q, ang + 0.6, true); this.env.sfx('fire'); }
    if (this.element === 'zap' && !free) { const pts2 = [f.x, f.y]; for (const q of near(330).slice(0, 3)) { pts2.push(q.x, q.y); this.cut(q, ang + 1, true); } if (pts2.length > 2) { this.bolts.push({ pts: pts2, t: 0.28 }); this.env.sfx('zap'); } }
    if (this.element === 'wind' && !free) { const w = this.waves.find((q) => !q.on); if (w) { w.on = true; w.x = f.x; w.y = f.y; w.r = 20; w.hit.clear(); this.env.sfx('wind'); } }
  }
  private closeSwipe() { const b = swipeBonus(this.swipe); if (b) { this.score += b; this.float(this.swipeAt[0], this.swipeAt[1] - 30, `${this.swipe} in one cut +${b}`, '#fff', 28); this.env.sfx('clear'); } this.stats.x_swipe = Math.max(this.stats.x_swipe ?? 0, this.swipe); this.swipe = 0; }
  /** Moves the blade and cuts everything the path crosses. */
  sweep(x: number, y: number, edge = true) {
    const ax = this.cx, ay = this.cy; this.cx = x; this.cy = y; const d = Math.hypot(x - ax, y - ay); if (!edge || d < 2) return; this.trail.push({ x, y, t: 0 }); if (this.trail.length > 26) this.trail.shift();
    const ang = Math.atan2(y - ay, x - ax), wide = this.element === 'wind' ? 14 : 0; for (const f of this.fruit) if (f.on && f.wait <= 0 && segDist(f.x, f.y, ax, ay, x, y) < f.r * 0.92 + (f.kind === 'stone' ? -8 : wide)) this.cut(f, ang);
  }
  protected onPointer(k: PointerKind, x: number, y: number) { if (k === 'down') { this.cutting = true; this.cx = x; this.cy = y; this.trail.length = 0; } else if (k === 'move') { if (this.cutting) this.sweep(x, y); else { this.cx = x; this.cy = y; } } else { this.cutting = false; this.closeSwipe(); } }
  protected onAction(a: Action, d: boolean) { if (a === 'fire') { this.trail.length = 0; if (!d) this.closeSwipe(); } }
  protected update(real: number) {
    const slow = (this.element === 'ice' ? 0.42 : 1) * (1 + Math.min(0.35, this.elapsed * 0.0022)), dt = real * slow, zen = this.opt.mode === 'zen'; this.clockT += dt;
    if (this.element && (this.elemT -= real) <= 0) this.element = null; this.frenzy = Math.max(0, this.frenzy - real);
    for (const t of this.trail) t.t += real; while (this.trail.length && this.trail[0].t > 0.22) this.trail.shift(); for (const b of this.bolts) b.t -= real; if (this.bolts.length && this.bolts[0].t <= 0) this.bolts.shift();
    const kx = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0), ky = (this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0); if (kx || ky) this.sweep(clamp(this.cx + kx * 1050 * real, 40, this.w - 40), clamp(this.cy + ky * 1050 * real, 40, this.h - 20), this.held.has('fire'));
    if (this.swipe && this.elapsed - this.lastCut > 0.28) this.closeSwipe();
    if ((this.next -= dt) <= 0) this.volley(); if ((this.elemNext -= real) <= 0 && !this.element) { this.elemNext = 15 + this.env.rng() * 6; this.launch((['fire', 'ice', 'zap', 'wind'] as Element[])[(this.env.rng() * 4) | 0]); }
    for (const f of this.fruit) {
      if (!f.on) continue; if (f.wait > 0) { f.wait -= dt; continue; } f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt; const m = 450 - this.span / 2 + 20; if (f.x < m && f.vx < 0) f.vx *= -0.6; if (f.x > this.w - m && f.vx > 0) f.vx *= -0.6;
      if (f.y > this.h + 90 && f.vy > 0) { f.on = false; if (f.kind === 'stone' || f.kind in ELEMENTS || f.kind === 'gold') continue; this.combo = 0; if (this.opt.mode === 'classic' && this.frenzy <= 0) { this.lives--; this.env.sfx('hurt'); this.float(f.x, this.h - 40, 'Missed', '#ffb0a0', 24); if (this.lives <= 0) return this.finish(false); } }
    }
    for (const h of this.halves) if (h.on) { h.t += dt; h.vy += G * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.y > this.h + 140) h.on = false; }
    for (const w of this.waves) if (w.on) { w.r += 620 * dt; if (w.r > 260) w.on = false; for (const f of this.fruit) if (f.on && f.wait <= 0 && f.kind !== 'stone' && !(f.kind in ELEMENTS) && Math.abs(Math.hypot(f.x - w.x, f.y - w.y) - w.r) < f.r + 10) this.cut(f, Math.atan2(f.y - w.y, f.x - w.x) + 1.57, true); }
    this.level = 1 + Math.floor(this.elapsed / 20); this.note = this.element ? ELEMENTS[this.element].name : zen ? 'No stones, no misses' : `x${this.chain}`;
  }
  protected extras(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, f: string) {
    const R = RECIPES[this.recipe], wide = c.canvas.clientWidth > 900, [x, y0] = P(450, 40), y = wide ? Math.max(y0, 96) : Math.max(y0, 132); const s = Math.max(15, Math.min(20, 20 * k)); c.font = `${Math.round(s)}px ${f}`; const w = R.need.map((q) => c.measureText(q).width + s * 2.5), tw = w.reduce((a, b) => a + b, 0) + s; c.fillStyle = 'rgba(4,58,64,.8)'; c.beginPath(); c.roundRect(x - tw / 2, y - s * 0.95, tw, s * 1.9, s); c.fill(); let px = x - tw / 2 + s * 0.5; R.need.forEach((q, i) => { const ok = this.got.has(q); c.fillStyle = JUICE[q]; c.beginPath(); c.arc(px + s * 0.75, y, s * 0.48, 0, 7); c.fill(); if (ok) { c.strokeStyle = '#0c3a3a'; c.lineWidth = s * 0.17; c.beginPath(); c.moveTo(px + s * 0.5, y); c.lineTo(px + s * 0.7, y + s * 0.2); c.lineTo(px + s * 1.02, y - s * 0.2); c.stroke(); } c.textAlign = 'left'; c.fillStyle = ok ? '#9fd8c8' : '#fff6d8'; c.fillText(q, px + s * 1.5, y + s * 0.34); px += w[i]; }); c.textAlign = 'center';
  }
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, '#2ab7b0'); g.addColorStop(1, '#ffc98a'); c.fillStyle = g; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = '#1f7a5a'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(i * 72, this.h + 10, 70 + ((i * 37) % 40), 0, 7); c.fill(); }
    for (const h of this.halves) if (h.on) { c.save(); c.translate(h.x, h.y); c.rotate(h.ang + h.spin * h.t); c.fillStyle = JUICE[h.kind]; c.beginPath(); c.arc(0, 0, h.r, h.side > 0 ? 0 : Math.PI, h.side > 0 ? Math.PI : 0); c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(40,60,20,.6)'; c.stroke(); c.restore(); }
    for (const f of this.fruit) if (f.on && f.wait <= 0) { c.fillStyle = f.kind === 'stone' ? '#33272a' : f.kind in ELEMENTS ? ELEMENTS[f.kind as Element].color : JUICE[f.kind as FruitKind]; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = f.kind === 'stone' ? '#ff6a2a' : 'rgba(40,60,20,.6)'; c.stroke(); c.fillStyle = f.kind === 'stone' ? '#ffb08a' : '#24321a'; c.font = '16px "Sora Variable"'; c.textAlign = 'center'; c.fillText(f.kind === 'stone' ? '!' : f.kind, f.x, f.y + 5); }
    c.strokeStyle = this.element ? ELEMENTS[this.element].color : '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); this.trail.forEach((t, i) => (i ? c.lineTo(t.x, t.y) : c.moveTo(t.x, t.y))); c.stroke();
  }
}
