import { beforeEach, describe, expect, it } from 'vitest';
import { DECOS, DECO, SKIES, buy, emptyGarden, lively, openSky, place, readGarden, remove, starsLeft } from '../src/data/garden';
import { SLOTS, loadout } from '../src/data/picks';
import { MODES } from '../src/games/flight/rules';
import { GAME } from '../src/data/games';
import { ACHIEVEMENTS, addEntry, applyResult, bestOf, newPlayer, parOf, ranked, type BoardEntry, type Result } from '../src/state/progression';
import { mergeSave, useStore } from '../src/state/store';

const now = new Date(2027, 0, 5, 12), wings = (o: Partial<Result> = {}): Result => ({ game: 'wings', mode: 'adventure', difficulty: 1, score: 100, seconds: 90, maxCombo: 3, level: 1, won: false, stats: {}, at: +now, ...o });
const got = (r: Result, p = newPlayer('a')) => applyResult(p, r, now).out.achievements.map((a) => a.id);

describe('a record for every mode', () => {
  it('offers the seven modes of the brief', () => { expect(GAME.wings.modes.map((m) => m.id).sort()).toEqual(['adventure', 'chaos', 'classic', 'daily', 'hardcore', 'treasure', 'zen']); for (const m of GAME.wings.modes) expect(MODES[m.id]).toBeTruthy(); });
  it('keeps them apart', () => { let p = newPlayer('a'); p = applyResult(p, wings(), now).player; const b = applyResult(p, wings({ mode: 'classic', score: 20 }), now); expect(b.out.newBest).toBe(true); p = b.player; expect([bestOf(p, 'wings', 'adventure'), bestOf(p, 'wings', 'classic'), bestOf(p, 'wings', 'chaos')]).toEqual([100, 20, 0]); expect(p.games.wings.best).toBe(100); expect(applyResult(p, wings({ mode: 'classic', score: 19 }), now).out.newBest).toBe(false); });
  it('measures each mode against its own par', () => { expect(parOf('wings', 'classic')).toBe(45); expect(applyResult(newPlayer('a'), wings({ mode: 'classic', score: 45 }), now).out.norm).toBe(500); });
  it('never ranks a Zen flight, but still counts its stars', () => { expect(ranked('wings', 'zen')).toBe(false); const { player, out } = applyResult(newPlayer('a'), wings({ mode: 'zen', score: 999, stats: { stars: 7 } }), now); expect(out.newBest).toBe(false); expect(player.games.wings.best).toBe(0); expect(player.games.wings.history).toHaveLength(0); expect(player.totals['wings.stars']).toBe(7); expect(got(wings({ mode: 'zen', score: 999 }))).not.toContain('paper250'); });
  it('ranks each mode in its own list', () => { const e = (mode: string, score: number): BoardEntry => ({ id: `${mode}${score}`, playerId: 'a', name: 'A', board: 'wings', score, norm: 1, at: 1, mode } as any); let b: BoardEntry[] = []; for (let i = 0; i < 40; i++) { b = addEntry(b, e('adventure', i)); b = addEntry(b, e('classic', i)); } const n = (m: string) => b.filter((x) => x.mode === m).length; expect(n('adventure')).toBe(n('classic')); expect(n('classic')).toBeGreaterThanOrEqual(20); expect(b.filter((x) => x.mode === 'classic')[0].score).toBe(39); });
});
describe('flights from before', () => {
  const old = { onboarded: true, player: { ...newPlayer('a'), flight: undefined, modes: undefined, games: { ...newPlayer('a').games, wings: { ...newPlayer('a').games.wings, best: 1130, plays: 4, history: [{ score: 1130, norm: 500, at: 1 }] } } }, board: [{ id: 'x', playerId: 'a', name: 'A', board: 'wings', score: 1130, norm: 500, at: 1 }, { id: 'y', playerId: 'a', name: 'A', board: 'slice', score: 900, norm: 300, at: 1 }] };
  it('move to the new scale once, into a list of their own', () => { const s = mergeSave(old as any, useStore.getState()); expect(s.player.games.wings.best).toBe(113); expect(s.player.games.wings.history[0].score).toBe(113); expect(s.board[0]).toMatchObject({ score: 113, mode: 'before' }); expect(s.board[1].score).toBe(900); expect(bestOf(s.player, 'wings', 'adventure')).toBe(0); const again = mergeSave(JSON.parse(JSON.stringify(s)), useStore.getState()); expect(again.player.games.wings.best).toBe(113); expect(again.board[0].score).toBe(113); });
});
describe('badges of the sky', () => {
  it('come from the real thing', () => { expect(got(wings({ stats: { x_streak: 10 } }))).toContain('sky'); expect(got(wings({ stats: { x_streak: 9 } }))).not.toContain('sky'); expect(got(wings({ stats: { awakenings: 1 } }))).toContain('rising'); expect(got(wings({ score: 250 }))).toContain('paper250'); expect(got(wings({ stats: { stars: 500 } }))).toContain('treasurer'); });
  it('add up over many flights', () => { let p = newPlayer('a'); const ids = ['storm', 'harvest', 'treasure', 'astral', 'rebirth']; ids.forEach((f, i) => { const r = applyResult(p, wings({ stats: { [`fus_${f}`]: 1, ...(i < 3 ? { [`dim_${['garden', 'kingdom', 'forest'][i]}`]: 1 } : {}) } }), now); p = r.player; expect(!!p.achievements.fuser).toBe(i === 4); expect(!!p.achievements.dims).toBe(i >= 2); }); });
  it('have names and ids of their own', () => { expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length); expect(new Set(ACHIEVEMENTS.map((a) => a.name)).size).toBe(ACHIEVEMENTS.length); });
});
describe('papers and skins', () => {
  it('open only when earned, and several skins can be worn', () => { const p = newPlayer('a'), picks = { 'wings.paper': 'celestial', 'wings.guise': 'rose,legendary' }; expect(loadout('wings', picks, p)).toMatchObject({ paper: 'ivory', guise: '' }); p.totals = { 'wings.dims_won': 2, 'wings.glides': 25, 'wings.awakenings': 10 }; expect(loadout('wings', picks, p)).toMatchObject({ paper: 'celestial', guise: 'rose,legendary' }); });
  it('tell how each one is earned', () => { for (const s of SLOTS.wings!) for (const o of s.options) if (!o.open(newPlayer('b'))) expect(o.how).toBeTruthy(); });
});
describe('the sanctuary', () => {
  const rich = { ...newPlayer('a'), totals: { 'wings.stars': 1000 } };
  it('has everything the brief lists', () => expect(DECOS.map((d) => d.id).sort()).toEqual(['bridge', 'butterflies', 'cherry', 'cranes', 'dragon', 'flowers', 'island', 'koi', 'lantern', 'temple']));
  it('spends stars and never goes below nothing', () => { let g = emptyGarden(); expect(buy(g, 'dragon', 79, 'a')).toBeNull(); g = buy(g, 'dragon', 1000, 'a')!; expect(starsLeft(rich, g)).toBe(920); expect(starsLeft(newPlayer('x'), g)).toBe(0); });
  it('stops at the limit of each piece', () => { for (const d of DECOS) { let g = emptyGarden(); for (let i = 0; i < d.max; i++) g = buy(g, d.id, 1e6, `${i}`)!; expect(buy(g, d.id, 1e6, 'z')).toBeNull(); for (const q of g.put) { expect(Math.abs(q.x)).toBeLessThanOrEqual(1); expect(q.y).toBeGreaterThanOrEqual(0); expect(q.y).toBeLessThanOrEqual(1); } } });
  it('moves pieces inside the garden and gives stars back', () => { let g = buy(emptyGarden(), 'temple', 99, 'a')!; g = place(g, 'a', 5, -3); expect(g.put[0]).toMatchObject({ x: 1, y: 0 }); g = remove(g, 'a'); expect(g).toMatchObject({ put: [], spent: 0 }); });
  it('opens a sky once and then changes it freely', () => { let g = emptyGarden(); expect(openSky(g, 'moon', 79)).toBeNull(); g = openSky(g, 'moon', 80)!; expect(g).toMatchObject({ sky: 'moon', spent: 80 }); g = openSky(openSky(g, 'day', 0)!, 'moon', 0)!; expect(g).toMatchObject({ sky: 'moon', spent: 80 }); expect(SKIES).toHaveLength(3); });
  it('grows more lively as it fills', () => { let g = emptyGarden(), last = lively(g); for (let i = 0; i < 10; i++) { g = buy(g, 'flowers', 99, `${i}`)!; expect(lively(g)).toBeGreaterThan(last); last = lively(g); } });
  it('survives a damaged save', () => { expect(readGarden(null)).toEqual(emptyGarden()); expect(readGarden({ put: [{ k: 'gone', x: 1, y: 1 }, { id: 'a', k: 'koi', x: 0, y: 0.5 }, { k: 'koi', x: NaN }], sky: 'mars', skies: ['mars', 'moon'], spent: 'x' })).toMatchObject({ put: [{ id: 'a' }], sky: 'day', skies: ['day', 'moon'], spent: 0 }); });
  describe('in the saved game', () => {
    beforeEach(() => useStore.setState({ player: { ...newPlayer('a'), totals: { 'wings.stars': 60 } }, garden: emptyGarden() }));
    it('buys, moves, puts away and refuses what is too dear', () => { const S = useStore.getState(), id = S.gardenBuy('koi')!; expect(id).toBeTruthy(); expect(S.gardenBuy('temple')).toBeNull(); S.gardenMove(id, 0.2, 0.9); const m = mergeSave(JSON.parse(JSON.stringify({ player: useStore.getState().player, garden: useStore.getState().garden })), useStore.getState()); expect(m.garden.put[0]).toMatchObject({ k: 'koi', x: 0.2, y: 0.9 }); S.gardenRemove(id); expect(useStore.getState().garden.spent).toBe(0); expect(S.gardenSky('sunset')).toBe(true); expect(DECO.koi.cost).toBe(30); });
  });
});
