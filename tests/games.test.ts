import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/data/games';
import { BOTS } from '../src/games/bots';
import Blockverse, { COLS, ROWS, fits, fullRows, gravity, lineScore, newGrid, removeRows, rotate } from '../src/games/blockverse';
import Serpent, { isReverse, wrap } from '../src/games/serpent';
import Prism, { LEVELS, buildLevel, chainMult, paddleBounce } from '../src/games/prism';
import Invaders, { FORMATIONS, comboMult, formationPos, isBossWave } from '../src/games/invaders';
import Carrom, { POCKETS, disc, rack, stepDiscs } from '../src/games/carrom';
import { newMatch, resolveStrike } from '../src/games/carromRules';
import { nextPhase } from '../src/engine/session';
import { env, run } from './helpers';

const opt = (mode = 'classic', timeLimit?: number) => ({ mode, difficulty: 1 as const, timeLimit });

describe('session state machine', () => {
  it('pauses when hidden and only resumes on request', () => { expect(nextPhase('playing', 'hidden')).toBe('paused'); expect(nextPhase('paused', 'hidden')).toBe('paused'); expect(nextPhase('paused', 'resume')).toBe('playing'); });
  it('ignores events that make no sense', () => { expect(nextPhase('over', 'resume')).toBe('over'); expect(nextPhase('brief', 'finish')).toBe('brief'); });
  it('can restart from paused and over', () => { expect(nextPhase('paused', 'restart')).toBe('playing'); expect(nextPhase('over', 'restart')).toBe('playing'); });
});

describe('Blockverse', () => {
  it('blocks placement outside the well', () => { const g = newGrid(); expect(fits(g, 1, 0, -1, 0)).toBe(false); expect(fits(g, 1, 0, 0, ROWS - 1)).toBe(false); expect(fits(g, 1, 0, 0, ROWS - 2)).toBe(true); });
  it('kicks a bar off the wall when it turns', () => { const r = rotate(newGrid(), 0, 1, -2, 5, 1); expect(r).not.toBeNull(); expect(fits(newGrid(), 0, r!.rot, r!.x, r!.y)).toBe(true); });
  it('clears full rows and drops what is above', () => { const g = newGrid(); for (let x = 0; x < COLS; x++) g[19 * COLS + x] = 1; g[18 * COLS] = 3; expect(fullRows(g)).toEqual([19]); const n = removeRows(g, [19]); expect(n[19 * COLS]).toBe(3); expect(n[18 * COLS]).toBe(0); });
  it('scores rows, back-to-back fours and combos', () => { expect(lineScore(1, 1, 1, false)).toBe(100); expect(lineScore(4, 2, 1, false)).toBe(1600); expect(lineScore(4, 1, 1, true)).toBe(1200); expect(lineScore(1, 1, 3, false)).toBe(200); });
  it('falls faster every level', () => { for (let l = 2; l < 15; l++) expect(gravity(l)).toBeLessThan(gravity(l - 1)); });
  it('deals every piece once per bag', () => { const g = new Blockverse(opt(), env(3)); const seen = [g.p, ...g.queue, ...[...g.bag].reverse()].slice(0, 7); expect(new Set(seen).size).toBe(7); });
  it('allows one hold per piece', () => { const g = new Blockverse(opt(), env()); const a = g.p; g.hold(); expect(g.holdP).toBe(a); const b = g.p; g.hold(); expect(g.p).toBe(b); g.hardDrop(); expect(g.canHold).toBe(true); });
});

describe('Serpent', () => {
  it('wraps and refuses to reverse', () => { expect(wrap({ x: -1, y: 24 })).toEqual({ x: 17, y: 0 }); expect(isReverse(0, 2)).toBe(true); const s = new Serpent(opt(), env()); s.steer(2); expect(s.turns).toEqual([]); s.steer(1); expect(s.turns).toEqual([1]); });
  it('grows and scores when it eats', () => { const s = new Serpent(opt(), env()); s.items = [{ x: 9, y: 17, kind: 'orb', ttl: Infinity }]; const n = s.body.length; run(s, 0.5); expect(s.score).toBeGreaterThanOrEqual(10); expect(s.body.length).toBe(n + 1); });
  it('ends survival on the first crash', () => { const s = new Serpent(opt('survival'), env()); s.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 5 }]; s.dir = 0; run(s, 0.5); expect(s.over).toBe(true); });
});

describe('Prism Breaker', () => {
  it('has eight valid levels with something to break in each', () => { expect(LEVELS.length).toBe(8); for (const [i, l] of LEVELS.entries()) { for (const r of l.rows) expect(r, l.name).toHaveLength(12); expect(buildLevel(i).some((b) => b.kind !== 's')).toBe(true); } });
  it('sends the ball up at the same speed wherever it lands', () => { for (const o of [-1, -0.3, 0, 0.8, 1.4]) { const v = paddleBounce(o, 400); expect(v.vy).toBeLessThan(0); expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(400); } });
  it('needs the right number of hits, and steel never breaks', () => { const g = new Prism(opt(), env()); const b = { x: 0, y: 0, hp: 3, max: 3, kind: 3 as const, row: 0, flash: 0 }; g.hit(b); g.hit(b); expect(b.hp).toBe(1); g.hit(b); expect(b.hp).toBe(0); expect(g.stats.bricks).toBe(1); const s = { ...b, hp: Infinity, max: Infinity, kind: 's' as const }; g.hit(s, 99); expect(s.hp).toBe(Infinity); });
  it('caps the chain multiplier', () => { expect(chainMult(0)).toBe(1); expect(chainMult(400)).toBe(10); });
  it('loses a life when the last ball falls', () => { const g = new Prism(opt(), env()); g.launch(); Object.assign(g.balls[0], { x: 20, y: 700, vx: 0, vy: 400 }); g.px = 450; const l = g.lives; run(g, 0.3); expect(g.lives).toBe(l - 1); });
});

describe('Neon Invaders', () => {
  it('keeps every formation inside the screen', () => { for (const f of FORMATIONS) for (let t = 0; t < 40; t += 0.7) for (let i = 0; i < 28; i++) { const [x, y] = formationPos(f, i, 28, t); expect(x, f).toBeGreaterThan(-10); expect(x, f).toBeLessThan(550); expect(y, f).toBeLessThan(600); } });
  it('brings a boss every third wave', () => { expect([1, 2, 3, 4, 5, 6].filter(isBossWave)).toEqual([3, 6]); const g = new Invaders(opt(), env()); g.wave = 2; g.startWave(); expect(g.boss).not.toBeNull(); });
  it('raises the multiplier with the chain', () => { expect(comboMult(5)).toBe(1); expect(comboMult(6)).toBe(2); expect(comboMult(999)).toBe(8); });
  it('nova clears enemy fire and spends a charge', () => { const g = new Invaders(opt(), env()); g.foeShots[0].on = true; g.useNova(); expect(g.nova).toBe(0); expect(g.foeShots.some((s) => s.on)).toBe(false); });
});

describe('Royal Strike rules', () => {
  const s = (o = {}) => ({ ...newMatch(), ...o });
  it('keeps the turn after pocketing your own coin, passes it otherwise', () => { expect(resolveStrike(s(), ['W']).state).toMatchObject({ turn: 0, left: [8, 9] }); expect(resolveStrike(s(), []).state.turn).toBe(1); expect(resolveStrike(s(), ['B']).state).toMatchObject({ turn: 1, left: [9, 8] }); });
  it('returns coins and adds a penalty when the striker falls', () => { const r = resolveStrike(s({ left: [6, 9] }), ['W', 'S']); expect(r.foul).toBeTruthy(); expect(r.state).toMatchObject({ turn: 1, left: [7, 9] }); expect(r.back).toEqual(['W', 'W']); });
  it('has no penalty coin to return on an opening foul', () => { const r = resolveStrike(s(), ['S']); expect(r.state.left).toEqual([9, 9]); expect(r.back).toEqual([]); });
  it('covers the queen in the same strike or the next one', () => { expect(resolveStrike(s({ left: [5, 9] }), ['Q', 'W']).state.queen).toBe(0); const p = resolveStrike(s({ left: [5, 9] }), ['Q']); expect(p.state).toMatchObject({ queen: 'pending', turn: 0 }); expect(resolveStrike(p.state, ['W']).covered).toBe(true); });
  it('returns an uncovered queen', () => { const r = resolveStrike(s({ left: [5, 9], queen: 'pending' }), []); expect(r.back).toEqual(['Q']); expect(r.state).toMatchObject({ queen: 'board', turn: 1 }); });
  it('will not let the last coin go before the queen', () => { const r = resolveStrike(s({ left: [1, 9] }), ['W']); expect(r.winner).toBeNull(); expect(r.state.left[0]).toBe(1); expect(r.foul).toBeTruthy(); });
  it('wins when the last coin covers the queen', () => { expect(resolveStrike(s({ left: [1, 4] }), ['Q', 'W']).winner).toBe(0); });
  it('lets a player lose by clearing the other side', () => { expect(resolveStrike(s({ left: [3, 1], queen: 1 }), ['B']).winner).toBe(1); });
});

describe('Royal Strike physics', () => {
  it('racks nineteen coins without overlaps', () => { const r = rack(); expect(r).toHaveLength(19); expect(r.filter((d) => d.kind === 'W')).toHaveLength(9); for (const a of r) for (const b of r) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(21); });
  it('slows to a stop and stays on the board', () => { const d = disc('S', 270, 500); d.vx = 900; d.vy = -700; let n = 0; while (stepDiscs([d], 1 / 120) && n < 2000) n++; expect(n).toBeLessThan(2000); expect(d.vx).toBe(0); expect(d.x).toBeGreaterThan(34); expect(d.x).toBeLessThan(506); });
  it('pockets a coin rolled at a corner', () => { const d = disc('W', 100, 190); const [px, py] = POCKETS[0]; const l = Math.hypot(px - 100, py - 190); d.vx = ((px - 100) / l) * 400; d.vy = ((py - 190) / l) * 400; for (let i = 0; i < 200; i++) stepDiscs([d], 1 / 120); expect(d.on).toBe(false); });
  it('never loses or duplicates a coin over whole boards', () => {
    for (let seed = 1; seed <= 6; seed++) { const g = new Carrom({ mode: 'ai', difficulty: 1 }, env(seed)); for (let i = 0; i < 120 * 200 && !g.over; i++) { BOTS.carrom(g); g.step(1 / 120); if (g.phase !== 'roll') { expect(g.discs.filter((d) => d.on && d.kind === 'W')).toHaveLength(g.match.left[0]); expect(g.discs.filter((d) => d.on && d.kind === 'B')).toHaveLength(g.match.left[1]); } } expect(g.over).toBe(true); }
  }, 60000);
});

describe('every game, played by a bot', () => {
  for (const meta of GAMES) it(`${meta.name} scores, stays finite and respects a time limit`, async () => {
    const G = (await meta.load()).default;
    for (const m of meta.modes) { const g = run(new G({ mode: m.id, difficulty: 0, timeLimit: 45 }, env(7)), 50, BOTS[meta.id]); expect(g.over).toBe(true); expect(Number.isFinite(g.score)).toBe(true); expect(g.score).toBeGreaterThan(0); expect(g.elapsed).toBeLessThanOrEqual(45.02); }
  }, 60000);
});
