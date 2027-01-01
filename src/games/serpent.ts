import { BaseGame, glow, heat, mulberry, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { BODY, Board, Body, CELLS, DX, DY, GATE, GUARD, ITEM, N, ROCK, SOON, cell, cx, cy, isReverse, type Dir } from './jade/board';
import { Magic, weigh } from './jade/powers';
import { AWAKE, AWAKE_X, BONUS_X, EVENTS, EVENT_IDS, FEAST, FUSIONS, GHOST_MAX, GOLDEN, GRACE, ITEMS, ITEM_WEIGHT, KINGDOMS, MAX_X, MIN_LEN, MODES, POWERS, POWER_IDS, REALMS, REALM_IDS, RECOVER, RICH_WEIGHT, STAGES, TRIM, comboX, kingdomAt, type EventId, type ItemKind, type Mode, type PowerId, type RealmId } from './jade/rules';

export { N, DX, DY, isReverse, type Dir }; export const CELL = 30;
export interface Item { on: boolean; kind: ItemKind; c: number; from: number; ttl: number; t: number; /** Seconds since it was taken, or -1. */ got: number; seq: number; hop: number; power: PowerId; sky: boolean }
export interface Rock { on: boolean; c: number; soft: boolean; /** Below zero while it is still rising. */ t: number; gone: number; look: number }
export interface Guard { on: boolean; c: number; from: number; to: number; d: Dir; t: number; out: number }
export interface Gate { on: boolean; a: number; b: number; left: number; t: number; used: number }
/** One island with all that is on it. The main island waits untouched while the dragon visits another. */
export interface Place { board: Board; body: Body; items: Item[]; itemAt: Int8Array; rocks: Rock[]; rockAt: Int8Array; guards: Guard[]; gate: Gate; mystery: { on: boolean; c: number; left: number; t: number; realm: RealmId }; dir: Dir; moved: Dir; tail: number; grow: number }
export interface Ring { x: number; y: number; t: number; life: number; size: number; color: string }
const px = (c: number) => (cx(c) + 0.5) * CELL, py = (c: number) => (cy(c) + 0.5) * CELL;
const item = (): Item => ({ on: false, kind: 'apple', c: 0, from: 0, ttl: 0, t: 0, got: -1, seq: 0, hop: 0, power: 'shield', sky: false });
const island = (x0: number, y0: number, x1: number, y1: number): Place => ({ board: new Board(x0, y0, x1, y1), body: new Body(), items: Array.from({ length: 40 }, item), itemAt: new Int8Array(CELLS).fill(-1), rocks: Array.from({ length: 24 }, () => ({ on: false, c: 0, soft: true, t: 0, gone: -1, look: 0 })), rockAt: new Int8Array(CELLS).fill(-1), guards: Array.from({ length: 5 }, () => ({ on: false, c: 0, from: 0, to: 0, d: 0 as Dir, t: 0, out: 0 })), gate: { on: false, a: 0, b: 0, left: 0, t: 0, used: 9 }, mystery: { on: false, c: 0, left: 0, t: 0, realm: 'vault' }, dir: 0, moved: 0, tail: 0, grow: 0 });

export default class Serpent extends BaseGame {
  override w = N * CELL; override h = N * CELL; override soft = true; override showLives = false; protected override bannerAt = -0.1; protected override bannerSize = 46;
  readonly rule: Mode; readonly magic: Magic; p: Place; home: Place | null = null; private r: () => number;
  turns: Dir[] = []; /** How far the dragon is between its last cell and this one. */ t = 0; private wait = 0; clock = 0;
  pearls = 0; stage = 0; kingdom = 0; lotus: number; golden = false; charge = 0; awake = 0; recover = 0; private hang = 0; private mist = false; cold = 0;
  comboT = 0; happy = 0; evolve = 0; shift = 9; private eaten = 0; private grown = 0; private streakAll = 0;
  event: EventId | null = null; eventT = 0; eventLen = 1; private nextEvent: number; private lastEvent: EventId | null = null; private pour = 0;
  realm: RealmId | null = null; realmT = 0; realmN = 0; private itemT = 4; private rockT = 8; private gateT = 20; private mysteryT = 38; private trailT = 16; private trailN = 0; trailLeft = 0; private trailSeq = 0; private feastT = 0;
  readonly rings: Ring[] = Array.from({ length: 10 }, () => ({ x: 0, y: 0, t: 9, life: 1, size: 1, color: '#fff' })); private ringI = 0; private from: { x: number; y: number } | null = null; private seen = new Set<number>([0]);

  constructor(o: GameOptions, e: GameEnv) {
    super(o, e); this.rule = MODES[o.mode] ?? MODES.adventure; this.r = o.seed !== undefined ? mulberry(o.seed) : e.rng; const H = this.rule.half, m = (N - 1) / 2; this.lives = 1; this.lotus = this.rule.lotus; this.nextEvent = this.rule.events;
    this.p = island(m - H, m - H, m + H, m + H); this.lay(this.p, m, m + 3, 5); this.magic = new Magic({ fused: (f) => { this.count('fusions'); this.count(`fus_${f.id}`); this.say(f.name, f.text, 2); this.env.sfx(`jf-${f.id}` as any); this.ring(this.head, 5, f.color); this.fill(0.1); }, ended: () => this.env.sfx('pw-end'), stuck: () => false, extra: (id) => (id === 'shield' && this.stage >= 2 ? 4 : 0) }); this.ensure(); this.measure();
  }
  // ---- shortcuts -------------------------------------------------------------------------------
  get board() { return this.p.board; } get body() { return this.p.body; } get head() { return this.p.body.at(0); } get dir() { return this.p.dir; } set dir(d: Dir) { this.p.dir = d; this.p.moved = d; } get items() { return this.p.items; }
  get length() { return (this.home ?? this.p).body.length; } get mods() { return this.magic.mods; } override get meter() { return this.awake > 0 ? this.awake / AWAKE : this.charge; }
  /** Passing through yourself: from a power, an awakening, or the moment after a rescue. */
  get ghosting() { return !!this.mods.ghost || this.awake > 0 || this.recover > 0 || !!this.rule.safe || !!this.realm; }
  get misty() { return this.ghosting || this.mist; } get wrap() { return !!this.rule.safe || !!this.realm; }
  get times() { return Math.min(MAX_X, comboX(this.combo) * (this.awake > 0 ? AWAKE_X : 1)); }
  get speed() { const [a, b] = this.rule.speed, s = this.opt.mode === 'endless' ? Math.min(b, a + heat(this.elapsed) * 2.7) : Math.min(b, a + (this.length - 5) * 0.045 + Math.min(4, this.kingdom) * 0.25); return (this.realm ? 7.2 : s) * (this.realm ? 1 : this.mods.slow) * (this.cold > 0 ? 0.78 : 1) * (this.recover > 1 ? 0.72 : 1); }
  get world() { return this.kingdom % KINGDOMS.length; }
  /** A short prompt for a new player. */
  get hint() { if (this.over) return ''; if (this.realm) return ''; if (this.charge >= 1 && !this.stats.awakenings) return 'ult'; if (this.magic.ready && !this.stats.spent) return 'boost'; return this.eaten || this.elapsed > 9 ? '' : 'move'; }
  private lay(p: Place, x: number, y: number, n: number) { for (let i = n - 1; i >= 0; i--) { const c = cell(x, Math.min(p.board.y1, y + i)); p.body.push(c); p.board.enter(c); } p.tail = p.body.at(n - 1); p.dir = p.moved = 0; }
  ring(c: number, size: number, color: string, life = 0.8) { const q = this.rings[this.ringI]; this.ringI = (this.ringI + 1) % this.rings.length; q.x = px(c); q.y = py(c); q.t = 0; q.size = size; q.life = life; q.color = color; }
  private fill(n: number) { if (!this.rule.magic || this.awake > 0) return; const was = this.charge; this.charge = Math.min(1, this.charge + n * (this.stage >= 3 ? 1.25 : 1)); if (was < 1 && this.charge >= 1) { this.env.sfx('ready'); this.env.buzz?.(40); } }
  private gain(n: number, food: boolean, c: number, color: string, label = '', most = MAX_X) { const m = Math.min(most, comboX(this.combo) * (food ? this.mods.food : 1) * (this.awake > 0 ? AWAKE_X : 1)), pts = Math.round(n * m); this.score += pts; this.float(px(c), py(c), `${label ? label + ' ' : ''}+${pts}`, color, 19); }

  // ---- things on the island --------------------------------------------------------------------
  private find(away = 2) { return this.board.pick(this.r(), this.head, away, this.wrap); }
  drop(kind: ItemKind, c = this.find(), o: Partial<Item> = {}): Item | null { const P = this.p; if (c < 0 || !P.board.isFree(c)) return null; const i = P.items.findIndex((q) => !q.on && q.got < 0); if (i < 0) return null; const q = P.items[i]; Object.assign(q, { on: true, kind, c, from: c, ttl: ITEMS[kind].time, t: 0, got: -1, seq: 0, hop: 0, sky: false }, o); P.itemAt[c] = i; P.board.mark(c, ITEM); return q; }
  private lift2(q: Item) { q.on = false; this.p.itemAt[q.c] = -1; this.board.clear(q.c, ITEM); }
  private tally(kind: ItemKind) { let n = 0; for (const q of this.p.items) if (q.on && q.kind === kind) n++; return n; }
  /** There is always one Spirit Apple, as long as there is anywhere to put it. */
  private ensure() { if (this.realm || this.over) return; for (const q of this.p.items) if (q.on && q.kind === 'apple') return; if (!this.drop('apple', this.find(3)) && this.board.freeN === 0 && !this.p.items.some((q) => q.on)) { this.score += 1000; this.count('wins'); this.say('The kingdom is yours', 'Every stone of it', 3); this.finish(true); } }
  private drawPower(): PowerId { const M = this.magic, ok = POWER_IDS.filter((p) => M.rest[p] <= 0 && !M.has(p) && M.pocket !== p); return weigh((ok.length ? ok : POWER_IDS).map((p) => [p, POWERS[p].weight * (FUSIONS.some((f) => f.of.includes(p) && f.of.some((q) => q !== p && (M.has(q) || M.pocket === q))) ? 2.5 : 1)] as const), this.r()); }
  raise(c: number, soft: boolean, wait = 1.8) { const P = this.p; if (!P.board.canBlock(c)) return false; const i = P.rocks.findIndex((q) => !q.on && q.gone < 0); if (i < 0) return false; Object.assign(P.rocks[i], { on: true, c, soft, t: -wait, gone: -1, look: (this.r() * 4) | 0 }); P.rockAt[c] = i; P.board.mark(c, SOON); return true; }
  private smash(q: Rock) { if (!q.on) return; q.on = false; q.gone = 0; this.p.rockAt[q.c] = -1; this.board.clear(q.c, ROCK); this.board.clear(q.c, SOON); this.parts.burst(px(q.c), py(q.c), 14, '#d7b6ff', 210, 0.7, 6); this.count('smashed'); this.env.sfx('brick'); }
  private smashGuard(q: Guard) { q.out = 14; this.board.clear(q.c, GUARD); this.parts.burst(px(q.c), py(q.c), 20, '#cfd8d2', 240, 0.8, 7); this.env.sfx('boom'); this.count('guards'); this.gain(40, false, q.c, '#ffd9a0', 'Guardian'); this.fill(0.05); }

  // ---- steering --------------------------------------------------------------------------------
  steer(d: Dir) { const last = this.turns.length ? this.turns[this.turns.length - 1] : this.p.moved; if (d === last || isReverse(last, d) || this.turns.length > 2) return; this.turns.push(d); }
  protected override onAction(a: Action, on: boolean) { if (!on) return; if (a === 'fire') this.spend(); else if (a === 'boost' || a === 'ult') this.awaken(); else { const i = ['up', 'right', 'down', 'left'].indexOf(a); if (i >= 0) this.steer(i as Dir); } }
  protected override onPointer(k: PointerKind, x: number, y: number) { if (k === 'down') this.from = { x, y }; else if (k === 'up') this.from = null; else if (this.from) { const dx = x - this.from.x, dy = y - this.from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) { this.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); this.from = { x, y }; } } }

  // ---- magic -----------------------------------------------------------------------------------
  /** A power was found. The ones worth timing wait in the pocket. */
  give(id: PowerId) { this.count('powers'); const M = this.magic; if (POWERS[id].keep && !M.pocket) { M.pocket = id; this.env.sfx('pw-keep'); this.float(px(this.head), py(this.head) - 30, POWERS[id].name, POWERS[id].color, 17); return; } this.use(id); }
  spend() { if (this.over || this.realm || this.awake > 0 || !this.magic.ready) { if (!this.over) this.env.sfx('foul'); return false; } const id = this.magic.pocket!; this.magic.pocket = null; this.use(id); this.count('spent'); return true; }
  use(id: PowerId) {
    this.count(`pw_${id}`); this.env.sfx(`jp-${id}` as any); this.ring(this.head, 3, POWERS[id].color); this.float(px(this.head), py(this.head) - 30, POWERS[id].name, POWERS[id].color, 17);
    if (id === 'trim') this.trim(Math.min(TRIM, this.body.length - MIN_LEN)); if (id === 'portal') this.teleport(); if (id === 'lucky') for (let i = 0; i < 5; i++) this.drop(i < 2 ? 'peach' : 'trail', this.find(1), { ttl: 9, sky: true }); this.magic.start(id);
  }
  /** Takes n cells off the tail. Occupancy changes at once. */
  trim(n: number) { for (let i = 0; i < n && this.body.length > 1; i++) { const c = this.body.pop(); this.board.leave(c); this.parts.burst(px(c), py(c), 3, '#a8cfa1', 90, 0.6, 5); this.p.tail = c; } if (n > 0) this.p.tail = this.body.at(this.body.length - 1); }
  /** Moves the whole dragon, shape and all. If no such place exists, the head goes first and the body follows through. */
  teleport() {
    const B = this.board, b = this.body, n = b.length, d = this.p.moved, no = ROCK | GUARD | GATE | SOON | ITEM, x = cx(this.head), y = cy(this.head); let best = -1, ox = 0, oy = 0; const s = (this.r() * 400) | 0;
    for (let k = 0; k < 400; k++) { const i = (k + s) % 400, dx = (i % 20) - x, dy = ((i / 20) | 0) - y; if (!dx && !dy) continue; let ok = true; for (let j = 0; j < n && ok; j++) { const X = cx(b.at(j)) + dx, Y = cy(b.at(j)) + dy; ok = X >= B.x0 && X <= B.x1 && Y >= B.y0 && Y <= B.y1 && !(B.mask[cell(X, Y)] & no); } if (!ok) continue; let run = 0, c = cell(x + dx, y + dy); while (run < 7 && (c = B.next(c, d)) >= 0 && !(B.mask[c] & (no | BODY))) run++; const v = run * 3 + Math.min(8, Math.abs(dx) + Math.abs(dy)); if (run > 2 && v > best) { best = v; ox = dx; oy = dy; } }
    this.ring(this.head, 3, POWERS.portal.color); if (best >= 0) { for (let j = 0; j < n; j++) B.leave(b.at(j)); for (let j = 0; j < n; j++) { const c = cell(cx(b.at(j)) + ox, cy(b.at(j)) + oy); b.set(j, c); B.enter(c); } this.p.tail = b.at(n - 1); this.t = 0; } else { const c = B.pick(this.r(), this.head, 4); if (c >= 0) { B.enter(c); b.push(c); B.leave(b.pop()); this.p.tail = b.at(b.length - 1); this.t = 0; } }
    this.turns.length = 0; this.ring(this.head, 4, POWERS.portal.color); this.recover = Math.max(this.recover, 0.8);
  }
  awaken() {
    if (this.over || this.realm || this.charge < 1 || this.awake > 0) { if (!this.over && this.awake <= 0) this.env.sfx('foul'); return false; } this.charge = 0; this.rise(AWAKE); this.count('awakenings'); this.say('Celestial Awakening', 'Nothing can stop you', 2.2); return true;
  }
  private rise(time: number) { this.awake = time; this.env.sfx('awaken'); this.env.lift?.(true); this.env.buzz?.(120); for (let i = 0; i < 3; i++) this.ring(this.head, 5 + i * 4, ['#ffe08a', '#fff3c8', '#ffb84a'][i], 1 + i * 0.35); for (const q of this.p.rocks) if (q.on && q.soft) this.smash(q); for (let i = 0; i < 7; i++) this.drop('peach', this.find(1), { ttl: time + 1, sky: true }); }

  // ---- moving ----------------------------------------------------------------------------------
  /** What stands in the way of going from the head in this direction: nothing, or the reason. */
  private block(d: Dir): '' | 'edge' | 'rock' | 'guard' | 'body' { const B = this.board; let n = B.next(this.head, d, this.wrap); if (n < 0) return 'edge'; const e = this.through(n, d); if (e >= 0) n = e; const m = B.mask[n]; if (m & ROCK && !this.mods.phase) { const q = this.p.rocks[this.p.rockAt[n]]; if (!(q.soft && (this.mods.rage || this.awake > 0))) return 'rock'; } if (m & GUARD && !this.mods.phase && !this.mods.rage && this.awake <= 0) return 'guard'; if (m & BODY && !this.misty && !(n === this.body.at(this.body.length - 1) && B.occ[n] === 1 && this.p.grow <= 0)) return 'body'; return ''; }
  /** The far side of a gateway, if this cell is one and the way out is clear. A gate that would lead into trouble is just floor. */
  through(n: number, d: Dir) { const G = this.p.gate; if (!G.on || (n !== G.a && n !== G.b) || G.t < 1) return -1; const o = n === G.a ? G.b : G.a, m = this.board.mask; if (m[o] & BODY) return -1; const a = this.board.next(o, d), b = a < 0 ? -1 : this.board.next(a, d); return a >= 0 && b >= 0 && !(m[a] & (BODY | ROCK | GUARD)) && !(m[b] & (BODY | ROCK | GUARD)) ? o : -1; }
  /** Turns toward the most open way. If there is none, the body lets go at the best place. Always leaves a legal next step. */
  private rescue() {
    const B = this.board, hard = ROCK | GUARD; let best = -1, v = 0; for (let d = 0; d < 4; d++) { if (isReverse(this.p.moved, d as Dir)) continue; const n = B.next(this.head, d as Dir, this.wrap); if (n < 0 || B.mask[n] & (hard | BODY)) continue; const k = B.flood(n, hard | BODY, this.wrap); if (k > v) { v = k; best = d; } }
    if (best < 0) { let far = 0; for (let d = 0; d < 4; d++) { if (isReverse(this.p.moved, d as Dir)) continue; const n = B.next(this.head, d as Dir, this.wrap); if (n < 0 || B.mask[n] & hard) continue; let i = 1; while (i < this.body.length && this.body.at(i) !== n) i++; if (i > far) { far = i; best = d; } } if (best >= 0 && far < this.body.length) this.trim(this.body.length - far); }
    if (best < 0) for (let d = 0; d < 4; d++) { if (isReverse(this.p.moved, d as Dir)) continue; const n = B.next(this.head, d as Dir, this.wrap); if (n < 0) continue; best = d; if (B.mask[n] & ROCK) this.smash(this.p.rocks[this.p.rockAt[n]]); for (const q of this.p.guards) if (q.on && q.out <= 0 && q.c === n) this.smashGuard(q); break; }
    if (best >= 0) this.p.dir = best as Dir; this.turns.length = 0;
  }
  private crash(): boolean {
    this.shake = 9; if (this.awake > 0 || this.recover > 0 || this.rule.safe || this.realm) { this.env.sfx('wall'); this.rescue(); return true; }
    if (this.magic.spendGuard()) { this.env.sfx('pw-break'); this.env.buzz?.(60); this.ring(this.head, 4, '#8fe3b8'); this.count('blocked'); this.rescue(); this.recover = 1.3; return true; }
    if (this.rule.revive && this.lotus > 0) { this.lotus--; this.count('revived'); this.env.sfx('feather'); this.env.buzz?.(120); this.rescue(); this.recover = RECOVER; this.ring(this.head, 6, '#ffd9a8', 1.2); if (this.golden) { this.golden = false; this.rise(6); this.say(GOLDEN.name, 'You rise in gold', 2); } else this.say('Rebirth', 'The lotus opens for you', 1.5); return true; }
    this.env.sfx('hurt'); this.env.buzz?.(200); this.shake = 16; if (this.awake > 0) this.env.lift?.(false); for (let i = 0; i < this.body.length; i += 1 + ((this.body.length / 60) | 0)) { const c = this.body.at(i); this.parts.burst(px(c), py(c), 4, i % 2 ? '#dcc37d' : '#7fd8ac', 130, 1.4, 6); } this.finish(false); return false;
  }
  private advance() {
    if (this.turns.length) this.p.dir = this.turns.shift()!; if (this.block(this.p.dir)) { if (!this.crash()) return; if (this.block(this.p.dir) && !this.ghosting) return; } this.wait = 0; const P = this.p, B = P.board, b = P.body; let n = B.next(this.head, P.dir, this.wrap); if (n < 0) return;
    const e = this.through(n, P.dir); if (e >= 0) { this.ring(n, 2.5, '#b8a5df'); this.ring(e, 2.5, '#8ed8d0'); n = e; P.gate.used = 0; this.env.sfx('portal'); this.count('gates'); this.fill(0.03); } P.moved = P.dir;
    if (B.mask[n] & ROCK && !this.mods.phase) { const q = P.rocks[P.rockAt[n]]; if (q) { this.smash(q); this.gain(15, false, n, '#d7b6ff'); } } if (B.mask[n] & GUARD && !this.mods.phase) for (const q of P.guards) if (q.on && q.out <= 0 && q.c === n) this.smashGuard(q);
    B.enter(n); b.push(n); if (P.grow > 0) { P.grow--; P.tail = b.at(b.length - 1); } else { const c = b.pop(); B.leave(c); P.tail = c; } const i = P.itemAt[n]; if (i >= 0) this.eat(P.items[i]); if (P.mystery.on && P.mystery.c === n && !this.realm) this.enterRealm(P.mystery.realm); this.measure();
  }
  private measure() { const n = this.length; if (n > (this.stats.length ?? 0)) { this.stats.length = n; this.stats.x_length = n; } }

  // ---- eating ----------------------------------------------------------------------------------
  eat(q: Item) {
    const c = q.c, I = ITEMS[q.kind], col = I.color, near = this.tight(c); this.lift2(q); q.got = 0; this.happy = 0.7; this.parts.burst(px(c), py(c), q.kind === 'apple' ? 8 : 15, col, 170, 0.6, 5); if (q.kind !== 'apple') this.ring(c, 1.8, col, 0.5); this.env.sfx(`ji-${q.kind}` as any); this.count(`it_${q.kind}`); if (I.rarity !== 'common') this.count('rare');
    if (I.food) { this.bumpCombo(); this.comboT = 4.6 + (this.stage >= 1 ? 1 : 0); this.count('orbs'); if (!this.mods.light && !this.realm && !(this.opt.mode === 'endless' && this.body.length > 110)) this.p.grow += I.grow; if (++this.streakAll % FEAST === 0) { this.say('Perfect Feast', `${this.streakAll} in a row`, 1.5); this.gain(80, false, c, '#ffe08a', '', BONUS_X); this.fill(0.08); this.count('feasts'); } else if (this.combo % 5 === 0) this.fill(0.02); }
    this.gain(I.points, !!I.food, c, col); this.fill(I.energy); if (near >= 2 && I.food && !this.realm) { this.count('daring'); this.score += 5; this.fill(0.008); this.float(px(c), py(c) - 26, 'Daring', '#bff0ff', 15); }
    switch (q.kind) {
      case 'apple': this.eaten++; this.spread(); break; case 'peach': this.count('gold'); break; case 'pearl': this.pearls++; this.count('pearls'); if (this.realm === 'stars') this.treasure(); break; case 'lotus': this.use('shield'); break; case 'frost': this.cold = 5; break; case 'berry': this.give(this.drawPower()); break; case 'rune': this.give(q.power); break;
      case 'solar': if (this.lotus > 0 && !this.golden && this.rule.revive) { this.golden = true; this.count('fusions'); this.count('fus_rebirth'); this.say(GOLDEN.name, GOLDEN.text, 2); this.env.sfx('jf-rebirth' as any); } break; case 'rebirth': if (this.rule.revive) this.lotus = Math.min(2, this.lotus + 1); else this.score += 80; break;
      case 'egg': { const k = this.r(); this.count('eggs'); if (k < 0.3) this.give(this.drawPower()); else if (k < 0.55) for (let i = 0; i < 4; i++) this.drop('trail', this.find(1), { ttl: 9, sky: true }); else if (k < 0.75) { this.pearls++; this.count('pearls'); this.fill(0.15); this.float(px(c), py(c) - 30, 'A pearl inside', '#a6f2dc', 17); } else if (k < 0.92) this.gain(60, false, c, '#ffe08a', 'Treasure', BONUS_X); else this.drop('celestial', this.find(2), { sky: true }); break; }
      case 'sprite': this.count('spirits'); if (this.realm === 'wisps') this.treasure(); break; case 'trail': if (this.realm === 'vault') this.treasure(); else if (q.seq && q.seq === this.trailSeq) { if (--this.trailLeft <= 0) { this.trailSeq = 0; this.say('Treasure Combo', 'The whole trail', 1.6); this.gain(120, false, c, '#ffe08a', '', BONUS_X); this.fill(0.1); this.count('trails'); this.env.sfx('streak'); } } break;
    }
    if (!this.realm) this.ensure(); this.grow2();
  }
  /** How many sides of a cell are closed. */
  private tight(c: number) { let n = 0; for (let d = 0; d < 4; d++) { const b = this.board.next(c, d as Dir, this.wrap); if (b < 0 || (this.board.mask[b] & (ROCK | GUARD | BODY) && b !== this.body.at(1))) n++; } return n; }
  /** New land rises around the island. */
  private spread() { const B = this.board; if (this.realm || this.grown >= this.rule.grows || this.eaten < [14, 40][this.grown] || B.x0 <= 0) return; this.grown++; B.open(B.x0 - 1, B.y0 - 1, B.x1 + 1, B.y1 + 1, this.clock); this.say('The kingdom grows', '', 1.5); this.env.sfx('event'); this.count('lands'); }
  /** Evolution and new kingdoms both follow from what has been gathered. */
  private grow2() {
    const s = (this.score + this.pearls * 60) / this.rule.pace; while (this.stage < 3 && s >= STAGES[this.stage + 1].at) { this.stage++; this.evolve = 2.4; this.stats.x_stage = this.stage + 1; this.say('Dragon Evolution', `${STAGES[this.stage].name}. ${this.rule.magic ? STAGES[this.stage].gift : ''}`, 2.4); this.env.sfx('big-chime'); for (let i = 0; i < 3; i++) this.ring(this.head, 4 + i * 3, ['#8fe3b8', '#ffe08a', '#b8a5df'][i], 0.9 + i * 0.3); this.fill(0.15); }
    const k = this.rule.worlds ? kingdomAt(this.score / this.rule.pace) : 0; if (k > this.kingdom) { this.kingdom = k; this.shift = 0; const w = this.world; this.count(`world_${w}`); this.seen.add(w); this.stats.x_worlds = this.seen.size; this.level = k + 1; if (this.opt.mode !== 'endless') { if (this.banner.life < 1.4 || this.evolve < 2.3) this.say('Kingdom Unlocked', KINGDOMS[w].name, 2); this.env.sfx('event'); } }
  }

  // ---- other islands --------------------------------------------------------------------------
  enterRealm(id: RealmId) {
    if (this.realm) return; const R = REALMS[id], m = (N - 1) / 2; this.home = this.p; this.p.mystery.on = false; this.p.board.clear(this.p.mystery.c, GATE); this.p = island(m - 5, m - 5, m + 5, m + 5); this.lay(this.p, m, m + 1, 5); this.realm = id; this.realmT = R.time; this.realmN = 0; this.turns.length = 0; this.t = 0; this.shift = 0; for (let c = 0; c < CELLS; c++) if (this.p.board.land[c]) this.p.board.born[c] = this.clock - 0.5;
    const kind: ItemKind = id === 'vault' ? 'trail' : id === 'wisps' ? 'sprite' : 'pearl'; for (let i = 0; i < R.goal; i++) this.drop(kind, this.find(2), { ttl: 99 }); this.say(R.name, R.text, 1.5); this.env.sfx('portal'); this.count('realms'); this.count(`realm_${id}`);
  }
  private treasure() { if (!this.realm) return; if (++this.realmN >= REALMS[this.realm].goal) { const R = REALMS[this.realm]; this.gain(R.prize, false, this.head, '#ffe08a', 'Complete', BONUS_X); this.count('realms_won'); this.fill(0.2); this.env.sfx('big-chime'); this.leaveRealm(); } }
  /** Back to exactly the island that was left, a clear way ahead and a moment of protection. */
  leaveRealm() { if (!this.home) return; const won = this.realmN >= REALMS[this.realm!].goal; this.p = this.home; this.home = null; this.realm = null; this.turns.length = 0; this.t = 0; this.shift = 0; this.rescueIfNeeded(); this.recover = RECOVER; this.ring(this.head, 4, '#b8a5df'); if (!won) this.say('Back home', '', 1); this.mysteryT = 46; }
  private rescueIfNeeded() { if (this.block(this.p.dir) || this.blockSolid()) this.rescue(); }
  private blockSolid() { const n = this.board.next(this.head, this.p.dir, this.wrap); return n < 0 || !!(this.board.mask[n] & (BODY | ROCK | GUARD)); }

  // ---- events ---------------------------------------------------------------------------------
  startEvent(id: EventId) { this.event = id; this.lastEvent = id; this.eventLen = this.eventT = EVENTS[id].time; this.pour = 0.4; this.count('events'); this.count(`ev_${id}`); this.say(EVENTS[id].name, EVENTS[id].text, 1.8); this.env.sfx('event'); if (id === 'lantern') for (let i = 0; i < 3; i++) this.drop('peach', this.find(2), { ttl: 13, sky: true }); if (id === 'spirits') for (let i = 0; i < 4; i++) this.drop('sprite', this.find(3)); if (id === 'bloom') { for (let i = 0; i < 6; i++) this.drop('gem', this.find(2)); if (this.rule.stones) for (let i = 0; i < 3; i++) this.raise(this.find(5), true, 2.2); } if (id === 'eclipse') for (let i = 0; i < 2; i++) this.drop('celestial', this.find(3), { ttl: 13 }); if (id === 'festival') { this.drop('egg', this.find(2)); this.drop('pearl', this.find(2)); } }
  private runEvent(dt: number) {
    if (!this.rule.events) return; if (!this.event) { if ((this.nextEvent -= dt) <= 0) { const list = EVENT_IDS.filter((e) => e !== this.lastEvent); this.startEvent(list[(this.r() * list.length) | 0]); } return; }
    if ((this.eventT -= dt) <= 0) { this.event = null; this.nextEvent = this.rule.events * (0.8 + this.r() * 0.4); return; } if ((this.pour -= dt) <= 0) { const e = this.event; this.pour = 1.7; if (e === 'rain') this.drop(this.r() < 0.25 ? 'peach' : 'trail', this.find(1), { ttl: 8, sky: true }); if (e === 'festival' && this.r() < 0.6) this.drop(this.r() < 0.5 ? 'trail' : 'gem', this.find(1), { ttl: 8, sky: true }); if (e === 'lantern' && this.r() < 0.35) this.drop('peach', this.find(2), { ttl: 9, sky: true }); }
  }
  private layTrail() { let c = this.find(3); if (c < 0) return; const id = (this.trailN = (this.trailN % 90) + 1); let n = 0, d = (this.r() * 4) | 0; for (let i = 0; i < 7; i++) { if (!this.drop('trail', c, { seq: id })) break; n++; let next = -1; for (let k = 0; k < 4; k++) { const q = (d + (k ? [1, 3, 2][k - 1] : this.r() < 0.3 ? 1 : 0)) % 4, e = this.board.next(c, q as Dir); if (e >= 0 && this.board.isFree(e)) { next = e; d = q; break; } } if (next < 0) break; c = next; } this.trailSeq = n >= 4 ? id : 0; this.trailLeft = n; if (n >= 4) this.env.sfx('pickup'); }
  private openGate() { const B = this.board, ok = (c: number) => { if (c < 0 || !B.isFree(c)) return false; for (let d = 0; d < 4; d++) { const a = B.next(c, d as Dir); if (a < 0 || B.mask[a] & (ROCK | SOON | GUARD | GATE) || B.next(a, d as Dir) < 0) return false; } return true; }; let a = -1, b = -1; for (let i = 0; i < 14 && b < 0; i++) { const c = this.find(4); if (!ok(c)) continue; if (a < 0) a = c; else if (Math.abs(cx(a) - cx(c)) + Math.abs(cy(a) - cy(c)) > 6) b = c; } if (b < 0) return false; Object.assign(this.p.gate, { on: true, a, b, left: 22, t: 0, used: 9 }); B.mark(a, GATE); B.mark(b, GATE); this.env.sfx('wind'); return true; }
  closeGate() { const G = this.p.gate; if (!G.on) return; G.on = false; this.board.clear(G.a, GATE); this.board.clear(G.b, GATE); }
  addGuard() { const q = this.p.guards.find((g) => !g.on); if (!q) return false; for (let i = 0; i < 10; i++) { const c = this.find(6); if (c < 0 || !this.board.canBlock(c)) continue; const d = ((this.r() * 4) | 0) as Dir; Object.assign(q, { on: true, c, from: c, to: c, d, t: -1.5, out: 0 }); this.board.mark(c, GUARD); this.aim(q); return true; } return false; }
  /** Picks the cell a guardian will step to next, so it can be shown in advance. */
  private aim(q: Guard) { for (let k = 0; k < 2; k++) { const n = this.board.next(q.c, q.d); if (n >= 0 && this.board.isFree(n)) { q.to = n; return; } q.d = ((q.d + 2) % 4) as Dir; } q.to = q.c; }
  private patrol(dt: number) { const h = this.head, d = this.p.dir, a = this.board.next(h, d), b = a < 0 ? -1 : this.board.next(a, d); for (const q of this.p.guards) { if (!q.on) continue; if (q.out > 0) { if ((q.out -= dt) <= 0) q.on = false; continue; } if ((q.t += dt * (0.72 + Math.min(4, this.kingdom) * 0.05)) < 1) continue; q.t = 0; q.from = q.c; const n = q.to; if (n !== q.c && this.board.isFree(n) && n !== a && n !== b) { this.board.clear(q.c, GUARD); q.c = n; this.board.mark(n, GUARD); } this.aim(q); } }

  // ---- time -----------------------------------------------------------------------------------
  protected update(dt: number) {
    this.clock += dt; const R = this.rule; for (const k of ['cold', 'happy', 'evolve'] as const) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt); this.shift += dt; for (const q of this.rings) q.t += dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) { this.combo = 0; this.streakAll = 0; }
    for (const q of this.p.items) { q.t += dt; if (q.got >= 0 && (q.got += dt) > 0.5) q.got = -1; if (!q.on) continue; if ((q.ttl -= dt) <= 0) { if (q.seq && q.seq === this.trailSeq) this.trailSeq = 0; this.lift2(q); continue; } if (q.kind === 'sprite' && (q.hop += dt) > 0.85) { q.hop = 0; q.from = q.c; const s = (this.r() * 4) | 0; for (let k = 0; k < 4; k++) { const n = this.board.next(q.c, ((s + k) % 4) as Dir); if (n >= 0 && this.board.isFree(n)) { const i = this.p.itemAt[q.c]; this.p.itemAt[q.c] = -1; this.board.clear(q.c, ITEM); q.c = n; this.p.itemAt[n] = i; this.board.mark(n, ITEM); break; } } } }
    if (this.realm) { if ((this.realmT -= dt) <= 0) this.leaveRealm(); } else this.tend(dt);
    if (this.awake > 0 && (this.awake -= dt) <= 0) { this.awake = 0; this.recover = Math.max(this.recover, 1); this.env.lift?.(false); this.env.sfx('pw-end'); } else if (this.recover > 0) this.recover = Math.max(0, this.recover - dt);
    // Becoming solid again waits until there is room, but never longer than a moment
    if (this.ghosting) { this.mist = true; this.hang = 0; } else if (this.mist) { this.hang += dt; if (!this.trapped()) this.mist = false; else if (this.hang > GHOST_MAX) { this.untangle(); this.mist = false; } }
    this.t += dt * this.speed; while (this.t >= 1 && !this.over) { const d = this.turns[0] ?? this.p.dir; if (this.wait < GRACE && !this.ghosting && !R.safe && this.block(d)) { this.wait += dt; this.t = 1; break; } this.t -= 1; this.advance(); } if (this.over) return;
    if (this.mods.pull && !this.realm) { const x = cx(this.head), y = cy(this.head); for (const q of this.p.items) if (q.on && ITEMS[q.kind].pull && Math.abs(cx(q.c) - x) + Math.abs(cy(q.c) - y) <= this.mods.pull) { this.eat(q); break; } }
    this.stats.survived = Math.floor(this.elapsed);
  }
  /** True when turning solid now would leave the dragon inside itself or without a way out. */
  trapped() { const B = this.board; if (B.occ[this.head] > 1) return true; for (let d = 0; d < 4; d++) { if (isReverse(this.p.moved, d as Dir)) continue; const n = B.next(this.head, d as Dir, this.wrap); if (n >= 0 && !(B.mask[n] & (ROCK | GUARD | BODY))) return false; } return true; }
  private untangle() { for (let i = 1; i < this.body.length; i++) if (this.body.at(i) === this.head) { this.trim(this.body.length - i); break; } if (this.trapped()) this.rescue(); }
  private tend(dt: number) {
    const R = this.rule, P = this.p, hot = this.opt.mode === 'endless' ? heat(this.elapsed) : -1; this.magic.tick(dt); this.runEvent(dt); const calm = this.awake > 0;
    for (const q of P.rocks) { if (q.gone >= 0 && (q.gone += dt) > 0.6) q.gone = -1; if (!q.on) continue; const was = q.t; q.t += dt; if (was < 0 && q.t >= 0) { P.board.clear(q.c, SOON); if (P.board.mask[q.c]) { q.on = false; P.rockAt[q.c] = -1; } else P.board.mark(q.c, ROCK); } }
    this.patrol(dt); if (P.gate.on) { P.gate.t += dt; P.gate.used += dt; if ((P.gate.left -= dt) <= 0) this.closeGate(); } if (P.mystery.on) { P.mystery.t += dt; if ((P.mystery.left -= dt) <= 0) { P.mystery.on = false; P.board.clear(P.mystery.c, GATE); } }
    if (R.itemGap && (this.itemT -= dt) <= 0) { this.itemT = R.itemGap * (0.75 + this.r() * 0.5); let n = 0; for (const q of P.items) if (q.on && q.kind !== 'apple' && !q.seq) n++; if (n < (R.rich ? 9 : 5)) { let k = weigh(R.rich ? RICH_WEIGHT : ITEM_WEIGHT, this.r()); if (k === 'rebirth' && (!R.revive || this.lotus > 1)) k = 'pearl'; if (k === 'lotus' && R.magic < 0.6) k = 'peach'; if ((k === 'rune' || k === 'berry') && this.r() > R.magic) k = 'peach'; this.drop(k, this.find(3), { power: this.drawPower() }); if (R.magic > 1 && this.r() < 0.3) this.drop('rune', this.find(3), { power: this.drawPower() }); } }
    if ((this.rockT -= dt) <= 0) { this.rockT = 6; let n = 0, g = 0; for (const q of P.rocks) if (q.on) n++; for (const q of P.guards) if (q.on) g++; const k = Math.min(4, this.kingdom), rocks = Math.min(14, hot >= 0 ? hot * 5 : R.stones * (k ? 2 + k * 2 : this.score > 200 ? 2 : 0)), men = Math.min(5, hot >= 0 ? hot * 1.7 : R.guards * k * 0.7); if (!calm && n < Math.floor(rocks)) { const c = this.find(5); if (c >= 0) this.raise(c, this.r() < 0.7); } if (!calm && g < Math.floor(men)) this.addGuard(); }
    if (R.gates && !P.gate.on && (this.gateT -= dt) <= 0) this.gateT = this.openGate() ? 24 : 4; if (R.realms && !P.mystery.on && (this.mysteryT -= dt) <= 0) { const c = this.find(4); if (c >= 0) { this.mysteryT = 50; Object.assign(P.mystery, { on: true, c, left: 13, t: 0, realm: REALM_IDS[(this.r() * 3) | 0] }); P.board.mark(c, GATE); this.env.sfx('wind'); } else this.mysteryT = 5; }
    if (R.itemGap && (this.trailT -= dt) <= 0) { this.trailT = R.rich ? 15 : 27; if (!this.trailSeq) this.layTrail(); } if (this.mods.feast && (this.feastT -= dt) <= 0) { this.feastT = 0.7; if (this.tally('trail') < 8) this.drop('trail', this.find(1), { ttl: 7, sky: true }); } this.ensure();
  }

  // ---- flat version, for browsers without 3D --------------------------------------------------
  protected paint(c: CanvasRenderingContext2D) {
    const B = this.board, sky = ['#183f35', '#4a2c24', '#20243f', '#3a4c68', '#3a2f5c'][this.world]; c.fillStyle = sky; c.fillRect(-20, -20, this.w + 40, this.h + 40); for (let i = 0; i < CELLS; i++) if (B.land[i]) { c.fillStyle = (cx(i) + cy(i)) % 2 ? '#5f9f80' : '#58987a'; c.fillRect(cx(i) * CELL + 1, cy(i) * CELL + 1, CELL - 2, CELL - 2); }
    const dot = (i: number, col: string, r: number) => { glow(c, px(i), py(i), r * 2.6, col, 0.6); c.fillStyle = col; c.beginPath(); c.arc(px(i), py(i), r, 0, 7); c.fill(); }; for (const q of this.p.rocks) if (q.on) { c.globalAlpha = q.t < 0 ? 0.35 : 1; c.fillStyle = q.soft ? '#b8a5df' : '#8a8f88'; c.fillRect(cx(q.c) * CELL + 4, cy(q.c) * CELL + 4, CELL - 8, CELL - 8); c.globalAlpha = 1; } for (const q of this.p.guards) if (q.on && q.out <= 0) { c.fillStyle = '#d8cdb0'; c.fillRect(cx(q.c) * CELL + 3, cy(q.c) * CELL + 3, CELL - 6, CELL - 6); } if (this.p.gate.on) { dot(this.p.gate.a, '#b8a5df', 11); dot(this.p.gate.b, '#8ed8d0', 11); } if (this.p.mystery.on) dot(this.p.mystery.c, '#f0b8ff', 12);
    for (const q of this.p.items) if (q.on && !(q.ttl < 2 && ((this.elapsed * 8) | 0) % 2)) dot(q.c, ITEMS[q.kind].color, q.kind === 'apple' ? 8 : 10); const b = this.body, a = Math.min(1, this.t), at = (i: number) => { const e = b.at(i), f = i + 1 < b.length ? b.at(i + 1) : this.p.tail, far = Math.abs(cx(e) - cx(f)) + Math.abs(cy(e) - cy(f)) > 1; return far ? [px(e), py(e)] : [px(f) + (px(e) - px(f)) * a, py(f) + (py(e) - py(f)) * a]; }; c.globalAlpha = this.misty ? 0.65 : 1;
    for (let i = b.length - 1; i >= 0; i--) { const [x, y] = at(i); c.fillStyle = this.awake > 0 ? '#ffd76a' : i % 2 ? '#3fa57a' : '#4fb88a'; c.beginPath(); c.arc(x, y, i ? 12 : 15, 0, 7); c.fill(); } const [hx, hy] = at(0), d = this.p.dir; c.fillStyle = '#20243f'; for (const s of [-1, 1]) { c.beginPath(); c.arc(hx + DX[d] * 5 + DY[d] * 6 * s, hy + DY[d] * 5 + DX[d] * 6 * s, 3, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
}
