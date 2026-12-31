import { BaseGame, W, H, glow, heat, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';

export const GW = 18, GH = 24, CELL = 30;
export type Dir = 0 | 1 | 2 | 3; // up right down left
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export interface Pt { x: number; y: number }
export const wrap = (p: Pt): Pt => ({ x: (p.x + GW) % GW, y: (p.y + GH) % GH });
export const isReverse = (a: Dir, b: Dir) => (a + 2) % 4 === b;
export const comboBonus = (combo: number) => Math.min(8, 1 + Math.floor(combo / 3));

export interface Arena { id: string; name: string; hue: [string, string]; walls: (x: number, y: number) => boolean; edge: boolean }
export const ARENAS: Arena[] = [
  { id: 'lagoon', name: 'Sunlit Meadow', hue: ['#04211f', '#06363a'], edge: false, walls: () => false },
  { id: 'reef', name: 'Stone Circles', hue: ['#0a1c33', '#0d3a3a'], edge: false, walls: (x, y) => (x === 4 || x === 13) && ((y > 3 && y < 9) || (y > 14 && y < 20)) },
  { id: 'gate', name: 'Moon Gates', hue: ['#160f38', '#113a44'], edge: true, walls: (x, y) => (y === 8 || y === 15) && x > 3 && x < 14 && x !== 8 && x !== 9 },
  { id: 'abyss', name: 'Deep Hollow', hue: ['#060b1c', '#0b2a38'], edge: true, walls: (x, y) => (Math.abs(x - 8.5) === 4.5 && Math.abs(y - 11.5) > 3 && Math.abs(y - 11.5) < 8) || (Math.abs(y - 11.5) === 0.5 && (x < 3 || x > 14)) },
];
type Item = { x: number; y: number; kind: 'orb' | 'gold' | 'ghost' | 'slow' | 'magnet'; ttl: number };
interface Jelly { x: number; y: number; px: number; py: number; d: Dir; t: number }
const ITEM: Record<Item['kind'], [string, string]> = { orb: ['#2be8a0', ''], gold: ['#ffd23d', '5'], ghost: ['#b48cff', 'G'], slow: ['#3df0ff', 'S'], magnet: ['#ff3d9a', 'M'] };

export default class Serpent extends BaseGame {
  body: Pt[] = []; prev: Pt[] = []; dir: Dir = 0; turns: Dir[] = []; grow = 0;
  arena = 0; items: Item[] = []; jellies: Jelly[] = [];
  ghost = 0; slow = 0; magnet = 0; energy = 1;
  t = 0; comboT = 0; private eaten = 0; private itemT = 6; private jellyT = 12; inv = 0; private origin: Pt | null = null; private bg: HTMLCanvasElement | null = null; private bgId = -1;

  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = o.mode === 'survival' ? 1 : 3; this.reset(); this.spawn('orb'); if (o.mode === 'survival') { this.addJelly(); this.addJelly(); } }
  get walls() { return ARENAS[this.arena]; }
  get speed() { const s = this.opt.mode === 'endless' ? Math.min(15, 5.6 + heat(this.elapsed) * 2.9) : [6, 7.5, 9.5][this.opt.difficulty] + Math.min(7, this.level * 0.55); return s * (this.held.has('fire') && this.energy > 0.02 ? 1.7 : 1) * (this.slow > 0 ? 0.6 : 1); }
  reset() { this.dir = 0; this.turns = []; this.body = Array.from({ length: 5 }, (_, i) => ({ x: 9, y: 18 + i > 23 ? 23 : 18 + i })); this.prev = this.body.map((p) => ({ ...p })); this.grow = 0; this.t = 0; }
  blocked(p: Pt) { return p.x < 0 || p.y < 0 || p.x >= GW || p.y >= GH || this.walls.walls(p.x, p.y); }
  private free(): Pt { for (let k = 0; k < 400; k++) { const p = { x: (this.env.rng() * GW) | 0, y: (this.env.rng() * GH) | 0 }; if (!this.blocked(p) && !this.body.some((b) => b.x === p.x && b.y === p.y) && !this.items.some((b) => b.x === p.x && b.y === p.y) && !this.jellies.some((b) => b.x === p.x && b.y === p.y)) return p; } return { x: 0, y: 0 }; }
  private spawn(kind: Item['kind']) { this.items.push({ ...this.free(), kind, ttl: kind === 'orb' ? Infinity : 8 }); }
  private addJelly() { let p = this.free(); for (let k = 0; k < 12 && Math.hypot(p.x - this.body[0].x, p.y - this.body[0].y) < 6; k++) p = this.free(); this.jellies.push({ ...p, px: p.x, py: p.y, d: ((this.env.rng() * 4) | 0) as Dir, t: 0 }); }
  steer(d: Dir) { const last = this.turns.length ? this.turns[this.turns.length - 1] : this.dir; if (d === last || isReverse(last, d) || this.turns.length > 2) return; this.turns.push(d); }
  protected onAction(a: Action, d: boolean) { if (!d) return; const i = ['up', 'right', 'down', 'left'].indexOf(a); if (i >= 0) this.steer(i as Dir); }
  protected onPointer(k: PointerKind, x: number, y: number) {
    if (k === 'down') this.origin = { x, y }; else if (k === 'up') this.origin = null;
    else if (this.origin) { const dx = x - this.origin.x, dy = y - this.origin.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 26) { this.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); this.origin = { x, y }; } }
  }
  private die() {
    if (this.inv > 0) return;
    this.env.sfx('hurt'); this.shake = 14; for (const b of this.body) this.parts.burst((b.x + 0.5) * CELL, (b.y + 0.5) * CELL, 5, '#2be8a0', 160, 0.8, 5);
    this.combo = 0; this.lives--;
    if (this.lives <= 0) return this.finish(false);
    this.reset(); this.inv = 1.6; this.say('Try again', `${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left`, 1);
  }
  private eat(it: Item) {
    const x = (it.x + 0.5) * CELL, y = (it.y + 0.5) * CELL, c = ITEM[it.kind][0];
    this.items.splice(this.items.indexOf(it), 1); this.parts.burst(x, y, 16, c, 200, 0.6, 5);
    if (it.kind === 'orb' || it.kind === 'gold') {
      this.bumpCombo(); this.comboT = 4; const m = comboBonus(this.combo), pts = (it.kind === 'gold' ? 50 : 10) * m * (this.held.has('fire') ? 2 : 1);
      this.score += pts; if (this.opt.mode !== 'endless' || this.body.length < 110) this.grow += it.kind === 'gold' ? 2 : 1; this.count('orbs'); if (it.kind === 'gold') this.count('gold'); this.energy = Math.min(1, this.energy + 0.25);
      this.float(x, y, m > 1 ? `+${pts}  x${m}` : `+${pts}`, c); this.env.sfx(it.kind === 'gold' ? 'coin' : 'eat');
      if (it.kind === 'orb') { this.spawn('orb'); this.eaten++; if (this.eaten % 7 === 0) this.levelUp(); }
    } else { this.env.sfx('power'); this.count('powers'); this.score += 20; this[it.kind] = 6; this.float(x, y, { ghost: 'Ghost: pass through', slow: 'Slow time', magnet: 'Orb magnet' }[it.kind], c); }
  }
  private levelUp() {
    // One meadow, never a new arena: only the pace and the hedgehogs grow, without a word about it.
    if (this.opt.mode === 'endless') { this.level++; return; }
    this.level++; this.score += 50 * this.level; this.env.sfx('clear');
    if (this.level % 3 === 1 && this.opt.mode !== 'survival') {
      this.arena = (this.arena + 1) % ARENAS.length; const len = this.body.length; this.jellies = []; this.reset(); this.grow = Math.max(0, len - 5); this.inv = 1.8; this.items = []; this.spawn('orb'); this.say(this.walls.name, this.walls.edge ? 'Mind the fence' : 'Edges wrap around'); this.count('arenas');
    } else this.float(W / 2, 80, `Level ${this.level}`, '#fff', 28);
    if (this.level > 1 && this.jellies.length < 5) this.addJelly();
  }
  private advance() {
    if (this.turns.length) this.dir = this.turns.shift()!;
    let h: Pt = { x: this.body[0].x + DX[this.dir], y: this.body[0].y + DY[this.dir] };
    if (!this.walls.edge) h = wrap(h);
    const phase = this.ghost > 0 || this.inv > 0;
    if (h.x < 0 || h.y < 0 || h.x >= GW || h.y >= GH) { if (!phase) return this.die(); h = wrap(h); }
    if (!phase && this.walls.walls(h.x, h.y)) return this.die();
    const tail = this.grow > 0 ? this.body.length : this.body.length - 1;
    if (!phase) for (let i = 0; i < tail; i++) if (this.body[i].x === h.x && this.body[i].y === h.y) return this.die();
    this.prev = this.body; this.body = [h, ...this.body]; if (this.grow > 0) { this.grow--; this.prev = [...this.prev, this.prev[this.prev.length - 1]]; } else this.body.pop();
    const it = this.items.find((i) => i.x === h.x && i.y === h.y); if (it) this.eat(it);
  }
  protected update(dt: number) {
    for (const k of ['ghost', 'slow', 'magnet', 'inv'] as const) (this as any)[k] = Math.max(0, (this as any)[k] - dt);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    const boosting = this.held.has('fire') && this.energy > 0; this.energy = Math.min(1, Math.max(0, this.energy + dt * (boosting ? -0.35 : 0.06)));
    if (boosting && this.energy === 0) this.held.delete('fire');
    this.t += dt * this.speed; while (this.t >= 1 && !this.over) { this.t -= 1; this.advance(); }
    if (this.over) return;
    if ((this.itemT -= dt) <= 0) { this.itemT = 7; if (this.items.length < 4) this.spawn((['gold', 'ghost', 'slow', 'magnet', 'gold'] as const)[(this.env.rng() * 5) | 0]); }
    for (const i of [...this.items]) { i.ttl -= dt; if (i.ttl <= 0) this.items.splice(this.items.indexOf(i), 1); }
    const h = this.body[0];
    if (this.magnet > 0) for (const i of [...this.items]) if (Math.abs(i.x - h.x) + Math.abs(i.y - h.y) <= 3) this.eat(i);
    if (this.opt.mode === 'survival') { this.stats.survived = Math.floor(this.elapsed); this.score += dt * 6; if ((this.jellyT -= dt) <= 0) { this.jellyT = 9; if (this.jellies.length < 14) this.addJelly(); } }
    const hot = this.opt.mode === 'endless' ? heat(this.elapsed) : 0; if (hot && this.jellies.length < Math.min(14, Math.floor(hot * 4.5))) this.addJelly();
    for (const j of this.jellies) {
      j.t += dt * (this.opt.mode === 'endless' ? 0.9 + hot * 0.8 : 1.1 + this.level * 0.06);
      if (j.t >= 1) { j.t = 0; j.px = j.x; j.py = j.y; for (let k = 0; k < 4; k++) { const n = { x: j.x + DX[j.d], y: j.y + DY[j.d] }; if (!this.blocked(n)) { j.x = n.x; j.y = n.y; break; } j.d = ((this.env.rng() * 4) | 0) as Dir; } if (this.env.rng() < 0.2) j.d = ((this.env.rng() * 4) | 0) as Dir; }
      if (this.ghost <= 0 && this.body.some((b, i) => i < 1 && b.x === j.x && b.y === j.y)) { this.die(); if (this.over) return; }
    }
    this.stats.length = Math.max(this.stats.length ?? 0, this.body.length);
    this.note = this.ghost > 0 ? 'Ghost active' : this.slow > 0 ? 'Slow time' : this.magnet > 0 ? 'Magnet active' : `Length ${this.body.length}`;
  }
  private backdrop() {
    if (this.bg && this.bgId === this.arena) return this.bg;
    const a = this.walls, s = document.createElement('canvas'); s.width = W; s.height = H; const c = s.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a.hue[1]); g.addColorStop(1, a.hue[0]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) { const x = (i * 97) % W, y = H - ((i * 61) % 260), r = 8 + (i % 5) * 7; c.strokeStyle = i % 3 ? 'rgba(43,232,160,.12)' : 'rgba(61,240,255,.13)'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(x, y, r * k * 0.6, Math.PI, 0); c.stroke(); } }
    c.fillStyle = 'rgba(160,255,230,.13)'; for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) c.fillRect(x * CELL + 14, y * CELL + 14, 2, 2);
    for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) if (a.walls(x, y)) { c.fillStyle = '#0f5a5c'; c.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2); c.fillStyle = '#25a38f'; c.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 5); c.fillStyle = '#8ff5d0'; c.fillRect(x * CELL + 8, y * CELL + 13, 4, 4); c.fillRect(x * CELL + 19, y * CELL + 20, 3, 3); }
    if (a.edge) { c.strokeStyle = '#25a38f'; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }
    this.bg = s; this.bgId = this.arena; return s;
  }
  protected extras(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, f: string) {
    const [x0, y] = P(180, H + 4), [x1] = P(360, H + 4); c.fillStyle = 'rgba(8,40,30,.65)'; c.fillRect(x0 - 2, y, x1 - x0 + 4, 8 * k); c.fillStyle = this.energy > 0.3 ? '#ffe27a' : '#ff8a5a'; c.fillRect(x0, y + 2, (x1 - x0) * this.energy, 8 * k - 4); void f;
  }
  protected paint(c: CanvasRenderingContext2D) {
    c.fillStyle = '#04110f'; c.fillRect(-20, -20, W + 40, H + 40); c.drawImage(this.backdrop(), 0, 0);
    const now = this.elapsed;
    for (const i of this.items) {
      const x = (i.x + 0.5) * CELL, y = (i.y + 0.5) * CELL, [col, l] = ITEM[i.kind], pulse = 1 + Math.sin(now * 5 + i.x) * 0.12; if (i.ttl < 2 && ((now * 8) | 0) % 2) continue;
      glow(c, x, y, 32 * pulse, col, 0.75); c.fillStyle = col; c.beginPath(); if (i.kind === 'orb') c.arc(x, y, 7 * pulse, 0, 7); else { c.moveTo(x, y - 14); c.lineTo(x + 14, y); c.lineTo(x, y + 14); c.lineTo(x - 14, y); } c.fill();
      if (l) { c.fillStyle = '#06131a'; c.font = '14px Bungee'; c.textAlign = 'center'; c.fillText(l, x, y + 5); }
    }
    for (const j of this.jellies) {
      const k = Math.min(1, j.t * 2), x = (j.px + (j.x - j.px) * k + 0.5) * CELL, y = (j.py + (j.y - j.py) * k + 0.5) * CELL; glow(c, x, y, 28, '#ff6b4a', 0.55);
      c.fillStyle = '#ff8a6b'; c.beginPath(); c.arc(x, y - 2, 10, Math.PI, 0); c.fill(); c.strokeStyle = '#ffb59e'; c.lineWidth = 2; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(x + q * 4, y - 1); c.lineTo(x + q * 4 + Math.sin(now * 6 + q) * 3, y + 11); c.stroke(); }
    }
    // Snake: interpolate every segment between its last two cells
    const n = this.body.length, a = this.over ? 0 : this.t, pts: Pt[] = [];
    for (let i = 0; i < n; i++) { const p = this.prev[i] ?? this.body[i], q = this.body[i]; let dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dx) > 1) dx = -Math.sign(dx); if (Math.abs(dy) > 1) dy = -Math.sign(dy); pts.push({ x: (p.x + dx * a + 0.5) * CELL, y: (p.y + dy * a + 0.5) * CELL }); }
    if (this.over && !this.won) return;
    const blink = this.inv > 0 && ((now * 10) | 0) % 2; if (blink) c.globalAlpha = 0.4; if (this.ghost > 0) c.globalAlpha = 0.55;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, col] of [[26, '#0b6f55'], [20, '#2be8a0'], [6, '#c9ffe9']] as const) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let pen = false;
      for (let i = n - 1; i >= 0; i--) { const p = pts[i], q = pts[i + 1]; if (!pen || (q && Math.hypot(p.x - q.x, p.y - q.y) > CELL * 1.6)) { c.moveTo(p.x, p.y); c.lineTo(p.x + 0.01, p.y); pen = true; } else c.lineTo(p.x, p.y); } c.stroke();
    }
    for (let i = 0; i < n; i += 3) glow(c, pts[i].x, pts[i].y, 34 - i * 0.3, '#2be8a0', 0.3);
    const hd = pts[0], d = this.dir; c.fillStyle = '#d9fff0'; c.beginPath(); c.arc(hd.x, hd.y, 14, 0, 7); c.fill(); c.fillStyle = '#062a22';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(hd.x + DX[d] * 5 + DY[d] * 6 * s, hd.y + DY[d] * 5 + DX[d] * 6 * s, 3, 0, 7); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = 'rgba(4,17,15,.7)'; c.fillRect(12, H - 22, 124, 10); c.fillStyle = '#3df0ff'; c.fillRect(14, H - 20, 120 * this.energy, 6);
  }
}
