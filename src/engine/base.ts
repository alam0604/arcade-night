import { Particles } from './particles';
import type { SfxName } from './audio';

export const W = 540;
export const H = 720;

export type Action = 'left' | 'right' | 'up' | 'down' | 'fire' | 'alt' | 'special' | 'boost' | 'ult' | 'swap';
export type PointerKind = 'down' | 'move' | 'up';
export interface GameOptions { mode: string; difficulty: 0 | 1 | 2; timeLimit?: number; /** Chosen paper, blade and so on. */ picks?: Record<string, string>; /** Things already unlocked, so a gift is never a repeat. */ owned?: string[]; /** Fixes the course, for example for a daily flight. */ seed?: number }
export interface GameEnv { sfx: (n: SfxName) => void; quality: number; reduced: boolean; rng: () => number; /** A short buzz, where the phone has one and the player allows it. */ buzz?: (ms: number) => void; /** Raises or settles the music, for a game that has a grand moment. */ lift?: (on: boolean) => void }

interface Floater { x: number; y: number; text: string; life: number; color: string; size: number }

/**
 * Shared behaviour of all the games. Subclasses keep every per-frame value on
 * the instance; React only reads a summary a few times a second.
 */
export abstract class BaseGame {
  /** Playfield size in game pixels. */
  w: number = W; h: number = H;
  /** Draws pop-ups in the world's own typeface instead of the arcade one. */
  soft = false;
  /** 0 to 1 meter for the HUD, or null. */
  get meter(): number | null { return null; }
  /** Lets a game widen or narrow its action to the shape of the screen. */
  fitView(_aspect: number): void {}
  score = 0; combo = 0; maxCombo = 0; level = 1; lives = 3;
  over = false; won = false; elapsed = 0;
  /** Set for games where "lives" has no meaning. */
  showLives = true;
  /** One-line status for the HUD, for example whose turn it is. */
  note = '';
  stats: Record<string, number> = {};
  held = new Set<Action>();
  shake = 0;
  parts: Particles;
  protected floaters: Floater[] = Array.from({ length: 24 }, () => ({ x: 0, y: 0, text: '', life: 0, color: '#fff', size: 18 }));
  private floatNext = 0;
  /** Where announcements stand on the page, and how large. */
  protected bannerAt = 0.36; protected bannerSize = 62;
  protected banner = { text: '', sub: '', life: 0 };

  constructor(public opt: GameOptions, public env: GameEnv) {
    this.parts = new Particles(600, env.quality * (env.reduced ? 0.35 : 1));
  }
  protected abstract update(dt: number): void;
  protected abstract paint(c: CanvasRenderingContext2D): void;
  protected onAction(_a: Action, _down: boolean): void {}
  protected onPointer(_k: PointerKind, _x: number, _y: number): void {}

  get timeLeft() { return this.opt.timeLimit ? Math.max(0, this.opt.timeLimit - this.elapsed) : null; }

  step(dt: number) {
    if (!this.over) {
      this.elapsed += dt;
      this.update(dt);
      if (!this.over && this.opt.timeLimit && this.elapsed >= this.opt.timeLimit) this.finish(true);
    }
    this.parts.update(dt);
    for (const f of this.floaters) if (f.life > 0) { f.life -= dt; f.y -= 38 * dt; }
    if (this.banner.life > 0) this.banner.life -= dt;
    this.shake = Math.max(0, this.shake - dt * 28);
  }
  render(c: CanvasRenderingContext2D) {
    c.save();
    if (this.shake > 0 && !this.env.reduced) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    this.paint(c);
    this.parts.draw(c);
    c.textAlign = 'center';
    for (const f of this.floaters) {
      if (f.life <= 0) continue;
      c.globalAlpha = Math.min(1, f.life * 2);
      c.font = `${Math.round(f.size * 1.35)}px "Jersey 10", monospace`;
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
    if (this.banner.life > 0) {
      c.globalAlpha = Math.min(1, this.banner.life * 2);
      c.fillStyle = 'rgba(8,5,28,.72)';
      c.fillRect(0, this.h / 2 - 62, this.w, 104);
      c.fillStyle = '#fff';
      c.font = '36px Bungee, sans-serif';
      c.fillText(this.banner.text, this.w / 2, this.h / 2);
      c.font = '17px "Sora Variable", sans-serif';
      c.fillText(this.banner.sub, this.w / 2, this.h / 2 + 28);
      c.globalAlpha = 1;
    }
    c.restore();
  }
  /** Text over a 3D scene. P maps game pixels to screen pixels, k is the size of one game pixel. */
  overlay(c: CanvasRenderingContext2D, P: (x: number, y: number) => [number, number], k: number, font: string) {
    c.textAlign = 'center'; this.extras(c, P, k, font);
    for (const f of this.floaters) { if (f.life <= 0) continue; let [x, y] = P(f.x, f.y); c.globalAlpha = Math.min(1, f.life * 2); if (this.soft) { c.font = `${font.includes('Forum') ? 400 : 700} ${Math.round(f.size * 1.3 * k)}px ${font}`; const half = c.measureText(f.text).width / 2 + 12, W = c.canvas.width / (c.getTransform().a || 1); x = Math.max(half, Math.min(W - half, x)); c.shadowColor = 'rgba(30,12,60,.7)'; c.shadowBlur = 9 * k; } else { c.font = `${Math.round(f.size * 1.35 * k)}px "Jersey 10", monospace`; c.lineWidth = 5 * k; c.lineJoin = 'round'; c.strokeStyle = 'rgba(10,6,24,.75)'; c.strokeText(f.text, x, y); } c.fillStyle = f.color; c.fillText(f.text, x, y); }
    if (this.banner.life > 0) { let [x, y] = P(this.w / 2, this.h * this.bannerAt); c.globalAlpha = Math.min(1, this.banner.life * 2); c.font = `${Math.round(44 * k)}px ${font}`; c.lineWidth = 9 * k; c.strokeStyle = 'rgba(10,6,24,.8)'; if (this.soft) { c.font = `${font.includes('Forum') ? 400 : 700} ${Math.round(this.bannerSize * k)}px ${font}`; const W = c.canvas.width / (c.getTransform().a || 1), fit = (W - 36) / c.measureText(this.banner.text).width; x = W / 2; if (fit < 1) c.font = `${font.includes('Forum') ? 400 : 700} ${Math.floor(this.bannerSize * k * fit)}px ${font}`; c.shadowColor = 'rgba(30,12,60,.75)'; c.shadowBlur = 22 * k; } else c.strokeText(this.banner.text, x, y); c.fillStyle = '#fff'; c.fillText(this.banner.text, x, y); if (this.banner.sub) { c.font = this.soft ? `400 ${Math.round(25 * k)}px ${font}` : `600 ${Math.round(18 * k)}px "Sora Variable", sans-serif`; c.lineWidth = 6 * k; if (!this.soft) c.strokeText(this.banner.sub, x, y + 32 * k); c.fillText(this.banner.sub, x, y + 32 * k); } }
    c.globalAlpha = 1; c.shadowBlur = 0;
  }
  protected extras(_c: CanvasRenderingContext2D, _P: (x: number, y: number) => [number, number], _k: number, _f: string): void {}
  action(a: Action, down: boolean) {
    if (down) { if (this.held.has(a)) return; this.held.add(a); } else this.held.delete(a);
    if (!this.over) this.onAction(a, down);
  }
  pointer(k: PointerKind, x: number, y: number) { if (!this.over) this.onPointer(k, x, y); }
  releaseAll() { for (const a of [...this.held]) this.action(a, false); }

  protected finish(won: boolean) {
    if (this.over) return;
    this.over = true; this.won = won;
    this.env.sfx(won ? 'win' : 'lose');
  }
  protected say(text: string, sub = '', life = 1.6) { this.banner = { text, sub, life }; }
  protected float(x: number, y: number, text: string, color = '#fff', size = 20) {
    const f = this.floaters[this.floatNext];
    this.floatNext = (this.floatNext + 1) % this.floaters.length;
    if (this.soft) for (let i = 0; i < 4; i++) { const hit = this.floaters.find((q) => q !== f && q.life > 0.15 && Math.abs(q.x - x) < 210 && Math.abs(q.y - y) < 36); if (!hit) break; y = hit.y + 40; }
    f.x = Math.max(40, Math.min(this.w - 40, x)); f.y = y; f.text = text; f.life = 0.9; f.color = color; f.size = size;
  }
  protected bumpCombo(n = 1) { this.combo += n; if (this.combo > this.maxCombo) this.maxCombo = this.combo; }
  protected count(k: string, n = 1) { this.stats[k] = (this.stats[k] ?? 0) + n; }
}

const glowCache = new Map<string, HTMLCanvasElement>();
/** Pre-rendered soft glow. Far cheaper than shadowBlur per draw call. */
export function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 0.6) {
  let s = glowCache.get(color);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(1, 'transparent');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache.set(color, s);
  }
  const a = c.globalAlpha;
  c.globalAlpha = a * alpha;
  c.globalCompositeOperation = 'lighter';
  c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = a;
}

/** How hard an endless run is after t seconds: 0 gentle, 1 difficult at two minutes, 2 very difficult at four and a half, and it keeps rising. */
export const heat = (t: number) => (t < 120 ? t / 120 : 1 + (t - 120) / 150);

/** Small seeded generator so daily challenges and tests are repeatable. */
export function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
