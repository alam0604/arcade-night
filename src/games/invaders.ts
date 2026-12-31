import { BaseGame, W, H, glow, heat, type Action, type GameEnv, type GameOptions, type PointerKind } from '../engine/base';
import { boxHit, clamp, lerp } from '../engine/collision';
import { drawPickup, drawSprite, type SpriteName } from './sprites';

interface Enemy { on: boolean; kind: SpriteName; hp: number; i: number; n: number; x: number; y: number; dive: number; dx: number; pts: number; color: string; flash: number }
interface Shot { on: boolean; x: number; y: number; vx: number; vy: number; dmg: number; r: number; pierce: boolean }
interface Drop { on: boolean; x: number; y: number; kind: DropKind }
type DropKind = 'W' | 'R' | 'S' | 'N';

export const FORMATIONS = ['ranks', 'arrow', 'wheel', 'river', 'pincer'] as const;
export type Formation = (typeof FORMATIONS)[number];
const DROP_COLOR: Record<DropKind, string> = { W: '#ff3d9a', R: '#ffd23d', S: '#3df0ff', N: '#b48cff' };
const DROP_TEXT: Record<DropKind, string> = { W: 'Weapon up', R: 'Rapid fire', S: 'Shield', N: 'Nova charge' };
const FOES: { kind: SpriteName; color: string; pts: number }[] = [
  { kind: 'mask', color: '#ff3d9a', pts: 30 }, { kind: 'moth', color: '#a06bff', pts: 20 },
  { kind: 'kasa', color: '#3d9bff', pts: 15 }, { kind: 'lantern', color: '#3df0ff', pts: 10 },
];

/** Where enemy i of n sits at time t. Pure, so formations can be tested without a canvas. */
export function formationPos(f: Formation, i: number, n: number, t: number): [number, number] {
  const cx = W / 2;
  switch (f) {
    case 'ranks': { const cols = 8, c = i % cols, r = (i / cols) | 0; return [cx + (c - 3.5) * 50 + Math.sin(t * 0.8) * 62, 110 + r * 44 + Math.min(150, t * 5)]; }
    case 'arrow': { const r = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), c = i - (r * (r + 1)) / 2; return [cx + (c - r / 2) * 52 + Math.sin(t) * 70, 90 + (6 - r) * 38 + Math.min(120, t * 5)]; }
    case 'wheel': { const inner = i < n / 3, k = inner ? n / 3 : (n * 2) / 3, a = (i / k) * Math.PI * 2 + t * (inner ? -0.9 : 0.6), R = inner ? 66 : 142; return [cx + Math.cos(a) * R + Math.sin(t * 0.5) * 50, 250 + Math.sin(a) * R * 0.8]; }
    case 'river': { const lane = i % 3, p = i / n; return [cx + Math.sin(t * 0.9 + p * 7 + lane * 0.5) * 200, 100 + lane * 62 + Math.cos(t * 0.9 + p * 7) * 30 + p * 60]; }
    case 'pincer': { const s = i % 2 ? 1 : -1, k = i >> 1, c = k % 3, r = (k / 3) | 0; return [cx + s * (80 + c * 44 + Math.sin(t * 0.9) * 50), 110 + r * 46 + Math.min(150, t * 5) + Math.sin(t * 1.4 + c) * 12]; }
  }
}
export const isBossWave = (w: number) => w % 3 === 0;
export const comboMult = (combo: number) => 1 + Math.min(7, Math.floor(combo / 6));

export default class NeonInvaders extends BaseGame {
  px = W / 2; py = 640;
  weapon = 1; shield = 0; rapid = 0; nova = 1; wave = 0;
  enemies: Enemy[] = Array.from({ length: 40 }, () => ({ on: false, kind: 'mask' as SpriteName, hp: 1, i: 0, n: 1, x: 0, y: 0, dive: 0, dx: 0, pts: 10, color: '', flash: 0 }));
  shots: Shot[] = Array.from({ length: 90 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, dmg: 1, r: 3, pierce: false }));
  foeShots: Shot[] = Array.from({ length: 160 }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, dmg: 1, r: 5, pierce: false }));
  drops: Drop[] = Array.from({ length: 8 }, () => ({ on: false, x: 0, y: 0, kind: 'W' as DropKind }));
  boss: { hp: number; max: number; x: number; y: number; t: number; phase: number; flash: number } | null = null;
  form: Formation = 'ranks';
  private waveT = 0; private cool = 0; inv = 0; private comboT = 0; private gap = 1.2; private fireT = 1.5; private diveT = 4;
  private target: number | null = null;
  /** One unbroken stream: new invaders replace the fallen, and the formation bends without a pause. */
  readonly endless = this.opt.mode === 'endless'; private feedT = 0; private bossT = 70; private form0 = 0;
  private stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() }));

  constructor(o: GameOptions, e: GameEnv) { super(o, e); this.lives = [4, 3, 2][o.difficulty]; if (this.endless) { this.form = 'river'; for (let i = 0; i < 9; i++) this.enlist(i); } }
  private get hard() { if (this.endless) return Math.min(3.2, 0.5 + heat(this.elapsed) * 0.8); return [0.75, 1, 1.35][this.opt.difficulty] * (1 + this.wave * 0.06); }

  private shoot(pool: Shot[], x: number, y: number, vx: number, vy: number, r = 4, dmg = 1, pierce = false) {
    const s = pool.find((b) => !b.on); if (!s) return;
    s.on = true; s.x = x; s.y = y; s.vx = vx; s.vy = vy; s.r = r; s.dmg = dmg; s.pierce = pierce;
  }
  private enlist(i: number) { const f = FOES[i % 4]; Object.assign(this.enemies[i], { on: true, kind: f.kind, color: f.color, pts: f.pts, hp: 1 + (i % 4 === 0 && this.wave > 5 ? 1 : 0) + Math.min(3, Math.floor(this.wave / 7)), i, n: 30, x: W / 2 + (this.env.rng() - 0.5) * 420, y: -40 - this.env.rng() * 60, dive: 0, dx: 0, flash: 0 }); }
  /** Keeps the sky filled. "wave" is only the heat here: it climbs smoothly and is never shown. */
  private stream(dt: number, alive: number) {
    const h = heat(this.elapsed); this.wave = Math.min(32, h * 9);
    const turn = Math.floor(this.elapsed / 26); if (turn !== this.form0) { this.form0 = turn; this.form = (['river', 'arrow', 'wheel', 'ranks', 'pincer'] as const)[turn % 5]; this.waveT = 0; }
    if (this.boss) return;
    if ((this.bossT -= dt) <= 0) { this.bossT = 80; const hp = Math.round(40 + this.wave * 12); this.boss = { hp, max: hp, x: W / 2, y: -80, t: 0, phase: 0, flash: 0 }; this.say('Boss incoming', 'Aim for the eye'); this.env.sfx('big'); return; }
    if ((this.feedT -= dt) > 0 || alive >= Math.min(30, 9 + h * 11)) return;
    this.feedT = Math.max(0.1, 0.7 - h * 0.25); for (let i = 0; i < 30; i++) if (!this.enemies[i].on) { this.enlist(i); break; }
  }
  startWave() {
    this.wave++; this.level = this.wave; this.waveT = 0; this.diveT = 3.5; this.fireT = 1.4;
    if (isBossWave(this.wave)) {
      const hp = Math.round((38 + this.wave * 10) * [0.7, 1, 1.4][this.opt.difficulty]);
      this.boss = { hp, max: hp, x: W / 2, y: -80, t: 0, phase: 0, flash: 0 };
      this.say('Boss incoming', 'Aim for the eye'); this.env.sfx('big');
      return;
    }
    this.form = FORMATIONS[(this.wave - 1 - Math.floor(this.wave / 3)) % FORMATIONS.length];
    const n = this.form === 'ranks' ? 32 : this.form === 'arrow' ? 28 : 30;
    for (let i = 0; i < n; i++) {
      const row = this.form === 'ranks' ? (i / 8) | 0 : i % 4, f = FOES[row], e = this.enemies[i];
      Object.assign(e, { on: true, kind: f.kind, color: f.color, pts: f.pts, hp: 1 + (row === 0 && this.wave > 3 ? 1 : 0) + Math.floor(this.wave / 5), i, n, x: W / 2, y: -60, dive: 0, dx: 0, flash: 0 });
    }
    this.say(`Wave ${this.wave}`, '', 1);
  }
  protected onAction(a: Action, d: boolean) { if (d && (a === 'special' || a === 'alt')) this.useNova(); if (d && a !== 'fire') this.target = null; }
  protected onPointer(k: PointerKind, x: number) { this.target = k === 'up' ? null : x; if (k === 'up') this.held.delete('fire'); else this.held.add('fire'); }

  useNova() {
    if (this.nova <= 0) return;
    this.nova--; this.shake = 14; this.env.sfx('boom'); this.count('novas');
    for (const s of this.foeShots) if (s.on) { s.on = false; this.parts.burst(s.x, s.y, 2, '#b48cff', 80, 0.4, 3); }
    this.parts.burst(this.px, this.py, 90, '#b48cff', 620, 0.9, 6);
    for (const e of this.enemies) if (e.on && e.y > 0) this.damage(e, 2);
    if (this.boss) this.hitBoss(14);
  }
  private kill(e: Enemy) {
    e.on = false; this.bumpCombo(); this.comboT = 2.2; this.count('kills');
    const m = comboMult(this.combo), pts = e.pts * m * (e.dive > 0 ? 2 : 1);
    this.score += pts;
    this.float(e.x, e.y, m > 1 ? `${pts}  x${m}` : `${pts}`, e.color);
    this.parts.burst(e.x, e.y, 14, e.color, 230, 0.6, 5); this.env.sfx('hit');
    if (this.env.rng() < 0.09) this.drop(e.x, e.y);
  }
  private damage(e: Enemy, d: number) { e.hp -= d; e.flash = 0.08; if (e.hp <= 0) this.kill(e); }
  private drop(x: number, y: number, kind?: DropKind) {
    const d = this.drops.find((p) => !p.on); if (!d) return;
    d.on = true; d.x = x; d.y = y; d.kind = kind ?? (['W', 'R', 'S', 'N', 'W'] as DropKind[])[(this.env.rng() * 5) | 0];
  }
  private hitBoss(d: number) {
    const b = this.boss; if (!b || b.y < 60) return;
    b.hp -= d; b.flash = 0.06; this.score += 5;
    if (b.hp > 0) return;
    this.boss = null; this.count('bosses'); const prize = 1000 + Math.round(this.wave) * 200; this.score += prize; if (this.endless && this.lives < 5) { this.lives++; this.float(this.px, this.py - 40, 'Extra life', '#ffffff', 22); } this.shake = 22; this.env.sfx('boom'); this.env.sfx('big');
    this.float(b.x, b.y, `Boss down +${prize}`, '#ffd23d', 28);
    for (const c of ['#ff3d9a', '#3df0ff', '#ffd23d', '#fff']) this.parts.burst(b.x, b.y, 45, c, 460, 1.3, 8);
    for (const s of this.foeShots) s.on = false;
    this.drop(b.x - 40, b.y, 'W'); this.drop(b.x + 40, b.y, 'N');
  }
  private hurt() {
    if (this.inv > 0) return;
    if (this.shield > 0) { this.shield = 0; this.inv = 1; this.env.sfx('hit'); this.parts.burst(this.px, this.py, 26, '#3df0ff', 260); return; }
    this.lives--; this.inv = 2; this.combo = 0; this.weapon = Math.max(1, this.weapon - 1); this.shake = 16; this.env.sfx('hurt');
    this.parts.burst(this.px, this.py, 40, '#3df0ff', 320, 0.9, 6);
    if (this.lives <= 0) this.finish(false);
  }
  private bossAttack(dt: number) {
    const b = this.boss!; b.t += dt; b.flash -= dt;
    b.y = lerp(b.y, 150, dt * 1.4); b.x = W / 2 + Math.sin(b.t * 0.7) * 150;
    b.phase = b.hp > b.max * 0.66 ? 0 : b.hp > b.max * 0.33 ? 1 : 2;
    this.fireT -= dt * this.hard;
    if (this.fireT > 0 || b.t < 1.6) return;
    const v = 170 + this.wave * 6;
    if (b.phase === 0) { for (let i = -3; i <= 3; i++) this.shoot(this.foeShots, b.x, b.y + 50, Math.sin(i * 0.26) * v, Math.cos(i * 0.26) * v, 6); this.fireT = 1.35; }
    else if (b.phase === 1) { const a = Math.atan2(this.py - b.y, this.px - b.x); for (const s of [-60, 60]) this.shoot(this.foeShots, b.x + s, b.y + 40, Math.cos(a) * v * 1.35, Math.sin(a) * v * 1.35, 6); this.fireT = 0.42; }
    else { for (let k = 0; k < 2; k++) { const a = b.t * 2.6 + k * Math.PI; this.shoot(this.foeShots, b.x, b.y + 20, Math.cos(a) * v * 0.9, Math.abs(Math.sin(a)) * v * 0.9 + 40, 6); } this.fireT = 0.13; }
  }
  protected update(dt: number) {
    for (const s of this.stars) { s.y += s.z * 70 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
    // Player
    const dir = (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    if (dir) this.px += dir * 360 * dt; else if (this.target !== null) this.px += clamp(this.target - this.px, -620 * dt, 620 * dt);
    this.px = clamp(this.px, 26, W - 26);
    this.inv = Math.max(0, this.inv - dt); this.rapid = Math.max(0, this.rapid - dt); this.cool -= dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    if (this.held.has('fire') && this.cool <= 0) {
      this.cool = this.rapid > 0 ? 0.1 : 0.2; this.env.sfx('shoot');
      const v = -640, y = this.py - 24, w = this.weapon;
      if (w === 1) this.shoot(this.shots, this.px, y, 0, v);
      else { this.shoot(this.shots, this.px - 9, y, 0, v); this.shoot(this.shots, this.px + 9, y, 0, v); }
      if (w >= 3) for (const s of [-1, 1]) this.shoot(this.shots, this.px + s * 14, y, s * 120, v);
      if (w >= 4) this.shoot(this.shots, this.px, y, 0, v * 1.2, 7, 2, true);
    }
    // Waves
    const alive = this.enemies.reduce((n, e) => n + (e.on ? 1 : 0), 0);
    if (this.endless) this.stream(dt, alive); else if (!alive && !this.boss) {
      if ((this.gap -= dt) <= 0) { if (this.wave > 0) { this.score += 100 * this.wave; this.count('waves'); } this.startWave(); this.gap = 1.2; }
    }
    this.waveT += dt;
    this.diveT -= dt * this.hard; this.fireT -= this.boss ? 0 : dt * this.hard;
    const pick = () => { let k = (this.env.rng() * alive) | 0; return this.enemies.find((e) => e.on && k-- === 0); };
    if (alive && !this.boss && this.fireT <= 0) { this.fireT = 0.65 + alive * 0.012; const e = pick(); if (e && e.y > 0 && e.y < 520) this.shoot(this.foeShots, e.x, e.y + 14, (this.px - e.x) * 0.12, 220 + this.wave * 8, 5); }
    if (alive && this.diveT <= 0) { this.diveT = 2.4; const e = pick(); if (e && !e.dive) { e.dive = 0.001; e.dx = this.px; } }
    const speed = this.endless ? 1 : 1 + (1 - alive / 32) * 0.7; // fewer left, faster they move: the 1978 quirk, kept on purpose
    for (const e of this.enemies) {
      if (!e.on) continue;
      e.flash -= dt;
      const [fx, fy] = formationPos(this.form, e.i, e.n, this.waveT * speed);
      if (e.dive > 0) {
        e.dive += dt * 0.55 * this.hard;
        const t = e.dive, down = Math.min(1, t);
        e.x = lerp(fx, e.dx, Math.sin(down * Math.PI * 0.5)) + Math.sin(t * 9) * 34; e.y = lerp(fy, H + 40, down * down);
        if (t >= 1) { e.dive = 0; e.y = -40; }
      } else { e.x = lerp(e.x, fx, Math.min(1, dt * 4)); e.y = lerp(e.y, fy, Math.min(1, dt * 4)); }
      if (boxHit(e.x, e.y, 14, 12, this.px, this.py, 14, 14)) { this.kill(e); this.hurt(); }
    }
    if (this.boss) this.bossAttack(dt);
    // Shots
    for (const s of this.shots) {
      if (!s.on) continue;
      s.x += s.vx * dt; s.y += s.vy * dt; if (s.y < -20) { s.on = false; continue; }
      if (this.boss && boxHit(s.x, s.y, s.r, 8, this.boss.x, this.boss.y, 74, 44)) { this.parts.burst(s.x, s.y, 3, '#fff', 120, 0.25, 3); const d = s.dmg; s.on = false; this.hitBoss(d); continue; }
      for (const e of this.enemies) if (e.on && boxHit(s.x, s.y, s.r, 8, e.x, e.y, 17, 14)) { this.damage(e, s.dmg); if (!s.pierce) { s.on = false; break; } }
    }
    for (const s of this.foeShots) {
      if (!s.on) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y > H + 20 || s.y < -20 || s.x < -20 || s.x > W + 20) { s.on = false; continue; }
      if (boxHit(s.x, s.y, s.r - 1, s.r - 1, this.px, this.py, 9, 12)) { s.on = false; this.hurt(); }
    }
    for (const d of this.drops) {
      if (!d.on) continue;
      d.y += 130 * dt; if (d.y > H + 20) d.on = false;
      if (boxHit(d.x, d.y, 13, 13, this.px, this.py, 24, 20)) {
        d.on = false; this.env.sfx('power'); this.float(d.x, d.y - 20, DROP_TEXT[d.kind], DROP_COLOR[d.kind]); this.count('pickups');
        if (d.kind === 'W') this.weapon = Math.min(4, this.weapon + 1); else if (d.kind === 'R') this.rapid = 8; else if (d.kind === 'S') this.shield = 1; else this.nova = Math.min(3, this.nova + 1);
      }
    }
    this.note = `Weapon ${this.weapon} of 4, Nova ${this.nova}`;
  }
  protected extras(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, f: string) {
    if (this.boss) { const [x0, y] = P(110, 18), [x1] = P(430, 18); c.fillStyle = 'rgba(10,4,30,.8)'; c.fillRect(x0 - 3, y - 3, x1 - x0 + 6, 14 * k + 6); c.fillStyle = '#ff2f62'; c.fillRect(x0, y, (x1 - x0) * Math.max(0, this.boss.hp / this.boss.max), 14 * k); c.fillStyle = '#fff'; c.font = `${Math.round(17 * k)}px ${f}`; c.fillText('Lantern King', (x0 + x1) / 2, y + 34 * k); }
    if (this.combo > 5) { const [x, y] = P(this.px, this.py + 46); c.fillStyle = '#ffd23d'; c.font = `${Math.round(20 * k)}px ${f}`; c.fillText(`x${comboMult(this.combo)}`, x, y); }
  }
  protected paint(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0626'); g.addColorStop(0.6, '#1b0c4a'); g.addColorStop(1, '#3a1068');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    for (const s of this.stars) { c.globalAlpha = Math.min(1, s.z); c.fillStyle = s.z > 0.9 ? '#3df0ff' : '#b7a6ff'; c.fillRect(s.x, s.y, s.z * 2, s.z * 5); }
    c.globalAlpha = 1;
    // Skyline parallax
    for (let L = 0; L < 2; L++) { c.fillStyle = L ? '#120734' : '#240d55'; for (let i = 0; i < 16; i++) { const h = 40 + ((i * 53 + L * 31) % 70), x = i * 40 - (this.px * (0.04 + L * 0.05)); c.fillRect(x, H - h + L * 26, 34, h); if (L) { c.fillStyle = '#ff3d9a'; if (i % 3 === 0) c.fillRect(x + 8, H - h + 40, 4, 16); c.fillStyle = '#120734'; } } }
    const fr = (this.elapsed * 3) | 0;
    for (const e of this.enemies) if (e.on) { glow(c, e.x, e.y, 34, e.color, 0.35); drawSprite(c, e.kind, fr + e.i, e.x, e.y, 34, e.flash > 0 ? '#fff' : e.color, '#fff'); }
    const b = this.boss;
    if (b) {
      glow(c, b.x, b.y, 150, '#ff3d9a', 0.5); drawSprite(c, 'boss', 0, b.x, b.y, 150, b.flash > 0 ? '#fff' : ['#7c4dff', '#ff3d9a', '#ff5a3d'][b.phase], '#ffe9b8');
      c.fillStyle = '#0b0824'; c.fillRect(90, 24, 360, 14); c.fillStyle = '#ff3d9a'; c.fillRect(92, 26, 356 * Math.max(0, b.hp / b.max), 10);
      c.fillStyle = '#fff'; c.font = '20px "Jersey 10"'; c.textAlign = 'center'; c.fillText('Lantern King', W / 2, 56);
    }
    for (const s of this.shots) if (s.on) { glow(c, s.x, s.y, 16, '#3df0ff', 0.6); c.fillStyle = s.pierce ? '#ffd23d' : '#d8fbff'; c.fillRect(s.x - s.r / 2, s.y - 9, s.r, 18); }
    for (const s of this.foeShots) if (s.on) { glow(c, s.x, s.y, 18, '#ff3d9a', 0.7); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x, s.y, s.r * 0.75, 0, 7); c.fill(); }
    for (const d of this.drops) if (d.on) drawPickup(c, d.x, d.y, d.kind, DROP_COLOR[d.kind]);
    if (!this.over || this.won) if (this.inv <= 0 || ((this.inv * 12) | 0) % 2) {
      glow(c, this.px, this.py + 18, 34 + Math.random() * 6, '#3df0ff', 0.7);
      drawSprite(c, 'ship', 0, this.px, this.py, 42, '#e8e4ff', this.rapid > 0 ? '#ffd23d' : '#3df0ff');
      if (this.shield) { c.strokeStyle = '#3df0ff'; c.lineWidth = 3; c.beginPath(); c.arc(this.px, this.py, 32, 0, 7); c.stroke(); }
    }
    if (this.combo > 5) { c.fillStyle = '#ffd23d'; c.font = '20px Bungee'; c.textAlign = 'right'; c.fillText(`x${comboMult(this.combo)}`, W - 16, H - 16); }
    c.textAlign = 'left'; c.font = '20px "Jersey 10"'; c.fillStyle = '#d9caff'; for (let i = 0; i < 3; i++) { c.strokeStyle = '#b48cff'; c.lineWidth = 2; c.strokeRect(16 + i * 20, H - 28, 13, 13); if (i < this.nova) { c.fillRect(19 + i * 20, H - 25, 7, 7); } }
  }
}
