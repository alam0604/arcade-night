import { describe, expect, it } from 'vitest';
import Slice, { RECIPES, segDist, swipeBonus } from '../src/games/slice';
import Wings, { BIRD_X, GROUND, SWITCH_COST, solidIn } from '../src/games/wings';
import { BOTS } from '../src/games/bots';
import { ALL, BOOTH, GAME } from '../src/data/games';
import { SLOTS, chosen, loadout } from '../src/data/picks';
import { newPlayer, tourRank, applyResult } from '../src/state/progression';
import { mergeSave, useStore } from '../src/state/store';
import { env, run } from './helpers';
const opt = (mode = 'classic', o = {}) => ({ mode, difficulty: 1 as const, ...o });

describe('Tropical Slice', () => {
  const put = (g: any, kind: string, x = 450, y = 360) => { const f = g.fruit.find((q: any) => !q.on); Object.assign(f, { on: true, kind, x, y, vx: 0, vy: 0, r: 40, wait: 0, id: Math.random() }); return f; };
  it('measures distance to the whole swipe, not just its ends', () => { expect(segDist(50, 10, 0, 0, 100, 0)).toBe(10); expect(segDist(-30, 40, 0, 0, 100, 0)).toBe(50); expect(segDist(3, 4, 0, 0, 0, 0)).toBe(5); });
  it('cuts fruit a fast swipe jumps right over', () => { const g = new Slice(opt(), env()); put(g, 'mango'); g.pointer('down', 100, 360); g.pointer('move', 800, 360); expect(g.stats.fruit).toBe(1); expect(g.halves.filter((h) => h.on)).toHaveLength(2); });
  it('does not cut while the pointer is up', () => { const g = new Slice(opt(), env()); put(g, 'mango'); g.pointer('move', 100, 360); g.pointer('move', 800, 360); expect(g.stats.fruit).toBeUndefined(); });
  it('pays more for three or more in one swipe', () => { expect([1, 2, 3, 5].map(swipeBonus)).toEqual([0, 0, 30, 70]); });
  it('loses a life to a stone in classic but never in zen', () => { const g = new Slice(opt(), env()); g.cut(put(g, 'stone'), 0); expect(g.lives).toBe(2); const z = run(new Slice(opt('zen'), env(4)), 60) as Slice; expect(z.lives).toBe(3); expect(z.over).toBe(false); });
  it('ends classic after three misses', () => { const g = run(new Slice(opt(), env()), 60); expect(g.over).toBe(true); expect(g.lives).toBe(0); });
  it('starts a fruit storm when a recipe is done', () => { const g = new Slice(opt(), env()); g.recipe = 0; for (const k of RECIPES[0].need) g.cut(put(g, k), 0); expect(g.stats.recipes).toBe(1); expect(g.frenzy).toBeGreaterThan(0); });
  it('gives each element its own effect', () => { for (const [el, n] of [['fire', 2], ['zap', 2], [null, 1]] as const) { const g = new Slice(opt(), env()); g.element = el; g.elemT = 5; put(g, 'lime', 540, 360); g.cut(put(g, 'mango'), 0); expect(g.stats.fruit, String(el)).toBe(n); } const a = new Slice(opt(), env()), b = new Slice(opt(), env()); const fa = put(a, 'lime', 450, 100), fb = put(b, 'lime', 450, 100); b.element = 'ice'; b.elemT = 5; run(a, 0.4); run(b, 0.4); expect(fb.y).toBeLessThan(fa.y); });
});

describe('Lantern Wings', () => {
  it('makes walls solid in one world only', () => { expect(solidIn('day', false)).toBe(true); expect(solidIn('day', true)).toBe(false); expect(solidIn('spirit', true)).toBe(true); expect(solidIn('both', true)).toBe(true); });
  it('spends energy to switch and refuses when empty', () => { const g = new Wings(opt(), env()); g.energy = SWITCH_COST; expect(g.shift()).toBe(true); expect(g.spirit).toBe(true); expect(g.shift()).toBe(false); expect(g.spirit).toBe(true); });
  it('hits a wall in its own world and passes in the other', () => { for (const spirit of [false, true]) { const g = new Wings(opt(), env()); g.flap(); g.gates.forEach((q) => (q.on = false)); Object.assign(g.gates[0], { on: true, kind: 'screen', realm: 'day', x: g.dist + BIRD_X + 60, w: 34, gap: -999, size: 0, passed: false, amp: 0 }); g.spirit = spirit; const l = g.lives; run(g, 0.45); expect(g.lives).toBe(spirit ? l : l - 1); } });
  it('has a real flight path through every course, in all four lands', () => {
    // Search over height, speed, world and energy with the game's own numbers. A path must exist to the end.
    const G = 1250, F = -395, DT = 1 / 30;
    for (const [seed, difficulty] of [[1, 0], [2, 1], [3, 2]] as const) {
      const g: any = new Wings({ mode: 'journey', difficulty }, env(seed)), gates: any[] = [], seen = new Set<number>(); g.score = 0;
      for (let k = 0; k < 2600; k++) { g.dist += 7; g.score += 0.9; for (const q of g.gates) if (q.on) { if (!seen.has(q.id)) { seen.add(q.id); gates.push({ ...q }); } if (q.x < g.dist - 300) q.on = false; } for (const p of g.picks) p.on = false; g.fill(); }
      expect(g.marks.length).toBeGreaterThanOrEqual(4); const end = 17000; let d = 0, states = new Map<string, [number, number, boolean, number]>([['s', [250, 0, false, 1]]]);
      while (d < end) {
        const v = [170, 200, 235][difficulty] + Math.min(110, d / 90); d += v * DT; const near = gates.filter((q) => Math.abs(q.x - d - BIRD_X) < q.w / 2 + 17), next = new Map<string, [number, number, boolean, number]>();
        for (const [y, vy, sp, en] of states.values()) for (const flap of [false, true]) for (const sw of en >= SWITCH_COST ? [false, true] : [false]) {
          const w = flap ? F : Math.min(520, vy + G * DT), ny = y + w * DT, s = sw ? !sp : sp, e = Math.min(1, (sw ? en - SWITCH_COST : en) + 0.13 * DT); if (ny < 22 || ny > GROUND - 20) continue;
          if (near.some((q) => solidIn(q.realm, s) && (q.kind === 'screen' || Math.abs(ny - q.gap) > q.size / 2 - 17 - q.amp))) continue; const key = `${Math.round(ny / 9)},${Math.round(w / 90)},${s ? 1 : 0},${Math.round(e * 7)}`; const old = next.get(key); if (!old || old[3] < e) next.set(key, [ny, w, s, e]);
        } expect(next.size, `seed ${seed}, difficulty ${difficulty}, at ${Math.round(d)}`).toBeGreaterThan(0); states = next;
      }
    }
  }, 120000);
  it('opens new lands as the score grows, without a break', () => { const g: any = new Wings(opt(), env(3)); g.score = 400; g.dist = g.nextX - 1400; g.fill(); expect(g.marks).toHaveLength(2); expect(g.landAt(g.marks[1].x + 1)).toBe(1); expect(g.landAt(g.marks[1].x - 1)).toBe(0); expect(g.marks[1].x).toBeGreaterThan(g.dist + 900); });
  it('rewards a narrow escape', () => { const g: any = new Wings(opt(), env()); g.flap(); g.gates.forEach((q: any) => (q.on = false)); Object.assign(g.gates[0], { on: true, kind: 'pillar', realm: 'both', x: g.dist + BIRD_X - 5, w: 4, gap: g.y - 60, size: 170, passed: false, amp: 0 }); g.vy = 0; run(g, 0.1); expect(g.stats.closes).toBe(1); });
  it('keeps every gap inside the sky', () => { for (let s = 1; s < 9; s++) { const g = run(new Wings(opt(), env(s)), 60, BOTS.wings) as Wings; for (const q of g.gates) if (q.on && q.kind !== 'screen') { expect(q.gap - q.size / 2 - q.amp).toBeGreaterThan(0); expect(q.gap + q.size / 2 + q.amp).toBeLessThan(GROUND + 10); } } });
  it('can be flown for a minute by a simple player', () => { const g = run(new Wings(opt(), env(2)), 60, BOTS.wings) as Wings; expect(g.over).toBe(false); expect(g.stats.gates).toBeGreaterThan(20); });
});

describe('seven worlds together', () => {
  it('lists every game once and knows the booth route', () => { expect(new Set(ALL).size).toBe(7); for (const id of BOOTH) expect(GAME[id]).toBeTruthy(); });
  it('opens an older save with five games', () => { const m = mergeSave({ player: { xp: 90, games: { prism: { best: 9 } }, tours: [{ at: 1, total: 3100, norms: {}, seconds: 9 }] } }, useStore.getState()); expect(m.player.games.wings.plays).toBe(0); expect(m.player.games.prism.best).toBe(9); expect(m.picks).toEqual({}); });
  it('uses the same titles for short and long tours', () => { expect(tourRank(4500, 5)).toBe(tourRank(8100, 9)); expect(tourRank(0, 9)).toBe('Rookie'); });
  it('falls back to a free choice when a pick is locked', () => { const p = newPlayer('a'); expect(chosen('wings', SLOTS.wings![0], { 'wings.bird': 'sen' }, p).id).toBe('chim'); p.totals['wings.lanterns'] = 80; expect(loadout('wings', { 'wings.bird': 'sen', 'wings.extra': 'nonla' }, p)).toEqual({ bird: 'sen', extra: 'nonla' }); });
  it('keeps bests instead of adding them up', () => { let p = newPlayer('a'); for (const d of [100, 500, 200]) p = applyResult(p, { game: 'wings', mode: 'journey', difficulty: 1, score: 100, seconds: 9, maxCombo: 1, level: 1, won: false, stats: { x_distance: d }, at: 1 }, new Date(2027, 0, 5)).player; expect(p.totals['wings.x_distance']).toBe(500); });
  it('forgets games that have been taken out', () => { const m = mergeSave({ player: { games: { fury: { plays: 3 } }, stamps: { fury: 1, wings: 2 }, achievements: { north: 1, first: 1 } }, board: [{ board: 'rush', score: 5 }, { board: 'wings', score: 5 }] }, useStore.getState()); expect(m.player.games).not.toHaveProperty('fury'); expect(m.player.stamps).toEqual({ wings: 2 }); expect(m.player.achievements).toEqual({ first: 1 }); expect(m.board).toHaveLength(1); });
});
