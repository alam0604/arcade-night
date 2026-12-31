import { BaseGame, W, H, glow, heat, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { circleRect, clamp } from '../engine/collision';
import { drawPickup } from './sprites';

export const BC = 12, BW = 42, BH = 22, OX = (W - BC * BW) / 2, OY = 84;
/** 1 to 3: hits needed. s: steel. b: bomb. ?: always drops a power-up. */
export const LEVELS: { name: string; rows: string[] }[] = [
  { name: 'First light', rows: ['....1111....', '...111111...', '..11?11?11..', '.1111111111.', '222222222222'] },
  { name: 'Prism', rows: ['.....33.....', '....2222....', '...22b?22...', '..11111111..', '.1111111111.', '111?1111?111'] },
  { name: 'Skyline', rows: ['.3...3...3..', '.3.2.3.2.3.2', '.3.2.3.2.3.2', '12?2123212?2', '121212121212', '1b12121212b1'] },
  { name: 'Diner sign', rows: ['s1111111111s', '1..........1', '1.33?33?33.1', '1.3b3333b3.1', '1.33333333.1', '1..........1', 's1111??1111s'] },
  { name: 'Route', rows: ['2222........', '.2222.......', '..2222..bb..', '...2222.....', '....2222....', '.??..2222...', '......2222..', '.......2222.', '........2222'] },
  { name: 'Cassette', rows: ['333333333333', '3..........3', '3.22....22.3', '3.2?2112?2.3', '3.22....22.3', '3..........3', '33s111111s33', '..1b1111b1..'] },
  { name: 'Broken glass', rows: ['1.2.3.s.3.2.', '.1.2.3.3.2.1', '2.b.2.?.2.b.', '.3.2.1.1.2.3', 's.3.2.1.2.3.', '.2.?.3.3.?.2'] },
  { name: 'Full spectrum', rows: ['333333333333', 's2b2222222bs', '222222222222', '?1111ss1111?', '111111111111', '1b11111111b1', '11?111111?11'] },
];
export type BrickKind = 1 | 2 | 3 | 's' | 'b' | '?';
export interface Brick { x: number; y: number; hp: number; max: number; kind: BrickKind; row: number; flash: number }
export function buildLevel(i: number): Brick[] {
  const out: Brick[] = []; LEVELS[i % LEVELS.length].rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; const kind = (ch === 's' || ch === 'b' || ch === '?' ? ch : +ch) as BrickKind, hp = kind === 's' ? Infinity : typeof kind === 'number' ? kind : 1; out.push({ x: OX + x * BW, y: OY + y * BH, hp, max: hp, kind, row: y, flash: 0 }); })); return out;
}
/** Rows of the endless wall: the patterns of all eight walls, one after another, without gaps or steel. */
const BELT = LEVELS.flatMap((l) => [...l.rows].reverse()).map((r) => r.replace(/s/g, '2')).filter((r) => r.replace(/\./g, '').length > 3);
export const beltRow = (i: number, y: number, h = 1): Brick[] => [...BELT[i % BELT.length]].flatMap((ch, x) => { if (ch === '.') return []; const kind = (ch === 'b' || ch === '?' ? ch : +ch) as BrickKind, hp = typeof kind === 'number' ? clamp(kind - 1 + Math.floor(h), 1, 3) : 1; return [{ x: OX + x * BW, y, hp, max: hp, kind, row: i, flash: 0 }]; });
/** The endless wall takes a life when it comes down to here. */
export const FLOOR = H - 120;
export const paddleBounce = (offset: number, speed: number) => { const a = clamp(offset, -1, 1) * 1.08; return { vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed }; };
export const chainMult = (combo: number) => 1 + Math.min(9, Math.floor(combo / 4));
type Power = 'M' | 'E' | 'L' | 'S' | 'P' | '+';
const PC: Record<Power, [string, string]> = { M: ['#ff3d9a', 'Multiball'], E: ['#2be8a0', 'Wide paddle'], L: ['#ff6b4a', 'Laser'], S: ['#3df0ff', 'Slow ball'], P: ['#ffd23d', 'Piercing ball'], '+': ['#ffffff', 'Extra life'] };
interface Ball { x: number; y: number; vx: number; vy: number; stuck: boolean; on: boolean; trail: number[] }
const hue = (r: number) => `hsl(${(330 + r * 38) % 360} 95% 64%)`;
const RB = 7;

export default class PrismBreaker extends BaseGame {
  px = W / 2; pw = 88; bricks: Brick[] = buildLevel(0); balls: Ball[] = []; stage = 0;
  drops: { x: number; y: number; k: Power; on: boolean }[] = Array.from({ length: 8 }, () => ({ x: 0, y: 0, k: 'M' as Power, on: false }));
  bolts = Array.from({ length: 24 }, () => ({ x: 0, y: 0, on: false }));
  wide = 0; laser = 0; pierce = 0; slow = 0; boost = 0;
  private target: number | null = null; private boltT = 0; stall = 0;
  /** One wall that never stops coming down. */
  readonly endless = this.opt.mode === 'endless'; rows = 0; private edge = 0;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = [5, 3, 2][o.difficulty]; this.serve(); if (this.endless) { this.bricks = []; for (; this.rows < 7; this.rows++) this.bricks.push(...beltRow(this.rows, OY + (6 - this.rows) * BH, 0)); this.edge = OY; } this.say(this.endless ? 'Hold the wall back' : LEVELS[0].name, 'Press fire or tap to launch', 1.6); }
  get speed() { return Math.min(this.endless ? 880 : 760, (this.endless ? 360 + heat(this.elapsed) * 105 + this.boost * 0.5 : [370, 440, 520][this.opt.difficulty] + this.stage * 16 + this.boost) * (this.slow > 0 ? 0.68 : 1)); }
  private serve() { this.balls = [{ x: this.px, y: H - 70, vx: 0, vy: 0, stuck: true, on: true, trail: [] }]; }
  launch() { for (const b of this.balls) if (b.stuck) { b.stuck = false; Object.assign(b, paddleBounce(0.25 * (this.env.rng() < 0.5 ? -1 : 1), this.speed)); this.env.sfx('bounce'); } }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'fire' || a === 'up') this.launch(); if (a === 'left' || a === 'right') this.target = null; }
  protected onPointer(k: PointerKind, x: number) { if (k !== 'up') this.target = x; if (k === 'up') { this.launch(); this.held.delete('fire'); } else if (k === 'down') this.held.add('fire'); }
  hit(b: Brick, dmg = 1) {
    if (b.hp <= 0) return; b.flash = 0.1;
    if (b.kind === 's') { this.env.sfx('wall'); return; }
    b.hp -= dmg; const cx = b.x + BW / 2, cy = b.y + BH / 2;
    if (b.hp > 0) { this.score += 5; this.env.sfx('bounce'); this.parts.burst(cx, cy, 4, '#fff', 120, 0.3, 3); return; }
    b.hp = 0; this.stall = 0; this.bumpCombo(); this.count('bricks'); const m = chainMult(this.combo), p = 10 * (b.max || 1) * m; this.score += p; this.env.sfx('brick');
    if (m > 1) this.float(cx, cy, `${p}  x${m}`, hue(b.row), 17); this.parts.burst(cx, cy, 13, hue(b.row), 230, 0.8, 7, 420);
    if (b.kind === 'b') { this.shake = 12; this.env.sfx('boom'); this.count('bombs'); this.parts.burst(cx, cy, 34, '#ffb03d', 380, 0.7, 7); for (const o of this.bricks) if (o.hp > 0 && o.kind !== 's' && Math.abs(o.x - b.x) <= BW * 1.1 && Math.abs(o.y - b.y) <= BH * 1.1) this.hit(o, 3); }
    if (b.kind === '?' || this.env.rng() < 0.07) { const d = this.drops.find((q) => !q.on); if (d) Object.assign(d, { x: cx, y: cy, on: true, k: (['M', 'E', 'L', 'S', 'P', 'M', 'E', 'L', '+'] as Power[])[(this.env.rng() * 9) | 0] }); }
  }
  power(k: Power) {
    this.env.sfx('power'); this.count('powers'); this.float(this.px, H - 90, PC[k][1], PC[k][0], 20);
    if (k === 'M') { const src = this.balls.filter((b) => b.on && !b.stuck).slice(0, 4); for (const b of src) for (const t of [-0.4, 0.4]) { const c = Math.cos(t), s = Math.sin(t); if (this.balls.length < 14) this.balls.push({ x: b.x, y: b.y, vx: b.vx * c - b.vy * s, vy: b.vx * s + b.vy * c, stuck: false, on: true, trail: [] }); } this.stats.balls = Math.max(this.stats.balls ?? 0, this.balls.length); }
    else if (k === 'E') this.wide = 14; else if (k === 'L') this.laser = 9; else if (k === 'S') this.slow = 9; else if (k === 'P') this.pierce = 6; else this.lives++;
  }
  private moveBall(b: Ball, dt: number) {
    const sp = this.speed, cur = Math.hypot(b.vx, b.vy) || 1; b.vx *= sp / cur; b.vy *= sp / cur;
    if (Math.abs(b.vy) < sp * 0.16) b.vy = (b.vy < 0 ? -1 : 1) * sp * 0.2; // never a flat, endless bounce
    const n = Math.ceil((sp * dt) / 4), h = dt / n;
    for (let k = 0; k < n; k++) {
      b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < RB + 8) { b.x = RB + 8; b.vx = Math.abs(b.vx); this.env.sfx('bounce'); } if (b.x > W - RB - 8) { b.x = W - RB - 8; b.vx = -Math.abs(b.vx); this.env.sfx('bounce'); } if (b.y < RB + 44) { b.y = RB + 44; b.vy = Math.abs(b.vy); this.env.sfx('bounce'); }
      if (b.vy > 0 && b.y > H - 66 && b.y < H - 40 && Math.abs(b.x - this.px) < this.pw / 2 + RB) { Object.assign(b, paddleBounce((b.x - this.px) / (this.pw / 2), sp)); b.y = H - 66; this.combo = 0; this.boost = Math.min(200, this.boost + 5); this.env.sfx('bounce'); this.parts.burst(b.x, b.y, 5, '#3df0ff', 120, 0.3, 4); }
      if (b.y > H + 20) { b.on = false; return; }
      if (b.y > OY - 12 && b.y < (this.endless ? H - 70 : OY + BH * 11)) for (const r of this.bricks) { if (r.hp <= 0) continue; const c = circleRect(b.x, b.y, RB, r.x, r.y, BW, BH); if (!c) continue; const steel = r.kind === 's'; this.hit(r, this.pierce > 0 ? 3 : 1); if (this.pierce > 0 && !steel) continue; b.x += c.nx * c.depth; b.y += c.ny * c.depth; const d = b.vx * c.nx + b.vy * c.ny; if (d < 0) { b.vx -= 2 * d * c.nx; b.vy -= 2 * d * c.ny; } break; }
    }
  }
  /** Lowers the wall, faster over time, and hurries when little of it is left. */
  private descend(dt: number) {
    if (this.balls.some((b) => b.stuck)) return; let low = 0; for (const b of this.bricks) if (b.hp > 0) low = Math.max(low, b.y + BH);
    const d = (low < OY + BH * 4 ? 46 : Math.min(26, 2 + heat(this.elapsed) * 5) * (this.slow > 0 ? 0.4 : 1)) * dt; for (const b of this.bricks) b.y += d; this.edge += d;
    while (this.edge >= OY + BH) { this.edge -= BH; this.bricks.push(...beltRow(this.rows++, this.edge, heat(this.elapsed))); }
    if (low + d > FLOOR) { this.env.sfx('boom'); for (const b of this.bricks) if (b.hp > 0 && b.y > FLOOR - BH * 7) { b.hp = 0; this.parts.burst(b.x + BW / 2, b.y + BH / 2, 5, hue(b.row), 260, 0.7, 6); } this.lose('The wall came down'); }
    this.bricks = this.bricks.filter((b) => b.hp > 0);
  }
  private lose(why = '') { this.lives--; this.combo = 0; this.boost = 0; this.wide = this.laser = this.pierce = this.slow = 0; this.shake = 12; this.env.sfx('hurt'); if (this.lives <= 0) return this.finish(false); if (why) this.say(why, '', 1.4); this.serve(); }
  protected update(dt: number) {
    if (this.endless) { this.descend(dt); if (this.over) return; }
    for (const k of ['wide', 'laser', 'pierce', 'slow'] as const) this[k] = Math.max(0, this[k] - dt);
    this.pw += ((this.wide > 0 ? 140 : this.endless ? Math.max(58, 106 - heat(this.elapsed) * 15) : [104, 88, 74][this.opt.difficulty]) - this.pw) * Math.min(1, dt * 8);
    const d = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0); if (d) this.px += d * 560 * dt; else if (this.target !== null) this.px += clamp(this.target - this.px, -1500 * dt, 1500 * dt);
    this.px = clamp(this.px, this.pw / 2 + 8, W - this.pw / 2 - 8);
    for (const b of this.balls) if (b.stuck) { b.x = this.px; b.y = H - 68; } else if (b.on) this.moveBall(b, dt);
    this.balls = this.balls.filter((b) => b.on);
    this.boltT -= dt; if (this.laser > 0 && this.boltT <= 0) { this.boltT = 0.28; for (const s of [-1, 1]) { const q = this.bolts.find((z) => !z.on); if (q) { q.on = true; q.x = this.px + s * (this.pw / 2 - 6); q.y = H - 60; } } this.env.sfx('shoot'); }
    for (const q of this.bolts) if (q.on) { q.y -= 700 * dt; if (q.y < 44) q.on = false; else for (const r of this.bricks) if (r.hp > 0 && q.x > r.x && q.x < r.x + BW && q.y > r.y && q.y < r.y + BH) { this.hit(r); q.on = false; break; } }
    for (const p of this.drops) if (p.on) { p.y += 150 * dt; if (p.y > H + 20) p.on = false; else if (Math.abs(p.y - (H - 54)) < 20 && Math.abs(p.x - this.px) < this.pw / 2 + 14) { p.on = false; this.power(p.k); } }
    for (const r of this.bricks) r.flash -= dt;
    // Anti-stall: after 25 s without a break, clear the way by dropping a piercing pickup.
    if (!this.balls.some((b) => b.stuck) && (this.stall += dt) > 25) { this.stall = 0; const p = this.drops.find((q) => !q.on); if (p) Object.assign(p, { on: true, x: this.px, y: 300, k: 'P' }); }
    if (!this.balls.length) { this.lose(); if (this.over) return; }
    if (this.endless) { this.note = ''; return; }
    if (!this.bricks.some((b) => b.hp > 0 && b.kind !== 's')) {
      this.stage++; this.level = this.stage + 1; this.count('levels'); this.score += 250 * this.stage; this.env.sfx('big'); for (let i = 0; i < 6; i++) this.parts.burst(80 + i * 76, 240, 16, hue(i), 300, 1, 7);
      this.bricks = buildLevel(this.stage); for (const q of this.drops) q.on = false; this.boost = 0; this.serve(); this.say(LEVELS[this.stage % LEVELS.length].name, `Level ${this.stage + 1}`, 1.6);
    }
    this.note = LEVELS[this.stage % LEVELS.length].name;
  }
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#140a33'); g.addColorStop(0.62, '#4a1259'); g.addColorStop(0.64, '#0d0a2b'); g.addColorStop(1, '#0a0824'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // Striped sun over a moving floor grid
    const hy = H * 0.63; c.save(); c.beginPath(); c.rect(0, 0, W, hy); c.clip(); const s = c.createLinearGradient(0, hy - 150, 0, hy); s.addColorStop(0, '#ffb03d'); s.addColorStop(1, '#ff3d9a'); c.globalAlpha = 0.42; c.fillStyle = s; c.beginPath(); c.arc(W / 2, hy, 150, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = '#4a1259'; for (let i = 0; i < 6; i++) c.fillRect(100, hy - 12 - i * 21, 340, 9 - i); c.restore();
    c.strokeStyle = 'rgba(255,61,154,.28)'; c.lineWidth = 1.5; c.beginPath(); for (let i = -9; i <= 9; i++) { c.moveTo(W / 2 + i * 16, hy); c.lineTo(W / 2 + i * 90, H); } const off = this.env.reduced ? 0 : (this.elapsed * 0.25) % 1; for (let i = 0; i < 9; i++) { const k = (i + off) / 9, y = hy + (H - hy) * k * k; c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.strokeStyle = '#8b5cff'; c.lineWidth = 4; c.beginPath(); c.moveTo(6, H); c.lineTo(6, 42); c.lineTo(W - 6, 42); c.lineTo(W - 6, H); c.stroke();
    for (const b of this.bricks) {
      if (b.hp <= 0) continue; const x = b.x + 1.5, y = b.y + 1.5, w = BW - 3, h = BH - 3;
      const col = b.kind === 's' ? '#8f95b8' : b.kind === 'b' ? '#ff7a2f' : b.kind === '?' ? '#fff0b8' : hue(b.row);
      c.fillStyle = b.flash > 0 ? '#fff' : col; c.globalAlpha = b.kind === 's' ? 1 : 0.55 + 0.45 * (b.hp / b.max); c.fillRect(x, y, w, h); c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - 7, y + 5); c.lineTo(x + 7, y + 5); c.fill(); c.fillStyle = 'rgba(20,0,50,.3)'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w - 7, y + h - 5); c.lineTo(x + 7, y + h - 5); c.fill();
      c.fillStyle = 'rgba(18,5,45,.85)'; if (b.kind === 's') { for (const k of [6, w - 9]) c.fillRect(x + k, y + 8, 3, 3); } else if (b.kind === 'b') { c.beginPath(); c.arc(x + w / 2, y + h / 2, 5, 0, 7); c.fill(); } else if (b.kind === '?') { c.font = '14px Bungee'; c.textAlign = 'center'; c.fillText('?', x + w / 2, y + 15); } else if (b.hp > 1) for (let i = 0; i < b.hp; i++) c.fillRect(x + w / 2 - b.hp * 4 + i * 8 + 1, y + 7, 5, 5);
    }
    for (const p of this.drops) if (p.on) drawPickup(c, p.x, p.y, p.k, PC[p.k][0]);
    c.fillStyle = '#ffd2c4'; for (const q of this.bolts) if (q.on) { glow(c, q.x, q.y, 14, '#ff6b4a'); c.fillRect(q.x - 2, q.y - 9, 4, 18); }
    for (const b of this.balls) { if (!b.stuck) { b.trail.push(b.x, b.y); if (b.trail.length > 20) b.trail.splice(0, 2); for (let i = 0; i < b.trail.length; i += 2) { c.globalAlpha = i / 40; c.fillStyle = hue(i / 3); const r = (RB * i) / 20; c.fillRect(b.trail[i] - r, b.trail[i + 1] - r, r * 2, r * 2); } c.globalAlpha = 1; } glow(c, b.x, b.y, 24, this.pierce > 0 ? '#ffd23d' : '#3df0ff', 0.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, RB, 0, 7); c.fill(); }
    const l = this.px - this.pw / 2; glow(c, this.px, H - 50, this.pw * 0.7, '#3df0ff', 0.35); const pg = c.createLinearGradient(l, 0, l + this.pw, 0); pg.addColorStop(0, '#ff3d9a'); pg.addColorStop(0.5, '#e8fbff'); pg.addColorStop(1, '#3df0ff'); c.fillStyle = pg; c.fillRect(l + 4, H - 58, this.pw - 8, 14); c.fillRect(l, H - 55, this.pw, 8);
    if (this.laser > 0) { c.fillStyle = '#ff6b4a'; c.fillRect(l + 3, H - 66, 6, 10); c.fillRect(l + this.pw - 9, H - 66, 6, 10); }
  }
}
