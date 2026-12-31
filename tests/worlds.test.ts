import { describe, expect, it } from 'vitest';
import Slice, { RECIPES, segDist, swipeBonus } from '../src/games/slice';
import Wings, { BIRD_X, DART_TIME, FORMS, GROUND, PROFILE, REGEN, SLOT, WIDTH, landOf, solidAt, touches } from '../src/games/wings';
import { FACES, SHEET } from '../src/world/crane';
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

describe('Paper Wings', () => {
  const clear = (g: any) => { g.gates.forEach((q: any) => (q.on = false)); g.picks.forEach((q: any) => (q.on = false)); g.winds.forEach((q: any) => (q.on = false)); };
  const fly = (o = {}, seed = 1) => { const g: any = new Wings({ mode: 'journey', difficulty: 1, ...o }, env(seed)); g.flap(); return g; };
  const wall = (g: any, o = {}) => Object.assign(g.gates[0], { on: true, kind: 'bamboo', x: g.dist + BIRD_X + 70, w: 60, gap: g.y, size: 170, amp: 0, slotH: 0, slotY: 0, passed: false }, o);
  it('falls at a steady rate and rises with every flap', () => { const g = fly(); clear(g); const v0 = g.vy; run(g, 0.2); expect(g.vy - v0).toBeCloseTo(FORMS.crane.grav * 0.2, 0); g.flap(); expect(g.vy).toBe(FORMS.crane.flap); });
  it('gives each form its own weight and size', () => {
    const drop = (f: any) => { const g = fly(); clear(g); g.nextX = 1e9; g.y = 120; g.vy = 0; if (f !== 'crane') g.fold(f); g.vy = 0; run(g, 0.55); return g.y - 120; }; const c = drop('crane'), b = drop('butterfly'); expect(b).toBeLessThan(c * 0.45);
    const g = fly(); clear(g); g.nextX = 1e9; g.y = 60; g.fold('dart'); g.vy = 0; run(g, 0.5); expect(g.y - 60).toBeLessThan(25); run(g, 0.6); expect(g.vy).toBeGreaterThan(520); expect(FORMS.dart.r).toBeLessThan(FORMS.crane.r * 0.6);
  });
  it('spends energy to fold, refuses when it is low and refills in crane form', () => {
    const g = fly(); clear(g); g.nextX = 1e9; expect(g.fold('dart')).toBe(true); expect(g.energy).toBeCloseTo(1 - FORMS.dart.cost); g.energy = 0.05; expect(g.fold('butterfly')).toBe(false); expect(g.form).toBe('dart');
    expect(g.fold('dart')).toBe(true); expect(g.form).toBe('crane'); g.y = 60; g.vy = -300; run(g, 0.5); expect(g.energy).toBeCloseTo(0.05 + 0.5 * REGEN, 2);
  });
  it('unfolds the dart after a moment and the butterfly when energy runs out', () => { const g = fly(); clear(g); g.nextX = 1e9; g.y = 40; g.fold('dart'); g.vy = -600; run(g, DART_TIME + 0.05); expect(g.form).toBe('crane'); g.y = 60; g.vy = 0; g.energy = 0.32; g.fold('butterfly'); run(g, 1.2); expect(g.form).toBe('crane'); });
  it('never turns back into a crane inside a slot', () => { const g = fly(); clear(g); g.nextX = 1e9; g.y = 330; wall(g, { x: g.dist + BIRD_X, gap: 180, size: 170, slotY: 330, slotH: SLOT }); g.fold('dart'); g.vy = 0; expect(g.fold('crane')).toBe(false); g.formT = DART_TIME + 1; run(g, 0.02); expect(g.form).toBe('dart'); expect(g.lives).toBe(3); });
  it('collides with the drawn outline, not a box around it', () => {
    expect(touches('mountain', 40, 6, 7)).toBe(false); expect(touches('mountain', 40, 90, 7)).toBe(true); expect(touches('mountain', 0, -5, 14)).toBe(true); expect(touches('bamboo', 50, 200, 14)).toBe(false); expect(touches('fan', 34, 200, 14)).toBe(false); expect(touches('fan', 34, 40, 14)).toBe(true);
    for (const k of Object.keys(PROFILE) as any[]) { expect(touches(k, 0, 200, 1), k).toBe(true); expect(touches(k, WIDTH[k as 'bamboo'] / 2 + 20, 60, 14), k).toBe(false); expect(touches(k, 0, -30, 14), k).toBe(false); }
  });
  it('lets only the dart through a slot', () => {
    const at = (f: any) => { const g = fly(); clear(g); g.nextX = 1e9; g.y = 330; wall(g, { x: g.dist + BIRD_X + 60, gap: 180, size: 170, slotY: 330, slotH: SLOT }); if (f === 'dart') { g.fold('dart'); g.vy = 0; } else g.vy = -150; run(g, 0.75); return g; };
    const d = at('dart'); expect(d.lives).toBe(3); expect(d.stats.slots).toBe(1); expect(at('crane').lives).toBe(2);
  });
  it('scores a pass, a chain, a narrow escape and a star', () => {
    const g = fly(); clear(g); g.nextX = 1e9; g.score = 0; wall(g, { x: g.dist + BIRD_X - 50, w: 60 }); run(g, 0.01); expect(g.score).toBe(10); g.combo = 19; wall(g, { x: g.dist + BIRD_X - 50 }); run(g, 0.01); expect(g.score).toBe(40); g.vy = 0;
    wall(g, { x: g.dist + BIRD_X - 50, gap: g.y - 62, size: 160 }); g.score = 0; g.combo = 0; run(g, 0.01); expect(g.stats.closes).toBe(1); expect(g.score).toBe(15); g.energy = 0.2; g.score = 0; Object.assign(g.picks[0], { on: true, kind: 'star', x: g.dist + BIRD_X, y: g.y }); run(g, 0.01); expect(g.score).toBe(25); expect(g.energy).toBeGreaterThan(0.5);
  });
  it('has a real flight path for a plain crane through every course, in all four lands', () => {
    // Search over height and speed with the game's own numbers, outlines, wind and moving gaps. Slots do not count.
    const C = FORMS.crane, DT = 1 / 30;
    for (const [seed, difficulty] of [[1, 0], [2, 1], [3, 2], [4, 2]] as const) {
      const g: any = new Wings({ mode: 'journey', difficulty }, env(seed)), gates: any[] = [], winds: any[] = [], seen = new Set<any>();
      while (g.dist < 26000) { for (const q of g.gates) if (q.on) { if (!seen.has(q.id)) { seen.add(q.id); gates.push({ ...q }); } if (q.x < g.dist - 300) q.on = false; } for (const w of g.winds) if (w.on) { const k = `w${Math.round(w.x)}`; if (!seen.has(k)) { seen.add(k); winds.push({ ...w }); } if (w.x + w.w < g.dist) w.on = false; } for (const p of g.picks) p.on = false; g.dist += 40; g.fill(); }
      expect(g.marks.length).toBeGreaterThanOrEqual(4); expect(gates.some((q) => q.slotH)).toBe(true); let d = 0, t = 0, states = new Map<string, [number, number]>([['s', [250, 0]]]);
      while (d < 26000) {
        d += Wings.pace(difficulty, d) * DT; t += DT; const bx = d + BIRD_X, near = gates.filter((q) => Math.abs(q.x - bx) < q.w / 2 + 20).map((q) => [q, q.gap + (q.amp ? Math.sin(t * 1.25 + q.ph) * q.amp : 0)]), wind = winds.find((w) => bx > w.x && bx < w.x + w.w)?.f ?? 0, next = new Map<string, [number, number]>();
        for (const [y, vy] of states.values()) for (const flap of [false, true]) { const v = flap ? C.flap : Math.min(C.max, vy + (C.grav + wind) * DT), ny = y + v * DT; if (ny < 22 || ny > GROUND - 18 || near.some(([q, gy]) => solidAt(q, gy, bx, ny, C.r + 2))) continue; next.set(`${Math.round(ny / 6)},${Math.round(v / 60)}`, [ny, v]); }
        expect(next.size, `seed ${seed}, difficulty ${difficulty}, at ${Math.round(d)}`).toBeGreaterThan(0); states = next;
      }
    }
  }, 120000);
  it('lays the same course for the same day, however it is flown', () => {
    const plan = (rng: number, bot: any) => { const g: any = new Wings({ mode: 'daily', difficulty: 1, seed: 77 }, env(rng)); g.lives = 99; const m = new Map<number, string>(); for (let i = 0; i < 60 * 120 && !g.over; i++) { if (i % 6 === 0) bot(g); g.step(1 / 120); for (const q of g.gates) if (q.on) m.set(q.id, `${q.kind} ${q.x.toFixed(2)} ${q.gap.toFixed(2)} ${q.slotY.toFixed(1)}`); } return m; };
    const a = plan(1, BOTS.wings), b = plan(9, (g: any) => { if (g.y > 400) g.flap(); }); for (const [k, v] of a) if (b.has(k)) expect(b.get(k)).toBe(v); expect(a.size).toBeGreaterThan(30);
  });
  it('opens new lands in order and keeps every gap inside the sky', () => {
    expect([0, 13, 14, 34, 60, 86].map(landOf)).toEqual([0, 0, 1, 2, 3, 4]); const g = fly({ difficulty: 0 }, 3); g.lives = 999; const seen: number[] = [];
    for (let i = 0; i < 120 * 150; i++) { if (i % 6 === 0) BOTS.wings(g); g.step(1 / 120); if (seen.at(-1) !== g.land) seen.push(g.land); for (const q of g.gates) if (q.on) { expect(q.gap - q.size / 2 - q.amp).toBeGreaterThan(20); expect(q.gap + q.size / 2 + q.amp).toBeLessThan(GROUND); if (q.slotH) { expect(q.slotY).toBeGreaterThan(40); expect(q.slotY).toBeLessThan(GROUND - 30); } } } expect(seen).toEqual([0, 1, 2, 3, 0].slice(0, seen.length)); expect(seen.length).toBeGreaterThanOrEqual(4);
  });
  it('gets faster and narrower, up to a limit', () => { expect(Wings.pace(1, 5000)).toBeGreaterThan(Wings.pace(1, 0)); expect(Wings.pace(2, 1e6)).toBe(340); });
  it('reuses its objects over a very long flight', () => { const g = fly({}, 5); g.lives = 1e6; const ids = g.gates.concat(g.picks, g.winds); run(g, 600, BOTS.wings); expect(g.gates.concat(g.picks, g.winds).every((q: any, i: number) => q === ids[i])).toBe(true); expect(g.trails.length).toBeLessThan(5); expect(g.stats.gates).toBeGreaterThan(400); expect(g.over).toBe(false); });
  it('can be flown for a minute by a simple player', () => { let ok = 0; for (let s = 1; s < 7; s++) { const g = run(new Wings(opt('journey', { difficulty: 0 }), env(s)), 60, BOTS.wings) as Wings; if (!g.over && g.stats.gates > 25) ok++; } expect(ok).toBeGreaterThanOrEqual(5); });
  it('folds one real sheet: every form uses the same creases and the sheet has no holes', () => { let a = 0; for (const [i, j, k] of FACES) { const [p, q, r] = [SHEET[i], SHEET[j], SHEET[k]]; a += Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2; } expect(a).toBeCloseTo(2, 5); for (const p of SHEET) expect(Math.abs(p[0]) + Math.abs(p[1])).toBeLessThanOrEqual(1.0001); });
  it('earns its badges, and Paper Master needs every paper', () => {
    const r = (stats: any) => ({ game: 'wings' as const, mode: 'journey', difficulty: 1 as const, score: 100, seconds: 9, maxCombo: 1, level: 1, won: false, stats, at: 1 }), d = new Date(2027, 0, 5), got = (stats: any, p = newPlayer('a')) => applyResult(p, r(stats), d).out.achievements.map((a) => a.id);
    expect(got({})).toContain('fold1'); expect(got({ gates: 99 })).not.toContain('thousand'); expect(got({ gates: 100 })).toContain('thousand'); expect(got({ x_forms: 3 })).toContain('folder'); expect(got({ x_land: 4 })).toContain('moonlit'); expect(got({ x_pure: 25 })).toContain('perfect');
    const p = newPlayer('b'); for (const s of SLOTS.wings!) expect(s.options.some((o) => !o.open(p))).toBe(true); Object.assign(p.totals, { 'wings.frags': 1e4, 'wings.stars': 1e3, 'wings.gates': 1e4, 'wings.slots': 1e3, 'wings.glides': 1e3, 'wings.x_paper': 4, 'wings.x_land': 4, 'wings.x_distance': 1e5 }); p.xp = 1e6; expect(got({ x_land: 4 }, p)).toContain('master_paper');
  });
});

describe('seven worlds together', () => {
  it('lists every game once and knows the booth route', () => { expect(new Set(ALL).size).toBe(7); for (const id of BOOTH) expect(GAME[id]).toBeTruthy(); });
  it('opens an older save with five games', () => { const m = mergeSave({ player: { xp: 90, games: { prism: { best: 9 } }, tours: [{ at: 1, total: 3100, norms: {}, seconds: 9 }] } }, useStore.getState()); expect(m.player.games.wings.plays).toBe(0); expect(m.player.games.prism.best).toBe(9); expect(m.picks).toEqual({}); });
  it('uses the same titles for short and long tours', () => { expect(tourRank(4500, 5)).toBe(tourRank(8100, 9)); expect(tourRank(0, 9)).toBe('Rookie'); });
  it('falls back to a free choice when a pick is locked', () => { const p = newPlayer('a'); expect(chosen('wings', SLOTS.wings![0], { 'wings.paper': 'sakura' }, p).id).toBe('ivory'); p.totals['wings.frags'] = 60; expect(loadout('wings', { 'wings.paper': 'sakura', 'wings.print': 'gone' }, p)).toEqual({ paper: 'sakura', print: 'plain' }); });
  it('keeps bests instead of adding them up', () => { let p = newPlayer('a'); for (const d of [100, 500, 200]) p = applyResult(p, { game: 'wings', mode: 'journey', difficulty: 1, score: 100, seconds: 9, maxCombo: 1, level: 1, won: false, stats: { x_distance: d }, at: 1 }, new Date(2027, 0, 5)).player; expect(p.totals['wings.x_distance']).toBe(500); });
  it('forgets games that have been taken out', () => { const m = mergeSave({ player: { games: { fury: { plays: 3 } }, stamps: { fury: 1, wings: 2 }, achievements: { north: 1, first: 1 } }, board: [{ board: 'rush', score: 5 }, { board: 'wings', score: 5 }] }, useStore.getState()); expect(m.player.games).not.toHaveProperty('fury'); expect(m.player.stamps).toEqual({ wings: 2 }); expect(m.player.achievements).toEqual({ first: 1 }); expect(m.board).toHaveLength(1); });
});
