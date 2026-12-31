import { Box, Circle, RevoluteJoint, Vec2, World as PWorld, type Body } from 'planck';
import { BaseGame, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { clamp } from '../engine/collision';
import { LEVELS, type Guardian, type Level, type Mat } from './furyLevels';

export const S = 40, GROUND_Y = 560;
export const SLING = { x: 4.2, y: 3 };
const VMAX = 20.5, PULL = 3, G = 10;
export const MATS: Record<Mat, { density: number; friction: number; bounce: number; hp: number; pts: number; color: string }> = {
  wood: { density: 0.7, friction: 0.6, bounce: 0.1, hp: 9, pts: 10, color: '#c98a4b' }, ice: { density: 0.85, friction: 0.04, bounce: 0.05, hp: 3.4, pts: 8, color: '#a9e4ff' }, stone: { density: 1.9, friction: 0.8, bounce: 0.05, hp: 34, pts: 22, color: '#9aa3b4' },
};
export const CREW: Record<Guardian, { name: string; r: number; density: number; power: string; color: string }> = {
  fox: { name: 'Ember Fox', r: 0.46, density: 1.7, power: 'Tap: fire burst', color: '#ff7a2f' }, owl: { name: 'Frost Owl', r: 0.44, density: 1.4, power: 'Tap: freeze', color: '#a9e4ff' }, bear: { name: 'Thunder Bear', r: 0.62, density: 2.3, power: 'Tap: shockwave', color: '#8a6bd8' }, hare: { name: 'Wind Hare', r: 0.4, density: 1.7, power: 'Tap: turn to pointer', color: '#dff5e6' }, lynx: { name: 'Crystal Lynx', r: 0.42, density: 1.6, power: 'Tap: split', color: '#ff9ad0' },
};
export interface Piece { body: Body; type: 'block' | 'ball' | 'plank' | 'imp' | 'seal'; mat: Mat; w: number; h: number; hp: number; max: number; burn: number; frozen: boolean; id: number; dead: boolean; flash: number }
export interface Flyer { body: Body; kind: Guardian; r: number; used: boolean; age: number; hit: boolean; mini: boolean; dead: boolean; still: number }
export type FuryPhase = 'aim' | 'fly' | 'clear' | 'fail';

/** Launch velocity for a drag vector, in metres per second. */
export function launchV(dx: number, dy: number) { const d = Math.hypot(dx, dy), k = d > PULL ? PULL / d : 1; return { x: -dx * k * (VMAX / PULL), y: -dy * k * (VMAX / PULL) }; }
/** Uses the same integration step as the physics engine, so the dots are where the guardian will be. */
export function trajectory(vx: number, vy: number, steps: number, dt = 1 / 120) { const out: number[] = []; let x = SLING.x, y = SLING.y; for (let i = 0; i < steps; i++) { vy -= G * dt; x += vx * dt; y += vy * dt; if (y < 0.3) break; if (i % 9 === 8) out.push(x, y); } return out; }
/** Accuracy, destruction and guardians left, blended into one to three stars. */
export function starsFor(accuracy: number, destruction: number, left: number, crew: number) { const v = 0.3 * accuracy + 0.3 * Math.min(1, destruction / 0.5) + 0.4 * (crew > 1 ? left / (crew - 1) : 1); return v >= 0.66 ? 3 : v >= 0.4 ? 2 : 1; }

export default class NordicFury extends BaseGame {
  w = 1280; h = 640;
  world!: PWorld; pieces: Piece[] = []; flyers: Flyer[] = []; statics: { x: number; y: number; w: number; h: number; a: number }[] = [];
  lv = 0; def: Level = LEVELS[0]; phase: FuryPhase = 'aim'; next = 0; drag = { x: -2.1, y: -0.9 }; aiming = false; keyAim = true; slow = 0; t = 0; blocks0 = 1; broken = 0; launched = 0; hits = 0; stars = 0; view = 0; scene = 0; trail: number[] = []; rings: { x: number; y: number; t: number; c: string; r: number }[] = [];
  private uid = 1; private settle = 0; private phaseT = 0; private recent = 0; private queue: (() => void)[] = []; private target = Vec2(20, 2); private spoke = false;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = [5, 3, 2][o.difficulty]; this.load(clamp(Number(o.picks?.level ?? 1) - 1, 0, LEVELS.length - 1)); }
  X(x: number) { return x * S; } Y(y: number) { return GROUND_Y - y * S; }
  get current(): Guardian | null { return this.def.crew[this.next] ?? null; }
  get left() { return this.def.crew.length - this.next; }
  get targets() { return this.pieces.filter((p) => !p.dead && (p.type === 'imp' || p.type === 'seal')); }
  /** Point of interest for a camera that has to follow the action. */
  get focus() { const f = this.flyers[0]; return this.phase === 'fly' && f ? f.body.getPosition().x : this.phase === 'aim' ? (this.aiming ? 7 : 10) : 20; }

  load(i: number) {
    this.lv = i; this.def = LEVELS[i]; this.level = i + 1; this.pieces = []; this.flyers = []; this.statics = []; this.queue = []; this.trail = []; this.next = 0; this.broken = this.launched = this.hits = 0; this.phase = 'aim'; this.phaseT = 0; this.settle = 0; this.slow = 0; this.aiming = false; this.scene++; const d = this.def;
    const w = (this.world = new PWorld({ gravity: Vec2(0, -G), allowSleep: true })), floor = w.createBody();
    const ground = (x0: number, x1: number, f: number) => floor.createFixture({ shape: new Box((x1 - x0) / 2, 1, Vec2((x0 + x1) / 2, -1), 0), friction: f }); if (d.lake) { ground(-20, d.lake[0], 0.7); ground(d.lake[0], d.lake[1], 0.02); ground(d.lake[1], 60, 0.7); } else ground(-20, 60, 0.7);
    for (const [x, y, bw, bh, a = 0] of d.banks ?? []) { const b = w.createBody({ position: Vec2(x, y + bh / 2), angle: (a * Math.PI) / 180 }); b.createFixture({ shape: new Box(bw / 2, bh / 2), friction: 0.35 }); this.statics.push({ x, y: y + bh / 2, w: bw, h: bh, a: (a * Math.PI) / 180 }); }
    for (const [m, x, y, bw, bh, a = 0] of d.blocks) this.add('block', m, x, y + bh / 2, bw, bh, (a * Math.PI) / 180);
    for (const [x, y, r] of d.snowballs ?? []) this.add('ball', 'ice', x, y + r, r * 2, r * 2);
    for (const [x, y] of d.imps) this.add('imp', 'wood', x, y + 0.42, 0.84, 0.84); for (const [x, y] of d.seals ?? []) this.add('seal', 'ice', x, y + 0.5, 0.7, 1);
    if (d.bridge) { const [x0, x1, y, n] = d.bridge, pw = (x1 - x0) / n; let prev: Body = floor; for (let k = 0; k < n; k++) { const p = this.add('plank', 'wood', x0 + pw * (k + 0.5), y, pw * 0.98, 0.26); w.createJoint(new RevoluteJoint({}, prev, p.body, Vec2(x0 + pw * k, y))); prev = p.body; } w.createJoint(new RevoluteJoint({}, prev, floor, Vec2(x1, y))); }
    this.blocks0 = Math.max(1, this.pieces.filter((p) => p.type === 'block' || p.type === 'plank').length);
    for (let k = 0; k < 150; k++) w.step(1 / 120, 8, 4); for (const p of this.pieces) { p.body.setLinearVelocity(Vec2(0, 0)); p.body.setAngularVelocity(0); }
    w.on('post-solve', (c, imp) => {
      const n = Math.max(...(imp.normalImpulses ?? [0])); if (n < 0.9) return; const A = c.getFixtureA().getBody().getUserData() as any, B = c.getFixtureB().getBody().getUserData() as any;
      for (const [a, b] of [[A, B], [B, A]]) { if (a?.piece && !a.piece.dead) { const p = a.piece as Piece, k = b?.flyer ? 1.5 : 0.62; p.hp -= Math.max(0, n * k - (p.type === 'imp' ? 0.7 : 1.1)); if (n > 2) p.flash = 0.12; if (p.hp <= 0) { p.dead = true; this.queue.push(() => this.shatter(p)); } } if (a?.flyer && !a.flyer.hit) { const f = a.flyer as Flyer; f.hit = true; if (b?.piece && !f.mini) this.hits++; this.queue.push(() => { this.env.sfx('hit'); this.shake = Math.max(this.shake, 6); }); } }
    });
    this.say(`${i + 1}. ${d.name}`, d.hint, 2.4); this.note = '';
  }
  private add(type: Piece['type'], mat: Mat, x: number, y: number, w: number, h: number, a = 0): Piece {
    const M = MATS[mat], round = type === 'ball' || type === 'imp', b = this.world.createBody({ type: 'dynamic', position: Vec2(x, y), angle: a, linearDamping: 0.02, angularDamping: type === 'ball' ? 0.05 : 0.3 });
    b.createFixture({ shape: round ? new Circle(w / 2) : new Box(w / 2, h / 2), density: type === 'ball' ? 1.5 : type === 'imp' ? 0.8 : M.density, friction: type === 'ball' ? 0.5 : type === 'imp' ? 0.6 : M.friction, restitution: M.bounce });
    const area = w * h, hp = type === 'imp' ? 2.6 : type === 'seal' ? 5 : type === 'ball' ? 60 : M.hp * clamp(0.6 + area * 0.4, 0.7, 1.7), p: Piece = { body: b, type, mat, w, h, hp, max: hp, burn: 0, frozen: false, id: this.uid++, dead: false, flash: 0 }; b.setUserData({ piece: p }); this.pieces.push(p); return p;
  }
  private shatter(p: Piece) {
    const { x, y } = p.body.getPosition(), px = this.X(x), py = this.Y(y); this.world.destroyBody(p.body); this.pieces.splice(this.pieces.indexOf(p), 1); this.recent++; this.bumpCombo();
    if (p.type === 'imp' || p.type === 'seal') { const v = p.type === 'imp' ? 100 : 80; this.score += v; this.count(p.type === 'imp' ? 'imps' : 'seals'); this.float(px, py - 20, `+${v}`, '#fff3b8', 30); this.env.sfx('clear'); this.parts.burst(px, py, 26, p.type === 'imp' ? '#7a8cff' : '#8ff0ff', 260, 1, 8); if (!this.targets.length) this.slow = 1.1; }
    else { this.broken++; this.count('blocks'); const v = MATS[p.mat].pts; this.score += v; this.env.sfx(p.mat === 'ice' || p.frozen ? 'ice' : 'crack'); this.parts.burst(px, py, 7 + Math.round(p.w * p.h * 4), p.frozen ? '#d8f4ff' : MATS[p.mat].color, 230, 1, 9); this.parts.burst(px, py, 4, '#ffffff', 130, 0.8, 5); }
    if (this.recent >= 4 && this.slow <= 0) { this.slow = 0.7; this.recent = -4; this.count('chains'); this.float(px, py - 60, 'Chain reaction!', '#ffffff', 32); this.score += 50; }
  }
  launch() {
    const kind = this.current; if (this.phase !== 'aim' || !kind) return; const v = launchV(this.drag.x, this.drag.y); if (Math.hypot(v.x, v.y) < 4) return; this.flyers = [this.spawn(kind, SLING.x, SLING.y, v.x, v.y, false)]; this.next++; this.launched++; this.count('launches'); this.phase = 'fly'; this.phaseT = 0; this.settle = 0; this.aiming = false; this.trail = []; this.spoke = false; this.env.sfx('launch');
  }
  private spawn(kind: Guardian, x: number, y: number, vx: number, vy: number, mini: boolean): Flyer { const c = CREW[kind], r = mini ? c.r * 0.62 : c.r, b = this.world.createBody({ type: 'dynamic', bullet: true, position: Vec2(x, y), linearVelocity: Vec2(vx, vy), angularDamping: 1.2 }); b.createFixture({ shape: new Circle(r), density: c.density, friction: 0.5, restitution: 0.22, filterGroupIndex: -2 }); const f: Flyer = { body: b, kind, r, used: mini, age: 0, hit: false, mini, dead: false, still: 0 }; b.setUserData({ flyer: f }); return f; }
  ability() {
    const f = this.flyers[0]; if (this.phase !== 'fly' || !f || f.used || f.dead) return; f.used = true; this.count('powers'); const { x, y } = f.body.getPosition(), v = f.body.getLinearVelocity(), ring = (c: string, r: number) => this.rings.push({ x, y, t: 0, c, r }), near = (r: number) => this.pieces.filter((p) => !p.dead && Math.hypot(p.body.getPosition().x - x, p.body.getPosition().y - y) < r + Math.min(p.w, p.h) / 2);
    const push = (r: number, k: number) => { for (const p of near(r)) { const q = p.body.getPosition(), dx = q.x - x, dy = q.y - y, d = Math.max(0.5, Math.hypot(dx, dy)), j = (k * p.body.getMass() * (1 - Math.min(0.85, d / r / 1.2))) / d; p.body.applyLinearImpulse(Vec2(dx * j, dy * j + p.body.getMass() * k * 0.15), q, true); } };
    if (f.kind === 'fox') { ring('#ff8a3a', 3); for (const p of near(3)) if (p.mat === 'wood') { p.burn = 1.6; if (p.type !== 'imp') p.hp = Math.min(p.hp, p.max * 0.22); else p.hp -= 1.4; } push(3, 5); this.parts.burst(this.X(x), this.Y(y), 40, '#ff8a3a', 420, 0.8, 9); this.env.sfx('fire'); }
    if (f.kind === 'owl') { ring('#bfeeff', 3.2); for (const p of near(3.2)) { p.frozen = true; p.hp = Math.min(p.hp, p.type === 'imp' ? 0.8 : 1.2); p.body.getFixtureList()!.setFriction(0.1); } this.parts.burst(this.X(x), this.Y(y), 36, '#d8f4ff', 320, 1, 7); this.env.sfx('ice'); }
    if (f.kind === 'bear') { ring('#c9a2ff', 4); push(4, 13); for (const p of near(3)) p.hp -= 3; f.body.setLinearVelocity(Vec2(v.x * 0.6, -12)); this.shake = 22; this.parts.burst(this.X(x), this.Y(y), 40, '#c9a2ff', 520, 0.8, 8); this.env.sfx('boom'); }
    if (f.kind === 'hare') { ring('#c8ffe0', 1.6); const dx = this.target.x - x, dy = this.target.y - y, d = Math.hypot(dx, dy) || 1; f.body.setLinearVelocity(Vec2((dx / d) * 21, (dy / d) * 21)); this.env.sfx('wind'); this.parts.burst(this.X(x), this.Y(y), 20, '#c8ffe0', 260, 0.7, 6); }
    if (f.kind === 'lynx') { ring('#ffb0dc', 1.8); const sp = Math.hypot(v.x, v.y), a = Math.atan2(v.y, v.x); for (const o of [-0.2, 0.2]) this.flyers.push(this.spawn('lynx', x, y, Math.cos(a + o) * sp * 1.1, Math.sin(a + o) * sp * 1.1, true)); this.env.sfx('zap'); this.parts.burst(this.X(x), this.Y(y), 24, '#ffb0dc', 320, 0.8, 6); }
    this.queue.push(() => { for (const p of [...this.pieces]) if (p.hp <= 0 && !p.dead) { p.dead = true; this.shatter(p); } });
  }
  grabs(x: number, y: number) { return this.phase !== 'aim' || Math.hypot(x / S - SLING.x, (GROUND_Y - y) / S - SLING.y) < 2.6; }
  private aim(x: number, y: number) { let dx = x / S - SLING.x, dy = (GROUND_Y - y) / S - SLING.y; const d = Math.hypot(dx, dy); if (d > PULL) { dx *= PULL / d; dy *= PULL / d; } if (dx > -0.15) dx = -0.15; this.drag = { x: dx, y: dy }; }
  protected onPointer(k: PointerKind, x: number, y: number) {
    this.target = Vec2(x / S, (GROUND_Y - y) / S); if (this.phase === 'fly') { if (k === 'down') this.ability(); return; } if (this.phase !== 'aim') return;
    if (k === 'down') { this.aiming = true; this.keyAim = false; this.aim(x, y); } else if (k === 'move' && this.aiming) this.aim(x, y); else if (k === 'up' && this.aiming) { this.aiming = false; this.keyAim = true; if (Math.hypot(this.drag.x, this.drag.y) > 0.6) this.launch(); }
  }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'fire' || a === 'special') { if (this.phase === 'aim') { if (a === 'fire') this.launch(); } else { const t = this.targets[0]; if (t) this.target = Vec2(t.body.getPosition().x, t.body.getPosition().y); this.ability(); } } if (a === 'alt' && this.phase === 'aim') { this.load(this.lv); } }
  protected update(real: number) {
    const dt = real * (this.slow > 0 ? 0.28 : 1); this.slow = Math.max(0, this.slow - real); this.recent = Math.max(0, this.recent - real * 3); this.t += dt; this.phaseT += dt; for (const r of this.rings) r.t += dt; if (this.rings.length && this.rings[0].t > 0.7) this.rings.shift();
    if (this.phase === 'aim') { const r = (this.held.has('up') ? 1 : 0) - (this.held.has('down') ? 1 : 0), p = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0); if (r || p) { this.keyAim = true; const a = clamp(Math.atan2(-this.drag.y, -this.drag.x) + r * real * 0.7, -0.35, 1.45), d = clamp(Math.hypot(this.drag.x, this.drag.y) + p * real * 1.4, 0.8, PULL); this.drag = { x: -Math.cos(a) * d, y: -Math.sin(a) * d }; } }
    this.world.step(dt, 8, 4); const q = this.queue; this.queue = []; for (const f of q) f();
    for (const p of [...this.pieces]) { p.flash = Math.max(0, p.flash - dt); if (p.burn > 0) { p.burn -= dt; p.hp -= dt * (p.type === 'imp' ? 1 : p.max * 0.12); if (Math.random() < dt * 9) { const b = p.body.getPosition(); this.parts.burst(this.X(b.x), this.Y(b.y), 1, '#ffb04a', 90, 0.7, 6); } if (p.hp <= 0) { this.shatter(p); continue; } } const b = p.body.getPosition(); if (b.x < -8 || b.x > 44 || b.y < -4) { if (p.type === 'imp' || p.type === 'seal') p.hp = 0; this.shatter(p); } }
    for (const f of [...this.flyers]) { f.age += dt; const v = f.body.getLinearVelocity(), b = f.body.getPosition(); if (!f.hit && !f.mini && Math.floor(f.age * 25) > this.trail.length / 2) this.trail.push(b.x, b.y); f.still = Math.hypot(v.x, v.y) < 0.7 ? f.still + dt : 0; if (f.age > 7 || f.still > 0.8 || b.x > 42 || b.x < -8) { this.parts.burst(this.X(b.x), this.Y(b.y), 12, '#ffffff', 120, 0.7, 6); this.world.destroyBody(f.body); this.flyers.splice(this.flyers.indexOf(f), 1); } }
    if (this.phase === 'fly') {
      if (!this.targets.length) { this.phase = 'clear'; this.phaseT = 0; }
      else if (!this.flyers.length) { let moving = false; for (const p of this.pieces) { const v = p.body.getLinearVelocity(); if (p.body.isAwake() && Math.hypot(v.x, v.y) > 0.35) moving = true; } this.settle = moving ? 0 : this.settle + dt; if (this.settle > 0.35 || this.phaseT > 11) { if (this.next < this.def.crew.length) { this.phase = 'aim'; this.phaseT = 0; this.combo = 0; } else { this.phase = 'fail'; this.phaseT = 0; this.combo = 0; this.say('Not this time', this.lives > 1 ? 'Building it again' : '', 1.6); this.env.sfx('hurt'); } } }
    } else if (this.phase === 'clear' && !this.spoke && this.phaseT > 0.9) {
      this.spoke = true; this.stars = starsFor(this.launched ? this.hits / this.launched : 1, this.broken / this.blocks0, this.left, this.def.crew.length); this.stats[`x_s${this.lv + 1}`] = Math.max(this.stats[`x_s${this.lv + 1}`] ?? 0, this.stars); this.stats.x_level = Math.max(this.stats.x_level ?? 0, this.lv + 2); this.count('cleared'); if (this.stars === 3) this.count('perfect'); this.score += this.left * 120 + this.stars * 100; this.say('★'.repeat(this.stars) + '☆'.repeat(3 - this.stars), `${this.left ? `${this.left} left over +${this.left * 120}` : this.def.name}`, 2); this.env.sfx('big');
    } else if (this.phase === 'clear' && this.phaseT > 3.2) { if (this.lv + 1 >= LEVELS.length) this.finish(true); else this.load(this.lv + 1); }
    else if (this.phase === 'fail' && this.phaseT > 1.7) { this.lives--; if (this.lives <= 0) this.finish(false); else this.load(this.lv); }
    this.note = this.phase === 'fly' && this.flyers[0] ? (this.flyers[0].used ? CREW[this.flyers[0].kind].name : CREW[this.flyers[0].kind].power) : this.current ? `${CREW[this.current].name}, ${this.left} left` : '';
  }
  get dots() { if (this.phase !== 'aim') return []; const v = launchV(this.drag.x, this.drag.y); return trajectory(v.x, v.y, 260); }
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, '#0d1d44'); g.addColorStop(0.6, '#2f6d8a'); g.addColorStop(1, '#e6f2ff'); c.fillStyle = g; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = '#eef6ff'; c.fillRect(-20, GROUND_Y, this.w + 40, 120); if (this.def.lake) { c.fillStyle = '#9fdcf2'; c.fillRect(this.X(this.def.lake[0]), GROUND_Y, this.X(this.def.lake[1]) - this.X(this.def.lake[0]), 14); }
    const box = (x: number, y: number, w: number, h: number, a: number, f: string, round = false) => { c.save(); c.translate(this.X(x), this.Y(y)); c.rotate(-a); c.fillStyle = f; c.strokeStyle = 'rgba(20,24,50,.55)'; c.lineWidth = 3; c.beginPath(); if (round) c.arc(0, 0, (w / 2) * S, 0, 7); else c.rect((-w / 2) * S, (-h / 2) * S, w * S, h * S); c.fill(); c.stroke(); c.restore(); };
    for (const s of this.statics) box(s.x, s.y, s.w, s.h, s.a, '#dbe9f7'); for (const p of this.pieces) { const b = p.body.getPosition(); box(b.x, b.y, p.w, p.h, p.body.getAngle(), p.type === 'imp' ? '#5b6ee0' : p.type === 'seal' ? '#38e0ff' : p.type === 'ball' ? '#ffffff' : p.frozen ? '#d8f4ff' : p.burn > 0 ? '#ff8a3a' : MATS[p.mat].color, p.type === 'imp' || p.type === 'ball'); }
    c.fillStyle = '#7a4a2a'; c.fillRect(this.X(SLING.x) - 6, this.Y(SLING.y), 12, SLING.y * S); const d = this.dots; c.fillStyle = '#fff'; for (let i = 0; i < d.length; i += 2) { c.beginPath(); c.arc(this.X(d[i]), this.Y(d[i + 1]), 3.4, 0, 7); c.fill(); } if (this.phase === 'aim' && this.current) box(SLING.x + this.drag.x, SLING.y + this.drag.y, CREW[this.current].r * 2, 1, 0, CREW[this.current].color, true); for (const f of this.flyers) { const b = f.body.getPosition(); box(b.x, b.y, f.r * 2, 1, 0, CREW[f.kind].color, true); }
    for (const r of this.rings) { c.strokeStyle = r.c; c.globalAlpha = 1 - r.t / 0.7; c.lineWidth = 6; c.beginPath(); c.arc(this.X(r.x), this.Y(r.y), r.r * S * Math.min(1, r.t * 3), 0, 7); c.stroke(); } c.globalAlpha = 1;
  }
}
