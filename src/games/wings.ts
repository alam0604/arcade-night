import { BaseGame, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { circleRect, clamp } from '../engine/collision';

export type Realm = 'day' | 'spirit' | 'both';
export type GateKind = 'pillar' | 'bamboo' | 'roof' | 'arch' | 'temple' | 'vine' | 'crystal' | 'bridge' | 'screen';
/** A pair of solids with a gap, or for a screen one solid wall that exists in a single world. */
export interface Gate { on: boolean; x: number; w: number; gap: number; size: number; realm: Realm; kind: GateKind; amp: number; ph: number; passed: boolean; id: number }
export interface Pick { on: boolean; x: number; y: number; realm: Realm; kind: 'lantern' | 'feather' | 'moon'; got: boolean }
export interface Wind { on: boolean; x: number; w: number; f: number }
export const BIRD_X = 230, BIRD_R = 17, GROUND = 508;
const GRAV = 1250, FLAP = -395;
export const SWITCH_COST = 0.34, REGEN = 0.13;
export const solidIn = (r: Realm, spirit: boolean) => r === 'both' || (r === 'spirit') === spirit;
export const LANDS = ['Emerald Valley', 'Lantern Village', 'Spirit Forest', 'Celestial Kingdom'];
/** Score at which each land appears. After the last one the journey starts over, faster. */
export const LAND_AT = [0, 350, 900, 1700];
export const landScore = (i: number) => (i < 4 ? LAND_AT[i] : LAND_AT[3] + (i - 3) * 1100);
/** What you meet in each land: things that are always there, and things only one world has. */
const KINDS: { both: GateKind[]; day: GateKind[]; spirit: GateKind[] }[] = [
  { both: ['pillar', 'bamboo', 'bamboo'], day: ['bridge', 'pillar'], spirit: ['vine', 'crystal'] },
  { both: ['arch', 'bamboo', 'bridge'], day: ['roof', 'roof'], spirit: ['arch', 'crystal'] },
  { both: ['vine', 'pillar', 'vine'], day: ['bamboo', 'pillar'], spirit: ['crystal', 'crystal'] },
  { both: ['temple', 'temple', 'arch'], day: ['temple', 'bridge'], spirit: ['crystal', 'crystal'] },
];
const WIDTH: Record<GateKind, number> = { pillar: 76, bamboo: 64, roof: 104, arch: 78, temple: 82, vine: 66, crystal: 72, bridge: 92, screen: 34 };

export default class LanternWings extends BaseGame {
  w = 960; h = 540; override soft = true;
  y = 250; vy = 0; dist = 0; spirit = false; energy = 1; inv = 0; flapT = 9; mix = 0; hurtT = 9; joyT = 9; river = 0; started = false; tilt = 0;
  gates: Gate[] = Array.from({ length: 14 }, (_, i) => ({ on: false, x: 0, w: 70, gap: 250, size: 170, realm: 'both' as Realm, kind: 'bamboo' as GateKind, amp: 0, ph: 0, passed: false, id: i }));
  picks: Pick[] = Array.from({ length: 46 }, () => ({ on: false, x: 0, y: 0, realm: 'both' as Realm, kind: 'lantern' as Pick['kind'], got: false }));
  /** Where each land begins, in course pixels. */
  marks: { x: number; land: number }[] = [{ x: -1e9, land: 0 }];
  nearT = 9; lanterns = 0; feathers = 0;
  winds: Wind[] = Array.from({ length: 3 }, () => ({ on: false, x: 0, w: 0, f: 0 }));
  private nextX = 760; private n = 0; private made = 0; private since = 0; private lastGap = 250;
  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = [5, 3, 2][o.difficulty]; this.fill(); }
  get speed() { return ([170, 200, 235][this.opt.difficulty] + Math.min(110, this.dist / 90)) * (this.river > 0 ? 1.25 : 1); }
  landAt(x: number) { for (let i = this.marks.length - 1; i >= 0; i--) if (this.marks[i].x <= x) return this.marks[i].land; return 0; }
  get land() { return this.landAt(this.dist + BIRD_X) % 4; }
  /** A short prompt, shown only while it is still needed. */
  get hint() { if (!this.started) return 'fly'; if ((this.stats.shifts ?? 0) > 1 || this.over) return ''; const b = this.dist + BIRD_X, q = this.gates.find((k) => k.on && k.kind === 'screen' && k.x > b && k.x - b < 520); return q && solidIn(q.realm, this.spirit) ? 'switch' : ''; }
  get meter() { return this.energy; }
  gateY(g: Gate) { return g.gap + Math.sin(this.elapsed * 1.3 + g.ph) * g.amp; }
  private pick(x: number, y: number, realm: Realm, kind: Pick['kind'] = 'lantern') { const p = this.picks.find((q) => !q.on); if (p) Object.assign(p, { on: true, x, y: clamp(y, 40, GROUND - 40), realm, kind, got: false }); }
  private put(kind: GateKind, x: number, gap: number, size: number, realm: Realm, amp = 0) { const g = this.gates.find((q) => !q.on); if (g) Object.assign(g, { on: true, x, w: WIDTH[kind], gap, size, realm, kind, amp, ph: this.env.rng() * 6, passed: false, id: ++this.n }); }
  /**
   * Builds the course ahead. Three promises keep it fair: gaps move no further than the bird can
   * climb in the time between them, a wall always comes with room to recharge, and when two worlds
   * offer different gaps at one spot, each can be reached.
   */
  private fill() {
    const r = this.env.rng, hard = this.opt.difficulty;
    while (this.nextX < this.dist + 1500) {
      const x = this.nextX, i = this.made++, lvl = Math.min(1, i / 44), size = [205, 182, 164][hard] - lvl * 32, spacing = 305 + r() * 50 - lvl * 18; this.since++; if (this.river > 0) { this.nextX += 200; continue; }
      if (this.score >= landScore(this.marks.length)) { this.marks.push({ x: x - 170, land: this.marks.length }); }
      const K = KINDS[this.landAt(x) % 4], any = (a: GateKind[]) => a[(r() * a.length) | 0];
      if (i > 5 && this.since >= 4 && r() < 0.55) {
        const realm: Realm = r() < 0.5 ? 'day' : 'spirit'; this.since = 0; this.put('screen', x + 60, -999, 0, realm); const y = 170 + r() * 160; this.lastGap = clamp(y, 150, 350); for (let k = 0; k < 4; k++) this.pick(x - 60 + k * 44, y, realm === 'day' ? 'spirit' : 'day'); this.nextX += spacing + 150; continue;
      }
      const reach = Math.min(150, ((spacing - 90) / 345) * 230), lo = 64 + size / 2, hi = GROUND - 44 - size / 2, gap = clamp(this.lastGap + (r() - 0.5) * 2 * reach, lo, hi), roll = r();
      if (i > 12 && roll < 0.14) { // a fork: each world has its own way through
        const up = clamp(gap - 55, lo, hi), dn = clamp(gap + 55, lo, hi), flip = r() < 0.5; this.put(any(K.day), x, flip ? up : dn, size * 0.94, 'day'); this.put(any(K.spirit), x, flip ? dn : up, size * 0.94, 'spirit'); for (let k = -1; k < 2; k++) this.pick(x + k * 40, flip ? dn : up, 'spirit'); this.lastGap = gap;
      } else {
        const only = i > 7 && roll < 0.36, realm: Realm = only ? (roll < 0.25 ? 'day' : 'spirit') : 'both', kind = any(K[realm]), amp = kind === 'bridge' ? 34 : i > 14 && r() < 0.28 ? 24 : 0; this.lastGap = gap; this.put(kind, x, clamp(gap, lo + amp, hi - amp), only ? size * 0.88 : size, realm, amp);
      }
      const m = x + spacing / 2 + 20, a = r(); if (a < 0.45) for (let k = -1; k < 2; k++) this.pick(m + k * 40, gap + (r() - 0.5) * 30 - Math.cos(k) * 30, 'both'); else if (a < 0.75) for (let k = -2; k < 3; k++) this.pick(m + k * 34, 86 + Math.abs(k) * 14, 'spirit');
      if (r() < 0.12) this.pick(m, gap + (r() < 0.5 ? -110 : 110), 'both', 'feather'); if (i > 12 && i % 17 === 0) this.pick(m, 70, 'spirit', 'moon');
      if (i > 6 && r() < 0.16) { const w = this.winds.find((q) => !q.on); if (w) Object.assign(w, { on: true, x: x + 80, w: spacing - 110, f: r() < 0.5 ? -430 : 330 }); }
      this.nextX += spacing;
    }
  }
  flap() { this.started = true; this.vy = FLAP; this.flapT = 0; this.env.sfx('flap'); }
  shift() { if (this.energy < SWITCH_COST) { this.env.sfx('foul'); return false; } this.energy -= SWITCH_COST; this.spirit = !this.spirit; this.env.realm?.(this.spirit); this.count('shifts'); this.env.sfx('shift'); this.parts.burst(BIRD_X, this.y, 26, this.spirit ? '#9fb4ff' : '#ffd98a', 420, 0.8, 5); return true; }
  protected onAction(a: Action, d: boolean) { if (!d) return; if (a === 'fire' || a === 'up') this.flap(); if (a === 'special' || a === 'alt' || a === 'down') this.shift(); }
  protected onPointer(k: PointerKind) { if (k === 'down') this.flap(); }
  private hit() { if (this.inv > 0) return; this.lives--; this.inv = 1.7; this.hurtT = 0; this.combo = 0; this.shake = 14; this.vy = -330; this.env.sfx('hurt'); this.parts.burst(BIRD_X, this.y, 22, '#ffe2a0', 260, 0.8, 6); if (this.lives <= 0) this.finish(false); }
  protected update(dt: number) {
    if (!this.started) { this.y = 250 + Math.sin(this.elapsed * 3) * 9; if (this.elapsed > 2.2) this.flap(); this.flapT += dt; return; }
    for (const k of ['flapT', 'hurtT', 'joyT', 'nearT'] as const) this[k] += dt; this.inv = Math.max(0, this.inv - dt); this.energy = Math.min(1, this.energy + REGEN * dt); this.mix += ((this.spirit ? 1 : 0) - this.mix) * Math.min(1, dt * 5);
    if (this.river > 0 && (this.river -= dt) <= 0) this.nextX = this.dist + 800;
    const v = this.speed; this.dist += v * dt; this.score += v * dt * 0.05; this.vy += GRAV * dt; for (const w of this.winds) if (w.on) { if (this.dist + BIRD_X > w.x && this.dist + BIRD_X < w.x + w.w) this.vy += w.f * dt; if (w.x + w.w < this.dist - 100) w.on = false; }
    this.vy = Math.min(this.vy, 520); this.y += this.vy * dt; if (this.y < 20) { this.y = 20; this.vy = Math.max(0, this.vy); } if (this.y > GROUND - BIRD_R) { this.y = GROUND - BIRD_R; this.hit(); this.vy = -420; } this.tilt += (clamp(this.vy / 620, -0.6, 0.9) - this.tilt) * Math.min(1, dt * 9);
    const bx = this.dist + BIRD_X;
    for (const g of this.gates) {
      if (!g.on) continue; if (g.x + g.w < this.dist - 200) { g.on = false; continue; }
      if (!g.passed && g.x + g.w / 2 < bx - BIRD_R) { g.passed = true; if (!solidIn(g.realm, this.spirit) && g.kind !== 'screen') continue; const room = g.kind === 'screen' ? 99 : g.size / 2 - Math.abs(this.y - this.gateY(g)) - BIRD_R; if (room < 12) { this.nearT = 0; this.score += 5; this.count('closes'); this.float(BIRD_X + 30, this.y - 34, 'Close! +5', '#fff2b8', 20); } this.bumpCombo(); this.count('gates'); const p = 10 * (1 + Math.min(4, Math.floor(this.combo / 8))) + (g.kind === 'screen' ? 20 : 0); this.score += p; if (g.kind === 'screen') { this.count('screens'); this.float(BIRD_X + 40, this.y - 30, `Slipped through +${p}`, '#cfe0ff'); } this.env.sfx('pickup'); }
      if (!solidIn(g.realm, this.spirit) || this.inv > 0 || Math.abs(g.x - bx) > g.w / 2 + 40) continue; const x0 = g.x - g.w / 2;
      if (g.kind === 'screen') { if (circleRect(bx, this.y, BIRD_R - 3, x0, -50, g.w, GROUND + 50)) this.hit(); continue; } const gy = this.gateY(g); if (circleRect(bx, this.y, BIRD_R - 3, x0, -400, g.w, 400 + gy - g.size / 2) || circleRect(bx, this.y, BIRD_R - 3, x0, gy + g.size / 2, g.w, 800)) this.hit(); if (this.over) return;
    }
    for (const p of this.picks) {
      if (!p.on) continue; if (p.x < this.dist - 80) { p.on = false; continue; } if (!solidIn(p.realm, this.spirit) || Math.hypot(p.x - bx, p.y - this.y) > 38) continue; p.on = false; this.joyT = 0;
      if (p.kind === 'lantern') { const q = this.spirit ? 15 : 8; this.score += q; this.lanterns++; this.count('lanterns'); this.energy = Math.min(1, this.energy + 0.025); this.env.sfx('pickup'); this.parts.burst(BIRD_X, this.y, 8, '#ffb04a', 180, 0.5, 4); this.float(BIRD_X + 26, this.y - 26, `+${q}`, '#ffd98a'); }
      else if (p.kind === 'feather') { this.score += 50; this.energy = 1; this.feathers++; this.count('feathers'); this.env.sfx('power'); this.float(BIRD_X + 30, this.y - 34, 'Feather +50', '#ffffff', 24); this.parts.burst(BIRD_X, this.y, 20, '#ffffff', 220, 0.8, 5); }
      else { this.river = 7; this.count('rivers'); for (const g of this.gates) g.on = false; for (const q of this.picks) q.on = false; for (let k = 0; k < 40; k++) this.pick(bx + 240 + k * 42, 250 + Math.sin(k * 0.42) * 120, 'both'); this.say('River of lanterns', 'Follow the light', 1.6); this.env.sfx('big'); }
    }
    this.fill(); const L = 1 + this.landAt(this.dist + BIRD_X); if (L > this.level) { this.level = L; this.say(LANDS[this.land], '', 2.2); this.env.sfx('big'); this.score += 50; } this.stats.x_distance = Math.floor(this.dist / 30); this.stats.x_land = this.level; this.note = this.river > 0 ? 'River of lanterns' : `${this.spirit ? 'Spirit' : 'Day'} world, ${LANDS[this.land]}`;
  }
  protected paint(c: CanvasRenderingContext2D) {
    const m = this.mix, g = c.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, m > 0.5 ? '#141a4a' : '#ffd9b8'); g.addColorStop(1, m > 0.5 ? '#3a3a86' : '#ffb7a0'); c.fillStyle = g; c.fillRect(-20, -20, this.w + 40, this.h + 40); c.fillStyle = m > 0.5 ? '#22306a' : '#8cc7a0'; for (let i = 0; i < 9; i++) { const x = ((i * 190 - this.dist * 0.2) % 1700 + 1700) % 1700 - 300; c.beginPath(); c.moveTo(x, GROUND); c.lineTo(x + 170, 190 + ((i * 53) % 90)); c.lineTo(x + 340, GROUND); c.fill(); } c.fillStyle = m > 0.5 ? '#1a2350' : '#4f9a6a'; c.fillRect(-20, GROUND, this.w + 40, 60);
    for (const q of this.gates) { if (!q.on) continue; const s = solidIn(q.realm, this.spirit), x = q.x - this.dist - q.w / 2, y = this.gateY(q); c.globalAlpha = s ? 1 : 0.22; c.fillStyle = ({ bamboo: '#6fae4a', pillar: '#8f9a86', roof: '#e8b04a', arch: '#d8452e', temple: '#c8c0e0', vine: '#4f9a6a', crystal: '#8f7bea', bridge: '#b8743a', screen: q.realm === 'day' ? '#e0803a' : '#7fa0ff' } as Record<GateKind, string>)[q.kind]; if (q.kind === 'screen') c.fillRect(x, 0, q.w, GROUND); else { c.fillRect(x, -20, q.w, y - q.size / 2 + 20); c.fillRect(x, y + q.size / 2, q.w, GROUND - y); } } c.globalAlpha = 1;
    for (const p of this.picks) if (p.on) { c.globalAlpha = solidIn(p.realm, this.spirit) ? 1 : 0.25; c.fillStyle = p.kind === 'feather' ? '#fff' : p.kind === 'moon' ? '#cfe0ff' : '#ff7a3a'; c.beginPath(); c.ellipse(p.x - this.dist, p.y, p.kind === 'moon' ? 20 : 11, p.kind === 'moon' ? 20 : 14, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (this.inv <= 0 || ((this.inv * 12) | 0) % 2) { c.save(); c.translate(BIRD_X, this.y); c.rotate(this.tilt); c.fillStyle = '#ffd23d'; c.beginPath(); c.ellipse(0, 0, 21, 17, 0, 0, 7); c.fill(); c.fillStyle = '#ff8a3a'; c.beginPath(); c.moveTo(18, -4); c.lineTo(33, 2); c.lineTo(18, 7); c.fill(); c.fillStyle = '#c8901e'; c.beginPath(); c.ellipse(-5, 2, 11, Math.max(3, 10 - this.flapT * 40), -0.4, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(9, -6, 3, 0, 7); c.fill(); c.restore(); }
  }
}
