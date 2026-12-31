import { BaseGame, W, H, glow, heat, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';

export const COLS = 10, ROWS = 20;
export type Piece = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Cell = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** [size, cells] for I O T S Z J L in spawn orientation. */
const SHAPES: [number, [number, number][]][] = [
  [4, [[0, 1], [1, 1], [2, 1], [3, 1]]], [2, [[0, 0], [1, 0], [0, 1], [1, 1]]], [3, [[1, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[1, 0], [2, 0], [0, 1], [1, 1]]], [3, [[0, 0], [1, 0], [1, 1], [2, 1]]], [3, [[0, 0], [0, 1], [1, 1], [2, 1]]], [3, [[2, 0], [0, 1], [1, 1], [2, 1]]],
];
export function cellsOf(p: Piece, rot: number): [number, number][] {
  const [n, cs] = SHAPES[p];
  return cs.map(([x, y]) => { for (let i = 0; i < ((rot % 4) + 4) % 4; i++) [x, y] = [n - 1 - y, x]; return [x, y]; });
}
const JK: Record<string, [number, number][]> = {
  '01': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '10': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '12': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '21': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '23': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '32': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '30': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '03': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};
const IK: Record<string, [number, number][]> = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]], '10': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]], '21': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};
export type Grid = Uint8Array;
export const newGrid = (): Grid => new Uint8Array(COLS * ROWS);
export function fits(g: Grid, p: Piece, rot: number, px: number, py: number) {
  for (const [x, y] of cellsOf(p, rot)) { const X = px + x, Y = py + y; if (X < 0 || X >= COLS || Y >= ROWS || (Y >= 0 && g[Y * COLS + X])) return false; }
  return true;
}
/** Rotation with wall kicks. Returns the new placement or null. */
export function rotate(g: Grid, p: Piece, rot: number, x: number, y: number, dir: 1 | -1) {
  if (p === 1) return { rot, x, y };
  const to = (rot + dir + 4) % 4;
  for (const [kx, ky] of (p === 0 ? IK : JK)[`${rot}${to}`]) if (fits(g, p, to, x + kx, y + ky)) return { rot: to, x: x + kx, y: y + ky };
  return null;
}
export function fullRows(g: Grid) { const out: number[] = []; for (let y = 0; y < ROWS; y++) { let ok = true; for (let x = 0; x < COLS; x++) if (!g[y * COLS + x]) { ok = false; break; } if (ok) out.push(y); } return out; }
export function removeRows(g: Grid, rows: number[]): Grid {
  const n = newGrid(); let to = ROWS - 1;
  for (let y = ROWS - 1; y >= 0; y--) if (!rows.includes(y)) { n.set(g.subarray(y * COLS, (y + 1) * COLS), to * COLS); to--; }
  return n;
}
export const lineScore = (rows: number, level: number, combo: number, backToBack: boolean) =>
  rows === 0 ? 0 : Math.round([0, 100, 300, 500, 800][rows] * level * (rows === 4 && backToBack ? 1.5 : 1)) + 50 * Math.max(0, combo - 1) * level;
export const gravity = (level: number) => Math.pow(0.8 - (Math.min(level, 20) - 1) * 0.007, Math.min(level, 20) - 1);

const CS = 32, BX = 110, BY = 56;
const COLORS = ['', '#e9d9ae', '#f2a516', '#b23a7e', '#4fb3a0', '#e0382e', '#4a78c8', '#e87a34'];

export default class Blockverse extends BaseGame {
  grid = newGrid();
  bag: Piece[] = []; queue: Piece[] = []; holdP: Piece | null = null; canHold = true;
  p: Piece = 0; rot = 0; x = 3; y = 0; lines = 0; b2b = false;
  private fall = 0; lockT = 0; private resets = 0; private das = 0; clearT = 0; clearing: number[] = [];
  private start = 1; private sprites: HTMLCanvasElement[] = [];
  private touch: { x: number; y: number; sx: number; sy: number; t: number; moved: boolean } | null = null;

  /** Endless play has no steps: the speed climbs smoothly with time, or sooner for whoever clears rows faster. */
  readonly endless = this.opt.mode === 'endless';
  get pace() { return this.endless ? Math.min(20, 1 + Math.max(heat(this.elapsed) * 4, this.lines / 12)) : this.level; }
  constructor(o: GameOptions, e: GameEnv) {
    super(o, e); this.showLives = false; this.level = this.start = this.endless ? 1 : [1, 3, 6][o.difficulty];
    while (this.queue.length < 5) this.queue.push(this.draw()); this.spawn();
  }
  private draw(): Piece {
    if (!this.bag.length) { this.bag = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = (this.env.rng() * (i + 1)) | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
    return this.bag.pop()!;
  }
  private spawn(p?: Piece) {
    if (p === undefined) { p = this.queue.shift()!; this.queue.push(this.draw()); }
    this.p = p; this.rot = 0; this.x = p === 1 ? 4 : 3; this.y = p === 0 ? -1 : 0; this.fall = 0; this.lockT = 0; this.resets = 0;
    if (!fits(this.grid, p, 0, this.x, this.y)) { this.y--; if (!fits(this.grid, p, 0, this.x, this.y)) this.finish(false); }
  }
  get ghostY() { let y = this.y; while (fits(this.grid, this.p, this.rot, this.x, y + 1)) y++; return y; }
  private touchLock() { if (this.lockT > 0 && this.resets < 15) { this.lockT = 0; this.resets++; } }
  move(d: number) { if (this.clearT > 0 || !fits(this.grid, this.p, this.rot, this.x + d, this.y)) return false; this.x += d; this.touchLock(); this.env.sfx('move'); return true; }
  turn(d: 1 | -1) { if (this.clearT > 0) return; const r = rotate(this.grid, this.p, this.rot, this.x, this.y, d); if (r) { Object.assign(this, r); this.touchLock(); this.env.sfx('rotate'); } }
  hardDrop() { if (this.clearT > 0) return; const g = this.ghostY; this.score += (g - this.y) * 2; this.y = g; if (!this.env.reduced) this.shake = 5; this.lock(); }
  hold() { if (!this.canHold || this.clearT > 0) return; const h = this.holdP; this.holdP = this.p; this.spawn(h ?? undefined); this.canHold = false; this.env.sfx('rotate'); }
  lock() {
    let hidden = true;
    for (const [cx, cy] of cellsOf(this.p, this.rot)) { const X = this.x + cx, Y = this.y + cy; if (Y >= 0) { this.grid[Y * COLS + X] = this.p + 1; hidden = false; } this.parts.burst(BX + (X + 0.5) * CS, BY + (Y + 1) * CS, 2, COLORS[this.p + 1], 90, 0.35, 4); }
    if (hidden) return this.finish(false);
    this.canHold = true; this.count('pieces'); this.env.sfx('lock');
    const rows = fullRows(this.grid);
    if (rows.length) {
      this.bumpCombo(); const pts = lineScore(rows.length, this.level, this.combo, this.b2b);
      this.score += pts; this.b2b = rows.length === 4; this.lines += rows.length; this.count('lines', rows.length); if (rows.length === 4) this.count('quads');
      this.float(BX + 5 * CS, BY + rows[0] * CS, this.combo > 1 ? `+${pts}  combo ${this.combo}` : `+${pts}`, '#fff', 26);
      if (rows.length === 4) { this.say('Four at once', '', 1); this.env.sfx('big'); if (!this.env.reduced) this.shake = 12; } else this.env.sfx('clear');
      for (const y of rows) for (let x = 0; x < COLS; x++) this.parts.burst(BX + (x + 0.5) * CS, BY + (y + 0.5) * CS, 3, COLORS[this.grid[y * COLS + x]], 240, 0.7, 7, 300);
      this.clearing = rows; this.clearT = 0.26;
      const lv = this.endless ? Math.floor(this.pace) : this.start + Math.floor(this.lines / 8); if (lv > this.level) { this.level = lv; if (!this.endless) this.env.sfx('power'); }
    } else { this.combo = 0; this.spawn(); }
  }
  protected onAction(a: Action, d: boolean) {
    if (!d) return;
    if (a === 'left' || a === 'right') { this.move(a === 'left' ? -1 : 1); this.das = 0.16; }
    if (a === 'up') this.turn(1); if (a === 'fire') this.hardDrop(); if (a === 'alt') this.hold(); if (a === 'special') this.turn(-1);
  }
  protected onPointer(k: PointerKind, x: number, y: number) {
    if (k === 'down') { this.touch = { x, y, sx: x, sy: y, t: this.elapsed, moved: false }; return; }
    const t = this.touch; if (!t) return;
    if (k === 'move') {
      while (x - t.x > CS) { this.move(1); t.x += CS; t.moved = true; } while (t.x - x > CS) { this.move(-1); t.x -= CS; t.moved = true; }
      if (y - t.y > CS && this.elapsed - t.t > 0.18) { t.y = y; t.moved = true; if (fits(this.grid, this.p, this.rot, this.x, this.y + 1)) { this.y++; this.score++; } }
    } else {
      const quick = this.elapsed - t.t < 0.25;
      if (quick && y - t.sy > 70) this.hardDrop(); else if (quick && t.sy - y > 60) this.hold();
      else if (!t.moved && Math.hypot(x - t.sx, y - t.sy) < 14) { if (t.sx < BX - 4) this.hold(); else this.turn(t.sx < W / 2 ? -1 : 1); }
      this.touch = null;
    }
  }
  protected update(dt: number) {
    if (this.clearT > 0) { if ((this.clearT -= dt) <= 0) { this.grid = removeRows(this.grid, this.clearing); this.clearing = []; this.spawn(); } return; }
    const d = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    if (d) { this.das -= dt; while (this.das <= 0) { this.das += 0.035; if (!this.move(d)) { this.das = 0.035; break; } } }
    const soft = this.held.has('down');
    this.fall += dt / (soft ? Math.min(0.04, gravity(this.pace)) : gravity(this.pace));
    while (this.fall >= 1) { this.fall -= 1; if (fits(this.grid, this.p, this.rot, this.x, this.y + 1)) { this.y++; if (soft) this.score++; this.lockT = 0; } else { this.fall = 0; break; } }
    if (!fits(this.grid, this.p, this.rot, this.x, this.y + 1)) { this.lockT += dt; if (this.lockT > 0.5) this.lock(); }
    this.note = `${this.lines} lines`;
  }
  /** Faceted crystal tile with a small mark per piece, so colour is never the only cue. */
  private tile(i: number) {
    let s = this.sprites[i]; if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = CS * 2; const g = s.getContext('2d')!; g.scale(2, 2);
    const c = COLORS[i], m = CS / 2; g.fillStyle = c; g.fillRect(1, 1, CS - 2, CS - 2);
    const tri = (a: number[], f: string) => { g.fillStyle = f; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(a[4], a[5]); g.fill(); };
    tri([1, 1, CS - 1, 1, m, m], 'rgba(255,255,255,.55)'); tri([1, 1, 1, CS - 1, m, m], 'rgba(255,255,255,.2)'); tri([CS - 1, 1, CS - 1, CS - 1, m, m], 'rgba(10,5,50,.22)'); tri([1, CS - 1, CS - 1, CS - 1, m, m], 'rgba(10,5,50,.45)');
    g.fillStyle = c; g.fillRect(8, 8, 16, 16); g.fillStyle = 'rgba(12,6,50,.75)';
    const marks: Record<number, number[][]> = { 1: [[15, 10, 2, 12]], 2: [[12, 12, 8, 8]], 3: [[10, 11, 12, 2], [15, 11, 2, 11]], 4: [[15, 10, 7, 2], [10, 19, 7, 2]], 5: [[10, 10, 7, 2], [15, 19, 7, 2]], 6: [[10, 10, 2, 12]], 7: [[20, 10, 2, 12]] };
    for (const [x, y, w, h] of marks[i]) g.fillRect(x, y, w, h);
    return (this.sprites[i] = s);
  }
  private mini(c: CanvasRenderingContext2D, p: Piece, x: number, y: number, s: number, dim = false) {
    const cs = cellsOf(p, 0), w = Math.max(...cs.map((k) => k[0])) + 1, h0 = Math.min(...cs.map((k) => k[1]));
    c.globalAlpha = dim ? 0.35 : 1; for (const [cx, cy] of cs) c.drawImage(this.tile(p + 1), x + (cx - w / 2) * s, y + (cy - h0) * s, s, s); c.globalAlpha = 1;
  }
  protected extras(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, f: string) {
    c.fillStyle = '#ffe9bd'; c.font = `${Math.round(16 * k)}px ${f}`; for (const [t, x] of [['Hold', 55], ['Next', W - 55]] as const) c.fillText(t, ...P(x, 92));
  }
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0c1238'); g.addColorStop(1, '#2a0f3d'); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // Large slow planes, a nod to constructivist posters
    const t = this.elapsed * 0.05; c.save(); c.globalAlpha = 0.5;
    c.fillStyle = '#5b1640'; c.beginPath(); c.moveTo(0, 520 + Math.sin(t) * 30); c.lineTo(W, 250 + Math.cos(t) * 30); c.lineTo(W, 420); c.lineTo(0, 700); c.fill();
    c.fillStyle = '#16245f'; c.beginPath(); c.arc(430, 150, 190, 0, 7); c.fill(); c.restore();
    c.fillStyle = 'rgba(8,6,30,.88)'; c.fillRect(BX, BY, COLS * CS, ROWS * CS);
    c.strokeStyle = 'rgba(150,160,255,.09)'; c.lineWidth = 1; c.beginPath();
    for (let x = 1; x < COLS; x++) { c.moveTo(BX + x * CS, BY); c.lineTo(BX + x * CS, BY + ROWS * CS); } for (let y = 1; y < ROWS; y++) { c.moveTo(BX, BY + y * CS); c.lineTo(BX + COLS * CS, BY + y * CS); } c.stroke();
    c.strokeStyle = '#7f8cff'; c.lineWidth = 3; c.strokeRect(BX - 2, BY - 2, COLS * CS + 4, ROWS * CS + 4);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const v = this.grid[y * COLS + x]; if (v) c.drawImage(this.tile(v), BX + x * CS, BY + y * CS, CS, CS); }
    if (this.clearT > 0) for (const y of this.clearing) { const k = 1 - this.clearT / 0.26; c.fillStyle = `rgba(255,255,255,${0.9 - k * 0.5})`; c.fillRect(BX + (COLS * CS * k) / 2, BY + y * CS, COLS * CS * (1 - k), CS); c.fillStyle = 'rgba(8,6,30,.9)'; c.fillRect(BX, BY + y * CS, (COLS * CS * k) / 2, CS); c.fillRect(BX + COLS * CS - (COLS * CS * k) / 2, BY + y * CS, (COLS * CS * k) / 2, CS); }
    else if (!this.over) {
      const gy = this.ghostY, cs = cellsOf(this.p, this.rot);
      c.strokeStyle = COLORS[this.p + 1]; c.lineWidth = 2; c.globalAlpha = 0.75; for (const [x, y] of cs) if (gy + y >= 0) c.strokeRect(BX + (this.x + x) * CS + 4, BY + (gy + y) * CS + 4, CS - 8, CS - 8); c.globalAlpha = 1;
      for (const [x, y] of cs) if (this.y + y >= 0) { const X = BX + (this.x + x) * CS, Y = BY + (this.y + y) * CS; glow(c, X + CS / 2, Y + CS / 2, CS * 1.1, COLORS[this.p + 1], 0.25); c.drawImage(this.tile(this.p + 1), X, Y, CS, CS); }
    }
    c.fillStyle = '#d5d8ff'; c.font = '16px "Sora Variable", sans-serif'; c.textAlign = 'center'; c.fillText('Hold', 55, 80); c.fillText('Next', W - 55, 80);
    c.strokeStyle = 'rgba(150,160,255,.4)'; c.lineWidth = 2; c.strokeRect(10, 92, 90, 76); c.strokeRect(W - 100, 92, 90, 330);
    if (this.holdP !== null) this.mini(c, this.holdP, 55, 112, 20, !this.canHold);
    this.queue.slice(0, 5).forEach((p, i) => this.mini(c, p, W - 55, 112 + i * 64, i ? 17 : 21));
  }
}
