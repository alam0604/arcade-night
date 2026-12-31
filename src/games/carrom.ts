import { BaseGame, W, H, heat, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp, collideDiscs, type Body } from '../engine/collision';
import { newMatch, resolveStrike, type MatchState, type Pocketed } from './carromRules';

export const L = 34, R = 506, T = 124, B = 596; // playing surface, 472 px square
export const COIN_R = 10.5, STRIKER_R = 14, POCKET_R = 18;
const FRICTION = 330, MAX_V = 1250;
export const POCKETS: [number, number][] = [[L + 14, T + 14], [R - 14, T + 14], [L + 14, B - 14], [R - 14, B - 14]];
const LINE_L = 110, LINE_R = 430;
export const BASE_Y = [B - 65, T + 65];
export interface Disc extends Body { kind: Pocketed; on: boolean }
export const disc = (kind: Pocketed, x: number, y: number): Disc => ({ kind, x, y, vx: 0, vy: 0, r: kind === 'S' ? STRIKER_R : COIN_R, m: kind === 'S' ? 2.8 : 1, on: true });

export function rack(): Disc[] {
  const cx = W / 2, cy = (T + B) / 2, d = COIN_R * 2 + 0.4, out = [disc('Q', cx, cy)];
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; out.push(disc(i % 2 ? 'B' : 'W', cx + Math.cos(a) * d, cy + Math.sin(a) * d)); }
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 - Math.PI / 2, r = i % 2 ? d * Math.sqrt(3) : d * 2; out.push(disc(i % 2 ? 'B' : 'W', cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  return out;
}
export interface PhysicsEvents { hit?: (v: number, x: number, y: number) => void; wall?: (v: number) => void; pocket?: (d: Disc, p: number) => void }
/** One physics step: sliding friction, cushions, disc impulses, pockets. */
export function stepDiscs(ds: Disc[], dt: number, ev: PhysicsEvents = {}) {
  let moving = false; const sub = 3, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const d of ds) {
      if (!d.on) continue;
      const v = Math.hypot(d.vx, d.vy);
      if (v > 0) { const nv = Math.max(0, v - FRICTION * h); d.vx *= nv / v; d.vy *= nv / v; d.x += d.vx * h; d.y += d.vy * h; if (nv > 0) moving = true; }
      for (let i = 0; i < 4; i++) if (Math.hypot(d.x - POCKETS[i][0], d.y - POCKETS[i][1]) < POCKET_R - 3) { d.on = false; d.vx = d.vy = 0; ev.pocket?.(d, i); }
      if (!d.on) continue;
      const w = 0.74;
      if (d.x < L + d.r) { d.x = L + d.r; if (d.vx < 0) { ev.wall?.(-d.vx); d.vx *= -w; } } else if (d.x > R - d.r) { d.x = R - d.r; if (d.vx > 0) { ev.wall?.(d.vx); d.vx *= -w; } }
      if (d.y < T + d.r) { d.y = T + d.r; if (d.vy < 0) { ev.wall?.(-d.vy); d.vy *= -w; } } else if (d.y > B - d.r) { d.y = B - d.r; if (d.vy > 0) { ev.wall?.(d.vy); d.vy *= -w; } }
    }
    for (let i = 0; i < ds.length; i++) { const a = ds[i]; if (!a.on) continue; for (let j = i + 1; j < ds.length; j++) { const b = ds[j]; if (!b.on) continue; if (a.vx === 0 && a.vy === 0 && b.vx === 0 && b.vy === 0) continue; const v = collideDiscs(a, b, 0.9); if (v > 0) { moving = true; ev.hit?.(v, (a.x + b.x) / 2, (a.y + b.y) / 2); } } }
  }
  return moving;
}
const clear = (ds: Disc[], x0: number, y0: number, x1: number, y1: number, r: number, skip: Disc[]) => {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
  return ds.every((d) => { if (!d.on || skip.includes(d)) return true; const t = clamp(((d.x - x0) * dx + (d.y - y0) * dy) / l2, 0, 1); return Math.hypot(d.x - x0 - dx * t, d.y - y0 - dy * t) > r + d.r - 0.5; });
};
/** Ghost-coin aiming: for each target and pocket, where must the striker arrive, and is the way clear? */
export function planShot(ds: Disc[], s: MatchState, rng: () => number, error: number, any = false) {
  const me = s.turn, y = BASE_Y[me], want: Pocketed[] = [me === 0 ? 'W' : 'B']; if (any) want.push('B', 'Q'); else if (s.queen === 'board' && s.left[me] < 9) want.push('Q');
  let best = { v: -1, x: W / 2, a: me === 0 ? -Math.PI / 2 : Math.PI / 2, p: 0.75 };
  for (let x = LINE_L; x <= LINE_R; x += 20) {
    if (!ds.every((d) => !d.on || Math.hypot(d.x - x, d.y - y) > d.r + STRIKER_R + 1)) continue;
    for (const c of ds) if (c.on && want.includes(c.kind)) for (const [px, py] of POCKETS) {
      const cd = Math.hypot(px - c.x, py - c.y) || 1, ux = (px - c.x) / cd, uy = (py - c.y) / cd, gx = c.x - ux * (COIN_R + STRIKER_R), gy = c.y - uy * (COIN_R + STRIKER_R);
      const sd = Math.hypot(gx - x, gy - y) || 1, cos = ((gx - x) * ux + (gy - y) * uy) / sd; if (cos < 0.3) continue;
      if (!clear(ds, x, y, gx, gy, STRIKER_R, [c]) || !clear(ds, c.x, c.y, px, py, COIN_R, [c])) continue;
      const v = cos * 1.5 - cd / 700 - sd / 1400 + (c.kind === 'Q' ? 0.15 : 0);
      if (v > best.v) { const need = Math.sqrt(2 * FRICTION * cd) * 1.3 / (cos * 1.4), sp = Math.sqrt(need * need + 2 * FRICTION * sd); best = { v, x, a: Math.atan2(gy - y, gx - x), p: clamp(sp / MAX_V, 0.25, 1) }; }
    }
  }
  if (best.v < 0) { // nothing direct: break up the nearest group
    const t = ds.filter((c) => c.on && want.includes(c.kind)).sort((a, b) => Math.hypot(a.x - W / 2, a.y - y) - Math.hypot(b.x - W / 2, b.y - y))[0];
    const spots = [270, 230, 310, 190, 350, 150, 390, 110, 430].filter((x) => ds.every((d) => !d.on || Math.hypot(d.x - x, d.y - y) > d.r + STRIKER_R + 1));
    best.x = spots[(rng() * Math.min(3, spots.length)) | 0] ?? W / 2; if (t) best.a = Math.atan2(t.y - y, t.x - best.x); best.p = 0.6 + rng() * 0.35;
  }
  return { x: best.x, angle: best.a + (rng() + rng() - 1) * error, power: best.p };
}

export default class RoyalStrike extends BaseGame {
  discs = rack(); striker = disc('S', W / 2, BASE_Y[0]); match = newMatch();
  phase: 'place' | 'roll' | 'think' = 'place';
  angle = -Math.PI / 2; power = 0; strikes = 0;
  private got: Pocketed[] = []; private think = 0; private plan: ReturnType<typeof planShot> | null = null; private roll = 0;
  private drag: 'slide' | 'aim' | null = null; charging = false; private chargeT = 0; private bg: HTMLCanvasElement | null = null;
  sinks: { x: number; y: number; k: Pocketed; t: number; p: number }[] = [];
  readonly two: boolean;
  /** One board that never empties: pocket any coin, and a miss costs a life. */
  readonly endless = this.opt.mode === 'endless'; private clock = 99;
  /** Seconds to take a strike. Free at first, then less and less. */
  private get limit() { return this.elapsed < 45 ? 99 : Math.max(3.2, 17 - heat(this.elapsed) * 5); }
  /** Length of the line that shows where a coin will go. */
  get guide() { return this.endless ? (heat(this.elapsed) > 1.6 ? 0 : heat(this.elapsed) > 0.8 ? 3 : 7) : this.opt.difficulty === 2 ? 3 : 7; }
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.showLives = this.endless; if (this.endless) this.lives = 5; this.two = o.mode === 'two'; this.setNote(); }
  private get human() { return this.two || this.match.turn === 0; }
  private setNote(m?: string) { const t = this.match.turn; this.note = m ?? (this.endless ? 'Any coin counts' : this.two ? `Player ${t + 1}, ${t ? 'black' : 'white'} coins` : t ? 'Opponent is aiming' : 'Your strike, white coins'); }
  get placeOk() { return this.discs.every((d) => !d.on || Math.hypot(d.x - this.striker.x, d.y - this.striker.y) > d.r + STRIKER_R + 0.5); }
  strike(power = this.power) {
    if (this.phase === 'roll' || !this.placeOk || power < 0.06) return false;
    this.striker.vx = Math.cos(this.angle) * power * MAX_V; this.striker.vy = Math.sin(this.angle) * power * MAX_V;
    this.phase = 'roll'; this.roll = 0; this.got = []; this.power = 0; this.charging = false; this.drag = null; this.strikes++; this.env.sfx('wood'); if (this.match.turn === 0) this.count('strikes'); return true;
  }
  private place(k: Pocketed) {
    const cx = W / 2, cy = (T + B) / 2;
    for (let r = 0; r < 200; r += 7) for (let i = 0; i < 12; i++) { const x = cx + Math.cos(i * 0.52) * r, y = cy + Math.sin(i * 0.52) * r; if ([...this.discs].every((d) => !d.on || Math.hypot(d.x - x, d.y - y) > COIN_R * 2 + 0.5)) { const d = this.discs.find((q) => !q.on && q.kind === k); if (d) { Object.assign(d, { on: true, x, y, vx: 0, vy: 0 }); this.parts.burst(x, y, 12, '#ffe0a0', 90, 0.5, 4); } return; } }
  }
  private settleEndless() {
    const n = this.got.filter((k) => k !== 'S').length, foul = this.got.includes('S'), queen = this.got.includes('Q');
    if (n) { this.bumpCombo(n); this.count('coins', n); let p = this.got.reduce((a, k) => a + (k === 'W' ? 50 : k === 'B' ? 30 : k === 'Q' ? 250 : 0), 0); p = Math.round(p * (1 + Math.min(16, this.combo - 1) * 0.125)); this.score += p; this.float(W / 2, 540, `+${p}`, '#ffd98a', 26); if (queen) { this.count('queens'); this.float(W / 2, 500, 'Queen', '#ff6b7d', 28); this.env.sfx('big'); } }
    if (foul || !n) { this.lives--; this.combo = 0; if (foul) { this.count('fouls'); this.env.sfx('foul'); } else this.env.sfx('hurt'); if (this.lives <= 0) return this.finish(false); this.float(W / 2, 330, foul ? 'Striker lost' : 'Missed', '#fff3d6', 22); }
    else if (this.lives < 5 && this.combo > heat(this.elapsed)) { this.lives++; this.float(W / 2, 330, 'Life back', '#fff3d6', 22); }
    if (this.discs.filter((d) => d.on).length <= 7) { for (const d of this.discs) if (!d.on) this.place(d.kind); this.env.sfx('power'); }
    const on = (k: Pocketed) => this.discs.filter((d) => d.on && d.kind === k).length; this.match = { turn: 0, left: [on('W'), on('B')], queen: on('Q') ? 'board' : 0 }; this.next(); this.clock = this.limit;
  }
  private settle() {
    if (this.endless) return this.settleEndless();
    const me = this.match.turn, r = resolveStrike(this.match, this.got); this.match = r.state; r.back.forEach((k) => k !== 'S' && this.place(k));
    const mul = [0.8, 1, 1.4][this.opt.difficulty];
    if (me === 0) {
      if (r.own) { this.bumpCombo(r.own); this.count('coins', r.own); const p = Math.round(50 * r.own * mul * (1 + (this.combo - r.own) * 0.25)); this.score += p; this.float(W / 2, 540, `+${p}`, '#ffd98a', 26); } else if (!r.again) this.combo = 0;
      if (r.covered) { const p = Math.round(250 * mul); this.score += p; this.count('queens'); this.float(W / 2, 500, `Queen +${p}`, '#ff6b7d', 28); this.env.sfx('big'); }
      if (r.foul) { this.score = Math.max(0, this.score - 25); this.count('fouls'); }
    }
    if (r.foul) { this.env.sfx('foul'); this.say('Foul', r.foul, 1.6); } else if (r.msg) this.float(W / 2, 330, r.msg, '#fff3d6', 20);
    if (r.winner !== null) {
      if (r.winner === 0) { const p = Math.round((600 + this.match.left[1] * 60) * mul); this.score += p; if (!this.two) this.count('wins'); this.say(this.two ? 'Player 1 wins' : 'Board won', `+${p}`, 3); } else this.say(this.two ? 'Player 2 wins' : 'Opponent wins the board', '', 3);
      for (const [x, y] of POCKETS) this.parts.burst(x, y, 40, '#ffd98a', 360, 1.2, 6); this.finish(this.two || r.winner === 0); return;
    }
    this.next();
  }
  private next() {
    const t = this.match.turn; Object.assign(this.striker, { on: true, vx: 0, vy: 0, x: W / 2, y: BASE_Y[t] }); this.angle = t ? Math.PI / 2 : -Math.PI / 2; this.level = 1 + (18 - this.match.left[0] - this.match.left[1]) / 6 | 0;
    if (!this.placeOk) for (let x = 0; x < 160; x += 8) { this.striker.x = W / 2 + x; if (this.placeOk) break; this.striker.x = W / 2 - x; if (this.placeOk) break; }
    if (this.human) this.phase = 'place'; else { this.phase = 'think'; this.think = 0.9; this.plan = planShot(this.discs, this.match, this.env.rng, [0.075, 0.032, 0.01][this.opt.difficulty]); }
    this.setNote();
  }
  protected onAction(a: Action, d: boolean) {
    if (this.phase !== 'place') return;
    if (a === 'fire') { if (d) { this.charging = true; this.chargeT = 0; } else if (this.charging) { const p = this.power; this.charging = false; if (!this.strike(p)) this.power = 0; } }
  }
  protected onPointer(k: PointerKind, x: number, y: number) {
    if (this.phase !== 'place') return;
    const s = this.striker, t = this.match.turn, strip = t ? y < T - 34 : y > B + 34;
    if (k === 'down') { if (strip) this.drag = 'slide'; else if (Math.hypot(x - s.x, y - s.y) < 70) this.drag = 'aim'; else if (y > T && y < B) { this.angle = Math.atan2(y - s.y, x - s.x); } }
    if (this.drag === 'slide' && k !== 'up') s.x = clamp(x, LINE_L, LINE_R);
    if (this.drag === 'aim' && k === 'move') { const dx = s.x - x, dy = s.y - y, l = Math.hypot(dx, dy); this.power = clamp((l - 14) / 125, 0, 1); if (l > 14) this.angle = Math.atan2(dy, dx); }
    if (k === 'up') { if (this.drag === 'aim') { if (!this.strike()) this.power = 0; } this.drag = null; }
  }
  protected update(dt: number) {
    for (const s of this.sinks) s.t += dt; if (this.sinks.length && this.sinks[0].t > 0.5) this.sinks.shift();
    if (this.phase === 'place') {
      if (this.endless && this.limit < 99 && (this.clock = Math.min(this.clock, this.limit) - dt) <= 0) { if (!this.placeOk) for (let x = LINE_L; x <= LINE_R && !this.placeOk; x += 6) this.striker.x = x; this.strike(Math.max(0.55, this.power)); return; }
      const d = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0); if (d) this.striker.x = clamp(this.striker.x + d * 170 * dt, LINE_L, LINE_R);
      const r = (this.held.has('up') ? 1 : 0) - (this.held.has('down') ? 1 : 0); if (r) this.angle += r * 0.9 * dt;
      if (this.charging) { this.chargeT += dt; const p = (this.chargeT * 0.9) % 2; this.power = Math.max(0.07, p > 1 ? 2 - p : p); }
    } else if (this.phase === 'think') {
      this.think -= dt; const p = this.plan!, k = clamp(1 - this.think / 0.9, 0, 1); this.striker.x += (p.x - this.striker.x) * Math.min(1, dt * 9); this.angle = p.angle; this.power = p.power * k;
      if (this.think <= 0) { this.striker.x = p.x; this.phase = 'place'; if (!this.strike(p.power)) { this.angle = this.match.turn ? Math.PI / 2 : -Math.PI / 2; for (let x = LINE_L; x <= LINE_R && !this.placeOk; x += 6) this.striker.x = x; if (!this.strike(0.7)) this.got = []; } }
    } else {
      this.roll += dt; const all = [...this.discs, this.striker];
      const moving = stepDiscs(all, dt, { hit: (v, x, y) => { if (v > 50) this.env.sfx('wood'); if (v > 420) this.parts.burst(x, y, 4, '#ffe0a0', 120, 0.3, 3); }, wall: (v) => { if (v > 90) this.env.sfx('wall'); }, pocket: (d, p) => { this.got.push(d.kind); this.env.sfx('pocket'); this.sinks.push({ x: d.x, y: d.y, k: d.kind, t: 0, p }); this.parts.burst(POCKETS[p][0], POCKETS[p][1], 18, d.kind === 'S' ? '#ff6b7d' : '#ffd98a', 170, 0.7, 5); } });
      if (!moving || this.roll > 9) { for (const d of all) d.vx = d.vy = 0; this.settle(); }
    }
  }
  private backdrop() {
    if (this.bg) return this.bg; const s = document.createElement('canvas'); s.width = W * 2; s.height = H * 2; const c = s.getContext('2d')!; c.scale(2, 2);
    const g = c.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 480); g.addColorStop(0, '#5a2a1c'); g.addColorStop(1, '#1d0c14'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Jaali lattice behind the board
    c.strokeStyle = 'rgba(255,205,120,.13)'; c.lineWidth = 1.5; for (let y = 0; y < H + 40; y += 40) for (let x = 0; x < W + 40; x += 40) { for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate((i * Math.PI) / 4); c.beginPath(); c.ellipse(0, 0, 18, 7, 0, 0, 7); c.stroke(); c.restore(); } }
    const f = c.createLinearGradient(0, T, W, B); f.addColorStop(0, '#6b3216'); f.addColorStop(0.5, '#8a4520'); f.addColorStop(1, '#4e2210'); c.fillStyle = f; c.beginPath(); c.roundRect(4, T - 30, W - 8, B - T + 60, 10); c.fill(); c.strokeStyle = '#d9a441'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(30,10,0,${0.05 + (i % 4) * 0.03})`; c.beginPath(); c.moveTo(6, T - 26 + i * 9); c.bezierCurveTo(180, T - 34 + i * 9, 360, T - 16 + i * 9, W - 6, T - 26 + i * 9); c.stroke(); }
    const p = c.createRadialGradient(W / 2, 330, 40, W / 2, 360, 360); p.addColorStop(0, '#f3d49b'); p.addColorStop(1, '#d39d5a'); c.fillStyle = p; c.fillRect(L, T, R - L, B - T);
    c.save(); c.beginPath(); c.rect(L, T, R - L, B - T); c.clip(); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(140,80,30,${0.04 + (i % 5) * 0.018})`; c.lineWidth = 1; c.beginPath(); c.moveTo(L, T + i * 5.4); c.bezierCurveTo(200, T + i * 5.4 + Math.sin(i) * 7, 340, T + i * 5.4 - Math.cos(i) * 7, R, T + i * 5.4); c.stroke(); } c.restore();
    c.strokeStyle = '#2a0f0a'; c.lineWidth = 3; c.strokeRect(L, T, R - L, B - T);
    const cx = W / 2, cy = (T + B) / 2; const ink = '#4a1810', red = '#a8262c';
    for (let q = 0; q < 4; q++) { c.save(); c.translate(cx, cy); c.rotate((q * Math.PI) / 2); c.strokeStyle = ink; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-160, 158); c.lineTo(160, 158); c.moveTo(-160, 184); c.lineTo(160, 184); c.stroke(); for (const x of [-160, 160]) { c.fillStyle = red; c.beginPath(); c.arc(x, 171, 12, 0, 7); c.fill(); c.strokeStyle = ink; c.stroke(); c.strokeStyle = '#f3d49b'; c.beginPath(); c.arc(x, 171, 7.5, 0, 7); c.stroke(); }
      c.strokeStyle = ink; c.beginPath(); c.moveTo(195, 195); c.lineTo(96, 96); c.stroke(); c.beginPath(); c.arc(88, 88, 13, -Math.PI * 0.55, Math.PI * 1.05); c.stroke(); c.restore(); }
    c.strokeStyle = ink; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 70, 0, 7); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, 64, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) { c.save(); c.translate(cx, cy); c.rotate((i * Math.PI) / 4); c.fillStyle = i % 2 ? red : ink; c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(13, -34, 0, -14); c.quadraticCurveTo(-13, -34, 0, -60); c.fill(); c.restore(); }
    for (const [x, y] of POCKETS) { c.fillStyle = '#d9a441'; c.beginPath(); c.arc(x, y, POCKET_R + 3, 0, 7); c.fill(); const k = c.createRadialGradient(x, y + 3, 2, x, y, POCKET_R); k.addColorStop(0, '#000'); k.addColorStop(1, '#2b130c'); c.fillStyle = k; c.beginPath(); c.arc(x, y, POCKET_R, 0, 7); c.fill(); }
    return (this.bg = s);
  }
  private coin(c: CanvasRenderingContext2D, k: Pocketed, x: number, y: number, r: number) {
    const [a, b, e] = { W: ['#fff8e6', '#e8d5ac', '#a48a56'], B: ['#4a3a38', '#221614', '#0c0605'], Q: ['#ff5964', '#b3121f', '#5e0710'], S: ['#fffdf5', '#d8c9ff', '#6c4bd1'] }[k];
    c.fillStyle = 'rgba(40,15,5,.35)'; c.beginPath(); c.arc(x + 2, y + 3, r, 0, 7); c.fill();
    c.fillStyle = b; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = e; c.lineWidth = 1.4; c.stroke(); c.strokeStyle = a; c.lineWidth = r * 0.16; c.beginPath(); c.arc(x, y, r * 0.64, 0, 7); c.stroke();
    c.fillStyle = k === 'S' ? '#6c4bd1' : a; if (k === 'B') { c.fillRect(x - r * 0.28, y - r * 0.09, r * 0.56, r * 0.18); } else if (k === 'Q') { c.beginPath(); c.moveTo(x - r * 0.35, y + r * 0.25); c.lineTo(x - r * 0.4, y - r * 0.2); c.lineTo(x - r * 0.15, y); c.lineTo(x, y - r * 0.35); c.lineTo(x + r * 0.15, y); c.lineTo(x + r * 0.4, y - r * 0.2); c.lineTo(x + r * 0.35, y + r * 0.25); c.fill(); } else { c.beginPath(); c.arc(x, y, r * 0.25, 0, 7); c.fill(); }
  }
  protected extras(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, f: string) {
    if (this.endless && this.phase === 'place' && this.clock < 5.95 && !this.over) { const [x, y] = P(W / 2, T - 48); c.fillStyle = this.clock < 3 ? '#ff8a7a' : '#ffe0a0'; c.font = `${Math.round(34 * k)}px ${f}`; c.fillText(String(Math.ceil(this.clock)), x, y); }
    if (this.match.queen !== 'pending') return; const [x, y] = P(W / 2, T - 48); c.fillStyle = '#ffe0a0'; c.font = `${Math.round(22 * k)}px ${f}`; c.fillText('Cover the queen', x, y);
  }
  protected paint(c: CanvasRenderingContext2D) {
    c.fillStyle = '#1d0c14'; c.fillRect(-20, -20, W + 40, H + 40); c.drawImage(this.backdrop(), 0, 0, W, H);
    for (const d of this.discs) if (d.on) this.coin(c, d.kind, d.x, d.y, d.r);
    for (const s of this.sinks) { const k = Math.min(1, s.t / 0.35), [px, py] = POCKETS[s.p]; c.globalAlpha = 1 - k; this.coin(c, s.k, s.x + (px - s.x) * k, s.y + (py - s.y) * k, (s.k === 'S' ? STRIKER_R : COIN_R) * (1 - k * 0.6)); c.globalAlpha = 0.8 * (1 - k); c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, POCKET_R + k * 26, 0, 7); c.stroke(); c.globalAlpha = 1; }
    const s = this.striker, t = this.match.turn;
    if (s.on) {
      this.coin(c, 'S', s.x, s.y, STRIKER_R);
      if (this.phase !== 'roll' && !this.over) {
        const ux = Math.cos(this.angle), uy = Math.sin(this.angle); let len = 700, hit: Disc | null = null;
        for (const d of this.discs) if (d.on) { const ex = d.x - s.x, ey = d.y - s.y, al = ex * ux + ey * uy, pe = Math.abs(ex * uy - ey * ux), rr = d.r + STRIKER_R; if (al > 0 && pe < rr) { const q = al - Math.sqrt(rr * rr - pe * pe); if (q < len) { len = q; hit = d; } } }
        for (const [lim, v, p] of [[R - STRIKER_R, ux, s.x], [B - STRIKER_R, uy, s.y]] as const) if (v > 0) len = Math.min(len, Math.max(0, (lim - p) / v)); for (const [lim, v, p] of [[L + STRIKER_R, ux, s.x], [T + STRIKER_R, uy, s.y]] as const) if (v < 0) len = Math.min(len, Math.max(0, (lim - p) / v));
        if (this.human || this.opt.difficulty < 2) { c.setLineDash([7, 7]); c.strokeStyle = 'rgba(60,15,80,.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(s.x + ux * 18, s.y + uy * 18); c.lineTo(s.x + ux * len, s.y + uy * len); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(s.x + ux * len, s.y + uy * len, STRIKER_R, 0, 7); c.stroke();
          if (hit && this.human) { const gx = s.x + ux * len, gy = s.y + uy * len, d = Math.hypot(hit.x - gx, hit.y - gy) || 1; c.strokeStyle = 'rgba(168,38,44,.9)'; c.beginPath(); c.moveTo(hit.x, hit.y); const k = this.opt.difficulty === 2 ? 26 : 60; c.lineTo(hit.x + ((hit.x - gx) / d) * k, hit.y + ((hit.y - gy) / d) * k); c.stroke(); } }
        if (!this.placeOk) { c.strokeStyle = '#d8000c'; c.lineWidth = 4; c.beginPath(); c.moveTo(s.x - 10, s.y - 10); c.lineTo(s.x + 10, s.y + 10); c.moveTo(s.x + 10, s.y - 10); c.lineTo(s.x - 10, s.y + 10); c.stroke(); }
        if (this.power > 0) { const col = this.power > 0.8 ? '#e0322f' : this.power > 0.45 ? '#d98a00' : '#1f8f5f'; c.strokeStyle = 'rgba(40,10,10,.4)'; c.lineWidth = 7; c.beginPath(); c.arc(s.x, s.y, 25, 0, 7); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(s.x, s.y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.power); c.stroke(); }
      }
    }
    // Position strip
    if (this.human && this.phase === 'place' && !this.over) { const y = t ? 60 : 660; c.strokeStyle = 'rgba(255,217,138,.6)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(LINE_L, y); c.lineTo(LINE_R, y); c.stroke(); this.coin(c, 'S', s.x, y, 17); c.fillStyle = '#ffe9c4'; c.font = '14px "Sora Variable"'; c.textAlign = 'center'; c.fillText(this.placeOk ? 'Slide. Pull back. Shoot.' : 'Move off the coin', W / 2, y + (t ? -30 : 42)); }
    const row = (k: Pocketed, n: number, x: number, dir: number, y: number) => { for (let i = 0; i < n; i++) this.coin(c, k, x + dir * i * 13, y, 6.5); };
    if (!(this.human && t === 1 && this.phase === 'place')) { c.font = '15px "Sora Variable"'; c.fillStyle = '#ffe9c4'; c.textAlign = 'left'; c.fillText(this.two ? 'Player 1' : 'You', 24, 40); row('W', 9 - this.match.left[0], 32, 1, 62); c.textAlign = 'right'; c.fillText(this.two ? 'Player 2' : 'Opponent', W - 24, 40); row('B', 9 - this.match.left[1], W - 32, -1, 62); c.textAlign = 'center'; const q = this.match.queen; if (q !== 'board') this.coin(c, 'Q', q === 'pending' ? W / 2 : q === 0 ? 170 : W - 170, 60, 9); if (q === 'pending') { c.fillText('Cover the queen', W / 2, 40); } }
  }
}
