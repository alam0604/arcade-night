import { describe, expect, it } from 'vitest';
import Slice, { RECIPES, segDist, swipeBonus } from '../src/games/slice';
import Wings, { BIRD_X, GROUND, SWITCH_COST, solidIn } from '../src/games/wings';
import Fury, { SLING, launchV, starsFor, trajectory } from '../src/games/fury';
import { LEVELS } from '../src/games/furyLevels';
import Rush, { AHEAD, DISTRICTS, LANE, ROOF } from '../src/games/rush';
import { BOTS } from '../src/games/bots';
import { ALL, BOOTH, FRESH, GAME } from '../src/data/games';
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
  it('always leaves time to recharge between walls', () => { for (let s = 1; s < 12; s++) { const g: any = new Wings(opt(), env(s)); g.lives = 999; const seen = new Map<number, number>(); for (let i = 0; i < 9000; i++) { g.dist += 6; for (const q of g.gates) { if (q.on && q.x < g.dist - 250) q.on = false; else if (q.on && q.kind === 'screen') seen.set(q.id, q.x); } for (const p of g.picks) if (p.x < g.dist) p.on = false; g.fill(); } const xs = [...seen.values()].sort((a, b) => a - b); expect(xs.length).toBeGreaterThan(10); for (let i = 1; i < xs.length; i++) expect((xs[i] - xs[i - 1]) / 345 * 0.13 + 0.001).toBeGreaterThan(SWITCH_COST * 0.95); } });
  it('keeps every gap inside the sky', () => { for (let s = 1; s < 9; s++) { const g = run(new Wings(opt(), env(s)), 60, BOTS.wings) as Wings; for (const q of g.gates) if (q.on && q.kind !== 'screen') { expect(q.gap - q.size / 2 - q.amp).toBeGreaterThan(0); expect(q.gap + q.size / 2 + q.amp).toBeLessThan(GROUND + 10); } } });
  it('can be flown for a minute by a simple player', () => { const g = run(new Wings(opt(), env(2)), 60, BOTS.wings) as Wings; expect(g.over).toBe(false); expect(g.stats.gates).toBeGreaterThan(20); });
});

describe('Nordic Fury', () => {
  it('has twelve scenes that stand still until something hits them', () => { expect(LEVELS).toHaveLength(12); LEVELS.forEach((l, i) => { const g = new Fury(opt('journey', { picks: { level: String(i + 1) } }), env()), n = g.pieces.length, at = g.pieces.map((p) => p.body.getPosition().y); run(g, 3); expect(g.pieces.length, l.name).toBe(n); g.pieces.forEach((p, k) => expect(Math.abs(p.body.getPosition().y - at[k]), l.name).toBeLessThan(0.3)); }); });
  it('can be cleared in every scene', () => { LEVELS.forEach((l, i) => { let won = false; for (let s = 1; s < 12 && !won; s++) { const g: any = new Fury(opt('journey', { picks: { level: String(i + 1) } }), env(s)); g.lives = 1; for (let t = 0; t < 8000 && !g.over && !won; t++) { if (t % 6 === 0) BOTS.fury(g); g.step(1 / 120); won = g.phase === 'clear'; } } expect(won, l.name).toBe(true); }); }, 60000);
  it('flies exactly along the dots it shows', () => { const g = new Fury(opt('journey', { picks: { level: '8' } }), env()); g.drag = { x: -2.6, y: -1.3 }; const dots = g.dots; g.launch(); for (let i = 0; i < 5; i++) { for (let k = 0; k < 9; k++) g.step(1 / 120); const p = g.flyers[0].body.getPosition(); expect(Math.hypot(p.x - dots[i * 2], p.y - dots[i * 2 + 1])).toBeLessThan(0.05); } });
  it('limits the pull', () => { const a = launchV(-3, 0), b = launchV(-30, 0); expect(b.x).toBeCloseTo(a.x); expect(trajectory(10, 5, 200).length).toBeGreaterThan(4); expect(SLING.y).toBeGreaterThan(1); });
  it('makes brittle what the owl freezes and burns wood with the fox', () => { for (const k of ['owl', 'fox', 'bear'] as const) { const g: any = new Fury(opt('journey', { picks: { level: '2' } }), env()); const p = g.pieces[0], q = p.body.getPosition(), hp = p.hp; g.phase = 'fly'; g.flyers = [g.spawn(k, q.x - 1, q.y, 0, 0, false)]; g.ability(); if (k === 'owl') expect(p.frozen).toBe(true); if (k === 'fox') expect(p.burn).toBeGreaterThan(0); expect(p.hp, k).toBeLessThan(hp); } });
  it('splits the lynx and turns the hare', () => { const g: any = new Fury(opt('journey'), env()); g.phase = 'fly'; g.flyers = [g.spawn('lynx', 8, 6, 10, 2, false)]; g.ability(); expect(g.flyers).toHaveLength(3); g.flyers = [g.spawn('hare', 8, 6, 10, 2, false)]; g.target.set(8, 0); g.ability(); expect(g.flyers[0].body.getLinearVelocity().y).toBeLessThan(-15); });
  it('rates accuracy, destruction and guardians left', () => { expect(starsFor(1, 0.6, 2, 3)).toBe(3); expect(starsFor(0.3, 0.1, 0, 3)).toBe(1); expect(starsFor(1, 0.5, 0, 3)).toBe(2); });
});

describe('Nordic Rush', () => {
  it('always leaves a way through', () => { for (let s = 1; s < 9; s++) { const g: any = run(new Rush(opt('run'), env(s)), 180, BOTS.rush); expect(g.elapsed, `seed ${s}`).toBeGreaterThan(100); } }, 30000);
  it('never blocks all three lanes at one spot', () => { for (let s = 1; s < 12; s++) { const g: any = new Rush(opt('run'), env(s)); g.lives = 1e6; for (let i = 0; i < 9000; i++) { g.inv = 9; g.step(1 / 120); const hard = g.obs.filter((o: any) => o.on && (o.kind === 'block' || o.kind === 'train' || o.kind === 'roof')); if (i % 60 === 0) for (const o of hard) if (o.kind === 'block') { const lanes = new Set(hard.filter((q: any) => q.kind === 'block' && Math.abs(q.z - o.z) < 1).map((q: any) => q.lane)); expect(lanes.size).toBeLessThan(3); } } } }, 30000);
  it('clears a barrier with a jump and a sign with a slide', () => { for (const [kind, act] of [['low', 'up'], ['high', 'down'], ['low', null], ['high', null]] as const) { const g: any = new Rush(opt('run'), env()); g.obs.forEach((o: any) => (o.on = false)); g.nextZ = 1e9; g.put(kind, 1, g.dist + 5); if (act) { if (act === 'up') { run(g, 0.12); } g.action(act, true); } const l = g.lives; run(g, 0.7); expect(g.lives, `${kind} ${act}`).toBe(act ? l : l - 1); } });
  it('runs up a ramp and along the roof', () => { const g: any = new Rush(opt('run'), env()); g.obs.forEach((o: any) => (o.on = false)); g.nextZ = 1e9; g.put('roof', 1, g.dist + 8); run(g, 1.6); expect(g.y).toBeCloseTo(ROOF, 1); expect(g.lives).toBe(3); });
  it('lets the lane at the sign choose the next district', () => { for (const lane of [0, 2]) { const g: any = new Rush(opt('run'), env()); g.dist = g.fork.z - 0.05; g.lane = lane; const want = lane ? g.fork.right : g.fork.left; g.inv = 9; g.step(1 / 120); expect(g.route.at(-1).d).toBe(want); expect(g.route.at(-1).z).toBeGreaterThan(g.dist + AHEAD); expect(DISTRICTS).toContain(want); } });
  it('needs a marked spot and energy for parkour', () => { const g: any = new Rush(opt('run'), env()); expect(g.parkour()).toBe(false); Object.assign(g.spots[0], { on: true, used: false, kind: 'leap', lane: 1, z: g.dist, len: 9 }); g.energy = 0.1; expect(g.parkour()).toBe(false); g.energy = 1; expect(g.parkour()).toBe(true); expect(g.energy).toBeCloseTo(0.66); run(g, 0.6); expect(g.y).toBeGreaterThan(3); });
  it('reads swipes', () => { const g = new Rush(opt('run'), env()); g.pointer('down', 200, 300); g.pointer('move', 260, 305); expect(g.lane).toBe(2); g.pointer('up', 260, 305); g.pointer('down', 200, 300); g.pointer('move', 195, 240); expect(g.vy).toBeGreaterThan(0); expect(LANE).toBeGreaterThan(1); });
});

describe('nine worlds together', () => {
  it('lists every game once and knows the booth and new routes', () => { expect(new Set(ALL).size).toBe(9); for (const id of [...BOOTH, ...FRESH]) expect(GAME[id]).toBeTruthy(); });
  it('opens an older save with five games', () => { const m = mergeSave({ player: { xp: 90, games: { prism: { best: 9 } }, tours: [{ at: 1, total: 3100, norms: {}, seconds: 9 }] } }, useStore.getState()); expect(m.player.games.rush.plays).toBe(0); expect(m.player.games.prism.best).toBe(9); expect(m.picks).toEqual({}); });
  it('uses the same titles for short and long tours', () => { expect(tourRank(4500, 5)).toBe(tourRank(8100, 9)); expect(tourRank(0, 9)).toBe('Rookie'); });
  it('falls back to a free choice when a pick is locked', () => { const p = newPlayer('a'); expect(chosen('wings', SLOTS.wings![0], { 'wings.bird': 'sen' }, p).id).toBe('chim'); p.totals['wings.lanterns'] = 80; expect(loadout('wings', { 'wings.bird': 'sen' }, p)).toEqual({ bird: 'sen' }); });
  it('keeps bests instead of adding them up, and opens the next scene', () => { let p = newPlayer('a'); for (const s of [1, 3, 2]) p = applyResult(p, { game: 'fury', mode: 'journey', difficulty: 1, score: 100, seconds: 9, maxCombo: 1, level: 1, won: false, stats: { x_s1: s, x_level: 2 }, at: 1 }, new Date(2027, 0, 5)).player; expect(p.totals['fury.x_s1']).toBe(3); expect(chosen('fury', SLOTS.fury![0], {}, p).id).toBe('2'); });
});
