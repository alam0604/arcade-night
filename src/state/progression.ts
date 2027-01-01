/** Pure progression rules. No storage, no clock, no React: everything here is unit-tested. */
import { GAME, GAMES, type GameId } from '../data/games';
import { ENDLESS } from '../data/edition';
import { allOpen } from '../data/picks';
import { mulberry } from '../engine/base';

export interface Result { game: GameId; mode: string; difficulty: 0 | 1 | 2; score: number; seconds: number; maxCombo: number; level: number; won: boolean; stats: Record<string, number>; at: number; tour?: boolean }
export interface GameRecord { plays: number; best: number; bestNorm: number; seconds: number; wins: number; history: { score: number; norm: number; at: number }[] }
export interface Player {
  id: string; name: string; avatar: number; xp: number;
  games: Record<GameId, GameRecord>; totals: Record<string, number>;
  achievements: Record<string, number>; stamps: Partial<Record<GameId, number>>; postcards: Partial<Record<GameId, number>>;
  challenges: Record<string, number>; tours: TourRecord[];
  /** Best and plays for each mode, as game:mode. */ modes: Record<string, { best: number; plays: number }>;
  /** 2 once Paper Wings scores use the scale with one point per obstacle. */ flight: number; /** 1 once Serpent runs are kept by mode. */ jade: number;
}
export interface TourRecord { at: number; total: number; norms: Partial<Record<GameId, number>>; seconds: number; /** Short legs. Kept out of the tour ranking. */ quick?: boolean; /** How many places were visited. Older saves had five. */ stops?: number }

export const emptyRecord = (): GameRecord => ({ plays: 0, best: 0, bestNorm: 0, seconds: 0, wins: 0, history: [] });
export const newPlayer = (id: string, name = 'Player', avatar = 0): Player => ({
  id, name, avatar, xp: 0, games: Object.fromEntries(GAMES.map((g) => [g.id, emptyRecord()])) as Player['games'], totals: {}, achievements: {}, stamps: {}, postcards: {}, challenges: {}, tours: [], modes: {}, flight: 2, jade: 1,
});

/**
 * 0 to 1000. Par scores 500 and every further par halves the distance to 1000,
 * so one runaway score cannot outweigh the other games.
 */
export const normalize = (score: number, par: number) => Math.round(1000 * (1 - Math.pow(2, -Math.max(0, score) / par)));
export const legPar = (g: GameId, seconds: number) => GAME[g].tourPar * (seconds / 90);

export const xpFor = (level: number) => Math.round(120 * Math.pow(level - 1, 1.5)); // total XP needed to be this level
export function levelOf(xp: number) { let l = 1; while (xp >= xpFor(l + 1)) l++; return { level: l, into: xp - xpFor(l), need: xpFor(l + 1) - xpFor(l) }; }
export const TITLES: [number, string][] = [[1, 'Rookie'], [4, 'Challenger'], [8, 'Globetrotter'], [13, 'Arcade Master'], [20, 'Legend']];
export const titleOf = (level: number) => TITLES.reduce((t, [l, n]) => (level >= l ? n : t), 'Rookie');
/** Judged on the average per stop, so short and long tours use the same titles. */
export const tourRank = (total: number, stops: number) => (total / stops >= 800 ? 'Legend of the World' : total / stops >= 600 ? 'Arcade Master' : total / stops >= 400 ? 'Globetrotter' : total / stops >= 200 ? 'Challenger' : 'Rookie');

export interface Achievement { id: string; name: string; text: string; icon: GameId | 'star'; test: (p: Player, r?: Result) => boolean }
const S = (r: Result | undefined, g: GameId, k: string) => (r?.game === g ? r.stats[k] ?? 0 : 0);
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First Contact', text: 'Finish your first game', icon: 'star', test: (p) => plays(p) >= 1 },
  { id: 'world', name: 'World Traveller', text: 'Play every game', icon: 'star', test: (p) => GAMES.every((g) => p.stamps[g.id]) },
  { id: 'combo', name: 'Combo King', text: 'Reach a combo of 30 in any game', icon: 'star', test: (_, r) => (r?.maxCombo ?? 0) >= 30 },
  { id: 'boss', name: 'Neon Legend', text: 'Defeat a boss in Neon Invaders', icon: 'invaders', test: (_, r) => S(r, 'invaders', 'bosses') >= 1 },
  { id: 'boss2', name: 'Lantern Bearer', text: 'Defeat two bosses in one run', icon: 'invaders', test: (_, r) => S(r, 'invaders', 'bosses') >= 2 },
  { id: 'quad', name: 'Four Square', text: 'Clear four rows at once in Blockverse', icon: 'blockverse', test: (_, r) => S(r, 'blockverse', 'quads') >= 1 },
  { id: 'lines', name: 'Crystal Order', text: 'Clear 40 rows in one run', icon: 'blockverse', test: (_, r) => S(r, 'blockverse', 'lines') >= 40 },
  { id: 'long', name: 'Sea Dragon', text: 'Grow Serpent to length 30', icon: 'serpent', test: (_, r) => S(r, 'serpent', 'length') >= 30 },
  { id: 'survive', name: 'Deep Breath', text: 'Last two minutes in Serpent Hardcore', icon: 'serpent', test: (_, r) => r?.mode === 'hardcore' && S(r, 'serpent', 'survived') >= 120 },
  { id: 'pearl', name: 'First Pearl', text: 'Collect your first Dragon Pearl', icon: 'serpent', test: (p) => (p.totals['serpent.pearls'] ?? 0) >= 1 },
  { id: 'guardian', name: 'Jade Guardian', text: 'Evolve into the Forest Guardian', icon: 'serpent', test: (_, r) => S(r, 'serpent', 'x_stage') >= 3 },
  { id: 'golden', name: 'Celestial Awakening', text: 'Awaken the dragon', icon: 'serpent', test: (_, r) => S(r, 'serpent', 'awakenings') >= 1 },
  { id: 'hunter', name: 'Treasure Hunter', text: 'Collect 100 rare treasures', icon: 'serpent', test: (p) => (p.totals['serpent.rare'] ?? 0) >= 100 },
  { id: 'kingdoms', name: 'Kingdom Traveller', text: 'See all five kingdoms', icon: 'serpent', test: (_, r) => S(r, 'serpent', 'x_worlds') >= 5 },
  { id: 'master100', name: 'Serpent Master', text: 'Grow to length 100', icon: 'serpent', test: (_, r) => S(r, 'serpent', 'length') >= 100 },
  { id: 'dragonlegend', name: 'Dragon Legend', text: 'Score 25,000 in one ranked run', icon: 'serpent', test: (_, r) => r?.game === 'serpent' && ranked('serpent', r.mode) && r.score >= 25000 },
  { id: 'glass', name: 'Glazier', text: 'Clear three levels in one Prism Breaker run', icon: 'prism', test: (_, r) => S(r, 'prism', 'levels') >= 3 },
  { id: 'multi', name: 'Light Show', text: 'Keep six balls in play at once', icon: 'prism', test: (_, r) => S(r, 'prism', 'balls') >= 6 },
  { id: 'react1', name: 'First Reaction', text: 'Mix two elements in Astral Alchemy', icon: 'slice', test: (_, r) => S(r, 'slice', 'reactions') >= 1 },
  { id: 'alchemist', name: 'Grand Alchemist', text: 'Make all five reactions in one run', icon: 'slice', test: (_, r) => S(r, 'slice', 'x_kinds') >= 5 },
  { id: 'awakened', name: 'Astral Awakening', text: 'Fill the row of moons', icon: 'slice', test: (_, r) => S(r, 'slice', 'awakenings') >= 1 },
  { id: 'borrowed', name: 'Borrowed Time', text: 'Last 75 seconds in Survival', icon: 'slice', test: (_, r) => S(r, 'slice', 'x_survived') >= 75 },
  { id: 'onecut', name: 'Clean Cut', text: 'Slice five fruits in one swipe', icon: 'slice', test: (_, r) => S(r, 'slice', 'x_swipe') >= 5 },
  { id: 'fold1', name: 'First Fold', text: 'Complete a flight in Paper Wings', icon: 'wings', test: (_, r) => r?.game === 'wings' },
  { id: 'thousand', name: 'Thousand Wings', text: 'Pass 100 obstacles in all', icon: 'wings', test: (p) => (p.totals['wings.gates'] ?? 0) >= 100 },
  { id: 'folder', name: 'Master Folder', text: 'Pass an obstacle in all three forms in one flight', icon: 'wings', test: (_, r) => S(r, 'wings', 'x_forms') >= 3 },
  { id: 'moonlit', name: 'Moonlight Traveller', text: 'Reach the Moonlit Garden', icon: 'wings', test: (_, r) => S(r, 'wings', 'x_land') >= 4 },
  { id: 'perfect', name: 'Pure Crane', text: 'Pass 25 obstacles in a row without folding', icon: 'wings', test: (_, r) => S(r, 'wings', 'x_pure') >= 25 },
  { id: 'master_paper', name: 'Paper Master', text: 'Unlock every paper, print and skin', icon: 'wings', test: (p) => allOpen('wings', p) },
  { id: 'sky', name: 'Sky Dancer', text: 'Make 10 perfect passes in a row', icon: 'wings', test: (_, r) => S(r, 'wings', 'x_streak') >= 10 },
  { id: 'rising', name: 'Phoenix Rising', text: 'Wake the phoenix', icon: 'wings', test: (_, r) => S(r, 'wings', 'awakenings') >= 1 },
  { id: 'fuser', name: 'Alchemy of Flight', text: 'Discover every power-up fusion', icon: 'wings', test: (p) => ['storm', 'harvest', 'treasure', 'astral', 'rebirth'].every((f) => p.totals[`wings.fus_${f}`]) },
  { id: 'treasurer', name: 'Treasure Master', text: 'Collect 500 golden stars', icon: 'wings', test: (p) => (p.totals['wings.stars'] ?? 0) >= 500 },
  { id: 'dims', name: 'Dimension Traveller', text: 'Visit every bonus world', icon: 'wings', test: (p) => ['garden', 'kingdom', 'forest'].every((d) => p.totals[`wings.dim_${d}`]) },
  { id: 'paper250', name: 'Paper Legend', text: 'Score 250 in one ranked flight', icon: 'wings', test: (_, r) => r?.game === 'wings' && ranked('wings', r.mode) && r.score >= 250 },
  { id: 'tour', name: 'Round Trip', text: 'Finish a world tour', icon: 'star', test: (p) => p.tours.length >= 1 },
  { id: 'tour3', name: 'Grand Tourist', text: 'Average 600 a stop on a grand tour', icon: 'star', test: (p) => p.tours.some((t) => !t.quick && t.total / (t.stops ?? 5) >= 600) },
  { id: 'cards', name: 'Pen Pal', text: 'Collect every postcard', icon: 'star', test: (p) => GAMES.every((g) => p.postcards[g.id]) },
  { id: 'daily', name: 'Regular', text: 'Complete five challenges', icon: 'star', test: (p) => Object.keys(p.challenges).length >= 5 },
  { id: 'master', name: 'Arcade Master', text: 'Earn every other achievement', icon: 'star', test: (p) => ACHIEVEMENTS.every((a) => a.id === 'master' || p.achievements[a.id]) },
];
/** Badges about levels, boards, modes and tours do not exist on the endless site. */
if (ENDLESS) { const gone = new Set(['glass', 'survive', 'borrowed', 'tour', 'tour3']); for (let i = ACHIEVEMENTS.length; i--;) if (gone.has(ACHIEVEMENTS[i].id)) ACHIEVEMENTS.splice(i, 1); const say = (id: string, name: string, text: string) => Object.assign(ACHIEVEMENTS.find((a) => a.id === id)!, { name, text }); say('moonlit', 'Moonlight Traveller', 'Pass 60 obstacles in one flight'); }
/** Paper Wings and Serpent keep a record and a ranking for every mode. Zen has neither. */
export const SPLIT: GameId[] = ['wings', 'serpent'];
export const ranked = (g: GameId, mode: string) => !(SPLIT.includes(g) && mode === 'zen');
export const bestOf = (p: Player, g: GameId, mode: string) => (SPLIT.includes(g) ? p.modes[`${g}:${mode}`]?.best ?? 0 : p.games[g].best);
export const parOf = (g: GameId, mode: string) => GAME[g].modes.find((m) => m.id === mode)?.par ?? GAME[g].par;
export const plays = (p: Player) => GAMES.reduce((n, g) => n + p.games[g.id].plays, 0);

export interface Challenge { id: string; game: GameId; text: string; goal: number; xp: number; read: (r: Result) => number }
type Tpl = [GameId, string, number[], (r: Result) => number];
const st = (k: string) => (r: Result) => r.stats[k] ?? 0;
const DAILY: Tpl[] = [
  ['invaders', 'Shoot down {n} invaders in one run', [60, 90, 120], st('kills')], ['invaders', 'Reach a chain of {n}', [20, 30, 40], (r) => r.maxCombo], ['invaders', 'Defeat a boss', [1], st('bosses')],
  ['blockverse', 'Clear {n} rows in one run', [15, 25, 30], st('lines')], ['blockverse', 'Clear four rows at once', [1], st('quads')], ['blockverse', 'Place {n} crystals', [60, 80], st('pieces')],
  ['serpent', 'Eat {n} fruits in one run', [30, 45, 60], st('orbs')], ['serpent', 'Reach length {n}', [18, 24], st('length')], ['serpent', 'Eat {n} golden peaches', [4, 7], st('gold')], ['serpent', 'Find {n} Dragon Pearls', [3, 5], st('pearls')], ['serpent', 'Awaken the dragon', [1], st('awakenings')], ['serpent', 'Evolve to stage {n}', [2, 3], st('x_stage')], ['serpent', 'Follow a whole treasure trail', [1], st('trails')],
  ['prism', 'Break {n} bricks in one run', [80, 120, 160], st('bricks')], ['prism', 'Catch {n} power-ups', [4, 6], st('powers')], ['prism', 'Clear {n} levels', [2], st('levels')],
];
const NEW_DAILY: Tpl[] = [
  ['slice', 'Slice {n} fruits in one run', [60, 90, 120], st('fruit')], ['slice', 'Set off {n} reactions', [4, 7], st('reactions')], ['slice', 'Reach an Astral Awakening', [1], st('awakenings')], ['slice', 'Slice {n} fruits in one swipe', [4, 5], st('x_swipe')],
  ['wings', 'Fly {n} metres', [250, 400], st('x_distance')], ['wings', 'Collect {n} golden stars', [3, 5], st('stars')], ['wings', 'Thread {n} slots as a dart', [1, 2], st('slots')], ['wings', 'Make {n} perfect passes in one flight', [8, 15], st('perfects')], ['wings', 'Wake the phoenix', [1], st('awakenings')], ['wings', 'Mix two power-ups', [1], st('fusions')], ['wings', 'Open {n} gift boxes in one flight', [1, 2], st('boxes')], ['wings', 'Pass {n} obstacles in a row without folding', [12, 20], st('x_pure')],
];
DAILY.push(...NEW_DAILY);
const WEEKLY: Tpl[] = [
  ['invaders', 'Defeat {n} bosses in one run', [2], st('bosses')], ['blockverse', 'Clear {n} rows in one run', [60], st('lines')], ['serpent', 'Reach length {n}', [45], st('length')],
  ['prism', 'Clear {n} levels in one run', [5], st('levels')],
  ['slice', 'Reach {n} Awakenings in one run', [3], st('awakenings')], ['wings', 'Fly {n} metres', [900], st('x_distance')], 
];
if (ENDLESS) { const drop = (l: Tpl[]) => { for (let i = l.length; i--;) if (/level/.test(l[i][1])) l.splice(i, 1); }; drop(DAILY); drop(WEEKLY); }
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };
const make = (t: Tpl, id: string, rnd: () => number, xp: number): Challenge => { const goal = t[2][(rnd() * t[2].length) | 0]; return { id, game: t[0], text: t[1].replace('{n}', String(goal)), goal, xp, read: t[3] }; };
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Monday of the week, as a day key. */
export const weekKey = (d: Date) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return dayKey(m); };
/** Everyone gets the same three on the same date: the date is the seed. */
export function dailyChallenges(d: Date): Challenge[] {
  const key = dayKey(d), rnd = mulberry(hash(key)), used = new Set<GameId>(), out: Challenge[] = [];
  while (out.length < 3) { const t = DAILY[(rnd() * DAILY.length) | 0]; if (used.has(t[0])) continue; used.add(t[0]); out.push(make(t, `d:${key}:${out.length}`, rnd, 80)); }
  return out;
}
export function weeklyChallenge(d: Date): Challenge { const key = weekKey(d), rnd = mulberry(hash('w' + key)); return make(WEEKLY[(rnd() * WEEKLY.length) | 0], `w:${key}`, rnd, 300); }

export interface Outcome { norm: number; xp: number; newBest: boolean; prevBest: number; stamp: boolean; postcard: boolean; achievements: Achievement[]; challenges: Challenge[]; levelUp: number | null }

export function applyResult(p0: Player, r: Result, now: Date, par = parOf(r.game, r.mode)): { player: Player; out: Outcome } {
  const p: Player = { ...p0, games: { ...p0.games }, totals: { ...p0.totals }, achievements: { ...p0.achievements }, stamps: { ...p0.stamps }, postcards: { ...p0.postcards }, challenges: { ...p0.challenges }, modes: { ...p0.modes } };
  const old = p.games[r.game], counts = ranked(r.game, r.mode), norm = counts ? normalize(r.score, par) : 0, key = `${r.game}:${r.mode}`, was = p.modes[key] ?? { best: 0, plays: 0 }, prev = SPLIT.includes(r.game) ? was.best : old.best;
  const newBest = counts && !r.tour && r.score > prev; p.modes[key] = { best: newBest ? Math.max(was.best, r.score) : was.best, plays: was.plays + 1 };
  p.games[r.game] = {
    plays: old.plays + 1, seconds: old.seconds + r.seconds, wins: old.wins + (r.stats.wins ?? 0),
    best: newBest ? Math.max(old.best, r.score) : old.best, bestNorm: Math.max(old.bestNorm, norm),
    history: counts ? [...old.history, { score: r.score, norm, at: r.at }].slice(-30) : old.history,
  };
  for (const [k, v] of Object.entries(r.stats)) if (k.startsWith('x_')) p.totals[`${r.game}.${k}`] = Math.max(p.totals[`${r.game}.${k}`] ?? 0, v); else if (k !== 'length' && k !== 'balls') p.totals[`${r.game}.${k}`] = (p.totals[`${r.game}.${k}`] ?? 0) + v;
  p.totals.maxCombo = Math.max(p.totals.maxCombo ?? 0, r.maxCombo);

  const before = levelOf(p.xp).level;
  let xp = 20 + Math.round(norm / 4) + (newBest && prev > 0 ? 30 : 0);
  const stamp = !p.stamps[r.game]; if (stamp) { p.stamps[r.game] = r.at; xp += 60; }
  const postcard = !p.postcards[r.game] && norm >= 500; if (postcard) { p.postcards[r.game] = r.at; xp += 60; }
  const done = [...dailyChallenges(now), weeklyChallenge(now)].filter((c) => c.game === r.game && !p.challenges[c.id] && c.read(r) >= c.goal);
  for (const c of done) { p.challenges[c.id] = r.at; xp += c.xp; }
  const got = grantAchievements(p, r.at, r); xp += got.length * 50;
  p.xp += xp;
  const after = levelOf(p.xp).level;
  return { player: p, out: { norm, xp, newBest, prevBest: prev, stamp, postcard, achievements: got, challenges: done, levelUp: after > before ? after : null } };
}
/** Mutates p.achievements. Loops because "Arcade Master" depends on the others. */
export function grantAchievements(p: Player, at: number, r?: Result): Achievement[] {
  const got: Achievement[] = []; let again = true;
  while (again) { again = false; for (const a of ACHIEVEMENTS) if (!p.achievements[a.id] && a.test(p, r)) { p.achievements[a.id] = at; got.push(a); again = true; } }
  return got;
}
export function completion(p: Player) {
  const have = Object.keys(p.achievements).length + Object.keys(p.stamps).length + Object.keys(p.postcards).length;
  return Math.round((have / (ACHIEVEMENTS.length + GAMES.length * 2)) * 100);
}

export interface BoardEntry { id: string; player: string; name: string; avatar: number; board: GameId | 'tour' | 'booth'; score: number; norm: number; at: number; mode?: string }
export function addEntry(list: BoardEntry[], e: BoardEntry, keep = 60): BoardEntry[] {
  const own = (x: BoardEntry) => x.board === e.board && (x.board === 'tour' || x.board === 'booth' || !SPLIT.includes(x.board) || x.mode === e.mode), same = [...list.filter(own), e].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, keep);
  return [...list.filter((x) => !own(x)), ...same];
}
/** Best normalised score per game, summed per player, out of 1,000 each. */
export function overall(list: BoardEntry[]) {
  const m = new Map<string, { name: string; avatar: number; best: Partial<Record<string, number>> }>();
  for (const e of list) { if (e.board === 'tour' || e.board === 'booth') continue; const p = m.get(e.player) ?? { name: e.name, avatar: e.avatar, best: {} }; p.name = e.name; p.avatar = e.avatar; p.best[e.board] = Math.max(p.best[e.board] ?? 0, e.norm); m.set(e.player, p); }
  return [...m].map(([player, v]) => ({ player, name: v.name, avatar: v.avatar, best: v.best, total: Object.values(v.best).reduce<number>((a, b) => a + (b ?? 0), 0) })).sort((a, b) => b.total - a.total);
}
