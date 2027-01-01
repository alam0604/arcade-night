/** Everything about cells: where the dragon is, what is free, and what can be reached. Integers only, no allocation while playing. */
export const N = 17, CELLS = N * N;
export type Dir = 0 | 1 | 2 | 3; // up right down left
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const cell = (x: number, y: number) => y * N + x, cx = (c: number) => c % N, cy = (c: number) => (c / N) | 0;
export const isReverse = (a: Dir, b: Dir) => (a + 2) % 4 === b;
/** Reasons why a cell is not free. */
export const BODY = 1, ITEM = 2, ROCK = 4, GUARD = 8, GATE = 16, SOON = 32;

/** The body as a ring buffer. Index 0 is the head. Adding a head and dropping the tail never move anything. */
export class Body {
  private buf = new Int16Array(1024); private head = 0; length = 0;
  at(i: number) { return this.buf[(this.head + i) & 1023]; }
  push(c: number) { this.head = (this.head + 1023) & 1023; this.buf[this.head] = c; this.length++; }
  pop() { this.length--; return this.buf[(this.head + this.length) & 1023]; }
  clear() { this.head = 0; this.length = 0; }
  set(i: number, c: number) { this.buf[(this.head + i) & 1023] = c; }
}

export class Board {
  /** Cells that exist. Time of birth lets new land rise into place. */
  readonly land = new Uint8Array(CELLS); readonly born = new Float32Array(CELLS);
  /** Bits above. */ readonly mask = new Uint8Array(CELLS);
  /** How many body parts are on each cell, so a ghost can lie across itself. */ readonly occ = new Uint8Array(CELLS);
  readonly free = new Int16Array(CELLS); private where = new Int16Array(CELLS).fill(-1); freeN = 0; landN = 0;
  private seen = new Uint8Array(CELLS); private q = new Int16Array(CELLS);
  constructor(public x0: number, public y0: number, public x1: number, public y1: number) { this.open(x0, y0, x1, y1, -9); }
  /** Adds land. Cells that were there keep their number and everything on them. */
  open(x0: number, y0: number, x1: number, y1: number, t: number) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = cell(x, y); if (this.land[c]) continue; this.land[c] = 1; this.landN++; this.born[c] = t; this.sync(c); } }
  private sync(c: number) { const on = !!this.land[c] && !this.mask[c], i = this.where[c]; if (on === i >= 0) return; if (on) { this.where[c] = this.freeN; this.free[this.freeN++] = c; } else { const last = this.free[--this.freeN]; this.free[i] = last; this.where[last] = i; this.where[c] = -1; } }
  mark(c: number, bit: number) { this.mask[c] |= bit; this.sync(c); }
  clear(c: number, bit: number) { this.mask[c] &= ~bit; this.sync(c); }
  enter(c: number) { if (this.occ[c]++ === 0) this.mark(c, BODY); }
  leave(c: number) { if (--this.occ[c] === 0) this.clear(c, BODY); }
  isFree(c: number) { return this.where[c] >= 0; }
  /** The next cell, or -1 off the edge of the island. */
  next(c: number, d: Dir, wrap = false) { let x = cx(c) + DX[d], y = cy(c) + DY[d]; if (wrap) { if (x < this.x0) x = this.x1; else if (x > this.x1) x = this.x0; if (y < this.y0) y = this.y1; else if (y > this.y1) y = this.y0; } return x < this.x0 || y < this.y0 || x > this.x1 || y > this.y1 || !this.land[cell(x, y)] ? -1 : cell(x, y); }
  /** Counts cells that can be reached from c without crossing any of these bits, and leaves them marked for pick(). */
  flood(c: number, stop: number, wrap = false, max = CELLS) { const s = this.seen, q = this.q; s.fill(0); let n = 0, i = 0; if (c < 0 || this.mask[c] & stop) return 0; q[n++] = c; s[c] = 1; while (i < n && n < max) { const a = q[i++]; for (let d = 0; d < 4; d++) { const b = this.next(a, d as Dir, wrap); if (b >= 0 && !s[b] && !(this.mask[b] & stop)) { s[b] = 1; q[n++] = b; } } } return n; }
  /** One free cell that the dragon can get to. One pass over the free list, so a crowded board costs no more than an empty one. */
  pick(roll: number, head: number, away: number, wrap = false) {
    const walls = ROCK | GUARD; let any = 0; for (let d = 0; d < 4; d++) { const b = this.next(head, d as Dir, wrap); if (b < 0 || this.mask[b] & (walls | BODY)) continue; if (this.flood(b, walls | BODY, wrap) > 4) { any = 1; break; } } if (!any) this.flood(head, walls, wrap);
    for (const far of [away, 1, 0]) { let n = 0; for (let pass = 0; pass < 2; pass++) { let k = pass ? Math.min(n - 1, (roll * n) | 0) : -1; for (let i = 0; i < this.freeN; i++) { const c = this.free[i]; if (!this.seen[c] || Math.abs(cx(c) - cx(head)) + Math.abs(cy(c) - cy(head)) < far) continue; if (!pass) n++; else if (k-- === 0) return c; } if (!n) break; } }
    return this.freeN ? this.free[Math.min(this.freeN - 1, (roll * this.freeN) | 0)] : -1;
  }
  /** May a stone stand here? Every cell around it must keep two ways out, and the island must stay in one piece. */
  canBlock(c: number) {
    if (!this.isFree(c)) return false; const B = ROCK | SOON | GUARD; this.mask[c] |= ROCK; let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx(c) + dx, y = cy(c) + dy; if (x < this.x0 || y < this.y0 || x > this.x1 || y > this.y1) continue; const a = cell(x, y); if (this.mask[a] & B) { if (a !== c && this.mask[a] & GATE) { ok = false; break; } continue; } if (this.mask[a] & GATE) { ok = false; break; } let out = 0; for (let d = 0; d < 4; d++) { const b = this.next(a, d as Dir); if (b >= 0 && !(this.mask[b] & B)) out++; } if (out < 2) { ok = false; break; } }
    if (ok) { let walk = 0, first = -1; for (let i = 0; i < CELLS; i++) if (this.land[i] && !(this.mask[i] & B)) { walk++; first = i; } ok = this.flood(first, B) === walk; } this.mask[c] &= ~ROCK; return ok;
  }
}
