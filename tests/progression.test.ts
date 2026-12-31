import { beforeEach, describe, expect, it } from 'vitest';
import { GAMES } from '../src/data/games';
import { ACHIEVEMENTS, addEntry, applyResult, completion, dailyChallenges, levelOf, newPlayer, normalize, overall, titleOf, weekKey, weeklyChallenge, xpFor, type BoardEntry, type Result } from '../src/state/progression';
import { mergeSave, useStore } from '../src/state/store';

const now = new Date(2027, 0, 5, 12);
const res = (o: Partial<Result> = {}): Result => ({ game: 'invaders', mode: 'arcade', difficulty: 1, score: 9000, seconds: 60, maxCombo: 5, level: 2, won: false, stats: {}, at: +now, ...o });

describe('normalised scores', () => {
  it('puts par at 500 and never passes 1000', () => { expect(normalize(9000, 9000)).toBe(500); expect(normalize(18000, 9000)).toBe(750); expect(normalize(1e9, 9000)).toBe(1000); expect(normalize(0, 9000)).toBe(0); expect(normalize(-5, 10)).toBe(0); });
  it('treats equal multiples of par equally in every game', () => { const all = GAMES.map((g) => normalize(g.par * 1.7, g.par)); expect(new Set(all).size).toBe(1); });
});
describe('levels', () => {
  it('is consistent at the boundaries', () => { for (let l = 1; l < 30; l++) { expect(levelOf(xpFor(l)).level).toBe(l); if (l > 1) expect(levelOf(xpFor(l) - 1).level).toBe(l - 1); } });
  it('hands out titles in order', () => { expect(titleOf(1)).toBe('Rookie'); expect(titleOf(4)).toBe('Challenger'); expect(titleOf(99)).toBe('Legend'); });
});
describe('applying a result', () => {
  it('stamps the passport once and does not mutate the old player', () => { const p = newPlayer('a'); const a = applyResult(p, res(), now); expect(p.stamps.invaders).toBeUndefined(); expect(a.out).toMatchObject({ stamp: true, postcard: true, newBest: true }); const b = applyResult(a.player, res({ score: 100 }), now); expect(b.out).toMatchObject({ stamp: false, newBest: false }); expect(b.player.games.invaders).toMatchObject({ best: 9000, plays: 2 }); });
  it('grants boss, combo and first-game achievements', () => { const { out } = applyResult(newPlayer('a'), res({ maxCombo: 31, stats: { bosses: 1 } }), now); expect(out.achievements.map((a) => a.id).sort()).toEqual(['boss', 'combo', 'first']); });
  it('gives World Traveller after every game', () => { let p = newPlayer('a'); for (const g of GAMES) p = applyResult(p, res({ game: g.id, score: 1 }), now).player; expect(p.achievements.world).toBeTruthy(); });
  it('does not count two-player boards as records', () => { const { player } = applyResult(newPlayer('a'), res({ game: 'carrom', score: 999, friendly: true }), now); expect(player.games.carrom).toMatchObject({ best: 0, bestNorm: 0, plays: 1 }); expect(player.stamps.carrom).toBeTruthy(); });
  it('completes a challenge only once', () => { const c = dailyChallenges(now)[0]; const stats = Object.fromEntries(['kills', 'bosses', 'lines', 'quads', 'pieces', 'orbs', 'length', 'gold', 'coins', 'queens', 'bricks', 'powers', 'levels', 'fruit', 'reactions', 'awakenings', 'x_swipe', 'x_distance', 'stars', 'slots', 'x_pure', 'gates', 'cleared', 'blocks', 'perfect', 'moves'].map((k) => [k, 999])); const r = res({ game: c.game, stats, maxCombo: 999 }); const a = applyResult(newPlayer('a'), r, now); expect(a.out.challenges.some((x) => x.id === c.id)).toBe(true); expect(applyResult(a.player, r, now).out.challenges).toHaveLength(0); });
});
describe('challenges', () => {
  it('are the same for everyone on a date and use three different games', () => { for (let d = 1; d < 60; d++) { const day = new Date(2027, 0, d), a = dailyChallenges(day); expect(a.map((c) => c.text)).toEqual(dailyChallenges(new Date(2027, 0, d, 23)).map((c) => c.text)); expect(new Set(a.map((c) => c.game)).size).toBe(3); } });
  it('keeps one weekly from Monday to Sunday', () => { expect(weekKey(new Date(2027, 0, 4))).toBe('2027-01-04'); expect(weekKey(new Date(2027, 0, 10))).toBe('2027-01-04'); expect(weeklyChallenge(new Date(2027, 0, 4)).id).toBe(weeklyChallenge(new Date(2027, 0, 10)).id); });
});
describe('leaderboards', () => {
  const e = (o: Partial<BoardEntry>): BoardEntry => ({ id: Math.random() + '', player: 'a', name: 'A', avatar: 0, board: 'prism', score: 1, norm: 1, at: 1, ...o });
  it('sorts by score, then by who got there first, and trims', () => { let l: BoardEntry[] = []; for (let i = 0; i < 70; i++) l = addEntry(l, e({ score: i % 10, at: i })); expect(l).toHaveLength(60); expect(l[0]).toMatchObject({ score: 9, at: 9 }); });
  it('adds up the best normalised score per game', () => { const l = [e({ norm: 400 }), e({ norm: 700 }), e({ board: 'serpent', norm: 100 }), e({ board: 'tour', norm: 4000 }), e({ player: 'b', norm: 750 })]; expect(overall(l).map((x) => [x.player, x.total])).toEqual([['a', 800], ['b', 750]]); });
});
describe('persistence', () => {
  beforeEach(() => useStore.getState().reset());
  it('survives a save and load', () => { useStore.getState().setProfile('Alam', 3); useStore.getState().record(res()); const s = useStore.getState(), raw = JSON.parse(JSON.stringify({ player: s.player, board: s.board, settings: s.settings, theme: s.theme })); useStore.getState().reset(); const back = mergeSave(raw, useStore.getState()); expect(back.player).toEqual(raw.player); expect(back.board).toHaveLength(1); expect(back.player.name).toBe('Alam'); });
  it('opens an old or damaged save', () => { const cur = useStore.getState(); expect(mergeSave(null, cur)).toBe(cur); const m = mergeSave({ player: { xp: 50, games: { prism: { best: 9 } } }, settings: { master: 0.1 } }, cur); expect(m.player.games.prism).toMatchObject({ best: 9, history: [] }); expect(m.player.games.serpent.plays).toBe(0); expect(m.settings.master).toBe(0.1); expect(m.settings.keys.fire.length).toBeGreaterThan(0); });
  it('renames existing scores with the player', () => { useStore.getState().record(res()); useStore.getState().setProfile('New', 1); expect(useStore.getState().board[0].name).toBe('New'); });
  it('reports completion between 0 and 100', () => { const p = newPlayer('a'); expect(completion(p)).toBe(0); for (const a of ACHIEVEMENTS) p.achievements[a.id] = 1; for (const g of GAMES) { p.stamps[g.id] = 1; p.postcards[g.id] = 1; } expect(completion(p)).toBe(100); });
});
