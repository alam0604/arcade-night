/** Every number worth tuning in Paper Wings. No logic that depends on the running game. */
export type PowerId = 'shield' | 'rush' | 'slow' | 'tiny' | 'spirit' | 'magnet' | 'phoenix' | 'golden';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type FusionId = 'storm' | 'harvest' | 'treasure' | 'astral' | 'rebirth';
export type DimId = 'garden' | 'kingdom' | 'forest';
export type EventId = 'sakura' | 'portal' | 'wind' | 'starfall' | 'mirror' | 'golden' | 'parade';
export type CharmId = 'dragon' | 'owl' | 'hummingbird';
export type Reward = 'boost' | 'stars' | 'energy' | 'paper' | 'feather' | 'dimension' | 'charm';

export const SCORE = { pass: 1, perfect: 3, narrow: 2, star: 5, feather: 2, petal: 1, slot: 3, dimension: 25, /** Perfect passes in a row, and what they multiply by. */ combo: [[10, 3], [5, 2]] as [number, number][], /** No mix of effects can go past this. */ cap: 6 };
/** How much each thing fills the Origami Energy meter. */
export const CHARGE = { pass: 0.009, perfect: 0.022, frag: 0.003, star: 0.012, feather: 0.1, combo: 0.05, challenge: 0.25, petal: 0.008 };
export const AWAKE = 8, AWAKE_X = 3;

export interface Power { name: string; rarity: Rarity; time: number; color: string; /** What it changes while it lasts. */ mod: Partial<Mods>; /** Kept for later when picked up, if the pocket is empty. */ keep?: boolean }
export interface Mods { /** Forward speed. */ speed: number; /** Speed of the world around the bird. */ flow: number; /** Size of the bird. */ size: number; /** Nothing solid touches it. */ ghost: number; /** Flies itself through the gaps. */ auto: number; /** Takes one hit. */ guard: number; /** Reach of the pull on collectibles. */ pull: number; /** Score and collectibles. */ gain: number }
export const PLAIN: Mods = { speed: 1, flow: 1, size: 1, ghost: 0, auto: 0, guard: 0, pull: 0, gain: 1 };
/** How two effects on the same thing are settled. Nothing ever adds up. */
export const SETTLE: Record<keyof Mods, 'max' | 'min'> = { speed: 'max', flow: 'min', size: 'min', ghost: 'max', auto: 'max', guard: 'max', pull: 'max', gain: 'max' };
export const POWERS: Record<PowerId, Power> = {
  shield: { name: 'Paper Shield', rarity: 'common', time: 12, color: '#f2c65a', mod: { guard: 1 } },
  tiny: { name: 'Pocket Wings', rarity: 'common', time: 8, color: '#8fcfae', mod: { size: 0.6 } },
  magnet: { name: 'Star Magnet', rarity: 'common', time: 10, color: '#f08ea8', mod: { pull: 210 } },
  rush: { name: 'Wind Rush', rarity: 'rare', time: 3, color: '#7fc4de', mod: { speed: 2, ghost: 1, auto: 1 }, keep: true },
  slow: { name: 'Time Fold', rarity: 'rare', time: 5, color: '#b9a5df', mod: { flow: 0.5 }, keep: true },
  golden: { name: 'Golden Flight', rarity: 'rare', time: 10, color: '#ecb93a', mod: { gain: 2 }, keep: true },
  spirit: { name: 'Spirit Wings', rarity: 'epic', time: 4, color: '#cdb6ff', mod: { ghost: 1 }, keep: true },
  phoenix: { name: 'Phoenix Feather', rarity: 'legendary', time: 0, color: '#ff9d4a', mod: {} },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];
export const WEIGHT: Record<Rarity, number> = { common: 20, rare: 9, epic: 8, legendary: 3.5 };
/** These pull the same thing in opposite directions, so the newer one wins. */
export const CLASH: [PowerId, PowerId][] = [['rush', 'slow'], ['spirit', 'shield']];
export interface Fusion { id: FusionId; name: string; of: [PowerId, PowerId]; time: number; color: string; hint: string; mod: Partial<Mods> }
export const FUSIONS: Fusion[] = [
  { id: 'storm', name: 'Storm Rider', of: ['rush', 'shield'], time: 5, color: '#8fd4f0', hint: 'Long, protected speed', mod: { speed: 2, ghost: 1, auto: 1, guard: 1 } },
  { id: 'harvest', name: 'Star Harvest', of: ['slow', 'magnet'], time: 6, color: '#d8a5e8', hint: 'The whole sky comes to you', mod: { flow: 0.5, pull: 460 } },
  { id: 'treasure', name: 'Tiny Treasure', of: ['tiny', 'golden'], time: 8, color: '#f0d060', hint: 'Small bird, triple score', mod: { size: 0.6, gain: 3 } },
  { id: 'astral', name: 'Astral Flight', of: ['spirit', 'rush'], time: 4.5, color: '#b7a2ff', hint: 'Through everything', mod: { speed: 2.4, ghost: 1, auto: 1 } },
  { id: 'rebirth', name: 'Golden Rebirth', of: ['phoenix', 'golden'], time: 6, color: '#ffb44a', hint: 'Back again, worth triple', mod: { gain: 3 } },
];
/** After one way of being untouchable ends, the next has to wait this long. */
export const REST = 2.5;

export const BOX: [Reward, number][] = [['boost', 34], ['stars', 24], ['energy', 16], ['dimension', 8], ['charm', 7], ['paper', 6], ['feather', 5]];
/** Papers that only come out of boxes. */
export const BOX_PAPERS = ['galaxy', 'plum', 'mint'];
export const CHARM_TIME: Record<CharmId, number> = { dragon: 7, owl: 7, hummingbird: 9 };
export const DIM_TIME = 12.5;
export const DIMS: Record<DimId, { name: string; goal: number; task: string }> = { garden: { name: 'Celestial Garden', goal: 18, task: 'Gather 18 lights' }, kingdom: { name: 'Golden Kingdom', goal: 3, task: 'Open 3 treasures' }, forest: { name: 'Dream Forest', goal: 12, task: 'Find 12 hidden lights' } };
export const EVENTS: Record<EventId, { name: string; gates: number }> = { sakura: { name: 'Sakura Storm', gates: 5 }, portal: { name: 'Mystery Portal', gates: 3 }, wind: { name: 'Wind Festival', gates: 5 }, starfall: { name: 'Starfall', gates: 5 }, mirror: { name: 'Mirror Portal', gates: 3 }, golden: { name: 'Golden Hour', gates: 7 }, parade: { name: 'Paper Parade', gates: 6 } };
/** Warning, upside-down time, and the turn itself, in seconds. */
export const MIRROR = { warn: 3, time: 8, turn: 0.8 };

export interface Mode { lives: number; base: number; gain: number; top: number; size: number; shrink: number; /** Obstacles between power-ups, 0 for none. */ powers: number; ban: PowerId[]; /** Obstacles between world events, 0 for none. */ events: number; first: number; /** Share of obstacles that move, at the start and later. */ moves: [number, number]; forms: boolean; boxes: number; charms: number; zen?: boolean; rich?: boolean; ranked: boolean }
const adventure: Mode = { lives: 3, base: 186, gain: 110, top: 300, size: 196, shrink: 42, powers: 6, ban: [], events: 9, first: 9, moves: [0.3, 0.65], forms: true, boxes: 15, charms: 23, ranked: true };
export const MODES: Record<string, Mode> = {
  adventure, daily: adventure, endless: { ...adventure, top: 340 },
  classic: { lives: 1, base: 190, gain: 100, top: 300, size: 186, shrink: 36, powers: 0, ban: [], events: 0, first: 0, moves: [0, 0.3], forms: false, boxes: 0, charms: 0, ranked: true },
  chaos: { ...adventure, base: 226, gain: 112, top: 338, size: 190, powers: 3, events: 2, first: 3, moves: [0.9, 1], boxes: 8, charms: 11 },
  zen: { ...adventure, lives: 3, base: 160, gain: 24, top: 184, size: 236, shrink: 12, moves: [0.3, 0.4], zen: true, ranked: false },
  hardcore: { ...adventure, lives: 1, base: 236, gain: 104, top: 340, size: 168, shrink: 34, ban: ['shield', 'phoenix'], moves: [0.6, 0.9], boxes: 20 },
  treasure: { ...adventure, base: 205, gain: 40, top: 245, size: 214, shrink: 20, powers: 5, events: 6, first: 5, boxes: 5, charms: 30, rich: true },
};
