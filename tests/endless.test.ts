import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/data/games';
import { heat } from '../src/engine/base';
import { BOTS } from '../src/games/bots';
import Prism, { FLOOR } from '../src/games/prism';
import Invaders from '../src/games/invaders';
import Serpent from '../src/games/serpent';
import Carrom from '../src/games/carrom';
import Wings from '../src/games/wings';
import Blockverse from '../src/games/blockverse';
import { env, run } from './helpers';

const opt = { mode: 'endless', difficulty: 1 as const };
describe('endless runs', () => {
  it('heats up from gentle to difficult to very difficult and never cools', () => { expect(heat(0)).toBe(0); expect(heat(120)).toBe(1); expect(heat(270)).toBe(2); for (let t = 0; t < 2000; t += 10) expect(heat(t + 10)).toBeGreaterThan(heat(t)); });
  for (const meta of GAMES) it(`${meta.name} runs on with no time limit and no win`, async () => {
    const g: any = run(new (await meta.load()).default(opt, env(5)), 200, BOTS[meta.id]); expect(g.timeLeft).toBeNull(); expect(Number.isFinite(g.score)).toBe(true); expect(g.score).toBeGreaterThan(0); expect(g.won).toBe(false); expect(g.stats.levels ?? g.stats.waves ?? g.stats.arenas ?? g.stats.wins ?? 0).toBe(0); if (!g.over) expect(g.elapsed).toBeGreaterThan(199);
  }, 60000);
  it('never leaves the sky empty for long', () => { const g: any = new Invaders(opt, env(2)); g.inv = 1e9; let empty = 0, worst = 0; for (let i = 0; i < 120 * 200; i++) { if (i % 6 === 0) BOTS.invaders(g); g.step(1 / 120); empty = g.boss || g.enemies.some((e: any) => e.on) ? 0 : empty + 1; worst = Math.max(worst, empty); } expect(worst / 120).toBeLessThan(1.5); });
  it('always has a wall, lowers it, and takes a life when it lands', () => { const g: any = new Prism(opt, env(3)); g.launch(); const l = g.lives; for (let i = 0; i < 120 * 200 && g.lives === l; i++) { for (const b of g.balls) { b.x = 270; b.y = 640; b.vx = 0; b.vy = -1; } g.step(1 / 120); expect(g.bricks.some((b: any) => b.hp > 0)).toBe(true); expect(Math.max(...g.bricks.map((b: any) => b.y))).toBeLessThan(FLOOR + 5); } expect(g.lives).toBe(l - 1); });
  it('keeps one meadow', () => { const g: any = new Serpent(opt, env(4)); for (let i = 0; i < 60; i++) g.levelUp(); expect(g.arena).toBe(0); });
  it('refills the board and never declares a winner', () => { const g: any = new Carrom(opt, env(6)); let low = 19; for (let i = 0; i < 120 * 900; i++) { g.lives = 5; BOTS.carrom(g); g.step(1 / 120); if (g.phase === 'place') low = Math.min(low, g.discs.filter((d: any) => d.on).length); } expect(g.over).toBe(false); expect(low).toBeGreaterThan(7); expect(g.stats.coins).toBeGreaterThan(25); }, 60000);
  it('keeps speeding up', () => { for (const G of [Wings, Prism, Serpent] as any[]) { const g = new G(opt, env(1)), v = [0, 60, 120, 200, 270].map((t) => { g.elapsed = t; return g.speed; }); for (let i = 1; i < 5; i++) expect(v[i]).toBeGreaterThan(v[i - 1]); } const b: any = new Blockverse(opt, env(1)); b.elapsed = 270; expect(b.pace).toBeGreaterThan(8); });
});
