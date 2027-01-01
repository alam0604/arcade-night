/** Every number that shapes the Jade Dragon. Nothing here knows about drawing. */
export type ItemKind = 'apple' | 'peach' | 'pearl' | 'lotus' | 'frost' | 'berry' | 'solar' | 'celestial' | 'egg' | 'rune' | 'trail' | 'sprite' | 'gem' | 'rebirth';
export type Rarity = 'common' | 'rare' | 'epic' | 'legend';
export interface ItemRule { name: string; points: number; grow: number; energy: number; rarity: Rarity; time: number; color: string; /** Counts as food: feeds the streak and Twin Feast. */ food?: boolean; /** Pearl Magnet can draw it in. */ pull?: boolean }
export const ITEMS: Record<ItemKind, ItemRule> = {
  apple: { name: 'Spirit Apple', points: 10, grow: 1, energy: 0.006, rarity: 'common', time: Infinity, color: '#ff8f8a', food: true, pull: true },
  peach: { name: 'Golden Peach', points: 30, grow: 1, energy: 0.025, rarity: 'rare', time: 11, color: '#ffd27a', food: true, pull: true },
  pearl: { name: 'Dragon Pearl', points: 25, grow: 0, energy: 0.09, rarity: 'rare', time: 13, color: '#a6f2dc', pull: true },
  lotus: { name: 'Spirit Lotus', points: 15, grow: 0, energy: 0.02, rarity: 'rare', time: 11, color: '#ffc0dc' },
  frost: { name: 'Frost Crystal', points: 15, grow: 0, energy: 0.02, rarity: 'common', time: 11, color: '#a8e6ff' },
  berry: { name: 'Mystic Berry', points: 15, grow: 0, energy: 0.02, rarity: 'rare', time: 11, color: '#c9a2ff' },
  solar: { name: 'Solar Orb', points: 20, grow: 0, energy: 0.35, rarity: 'epic', time: 11, color: '#ffc44d' },
  celestial: { name: 'Celestial Fruit', points: 120, grow: 2, energy: 0.08, rarity: 'legend', time: 10, color: '#fff0b0', food: true, pull: true },
  egg: { name: 'Treasure Egg', points: 20, grow: 0, energy: 0.03, rarity: 'epic', time: 13, color: '#8fe3c8' },
  rune: { name: 'Jade Rune', points: 10, grow: 0, energy: 0.02, rarity: 'rare', time: 12, color: '#bfeed2' },
  trail: { name: 'Golden Fruit', points: 10, grow: 0, energy: 0.004, rarity: 'common', time: 15, color: '#ffe08a', food: true, pull: true },
  sprite: { name: 'Spirit', points: 40, grow: 0, energy: 0.03, rarity: 'rare', time: 14, color: '#9ff5ff' },
  gem: { name: 'Crystal', points: 20, grow: 0, energy: 0.012, rarity: 'common', time: 13, color: '#d7b6ff', pull: true },
  rebirth: { name: 'Rebirth Lotus', points: 20, grow: 0, energy: 0.03, rarity: 'legend', time: 12, color: '#ffd9a8' },
};
export type PowerId = 'shield' | 'ghost' | 'trim' | 'freeze' | 'magnet' | 'twin' | 'portal' | 'rage' | 'lucky';
export interface Mods { guard: number; ghost: number; /** Also passes stones. */ phase: number; slow: number; pull: number; food: number; rage: number; /** No growth. */ light: number; /** Fruits keep coming. */ feast: number }
export const PLAIN: Mods = { guard: 0, ghost: 0, phase: 0, slow: 1, pull: 0, food: 1, rage: 0, light: 0, feast: 0 };
export interface PowerRule { name: string; time: number; weight: number; color: string; /** Waits in the pocket for the player. */ keep?: boolean; /** Seconds before it may appear again. */ rest: number; mod: Partial<Mods> }
export const POWERS: Record<PowerId, PowerRule> = {
  shield: { name: 'Spirit Shield', time: 12, weight: 10, color: '#8fe3b8', rest: 14, mod: { guard: 1 } },
  ghost: { name: 'Ghost Serpent', time: 5, weight: 8, color: '#c8d8ff', rest: 16, keep: true, mod: { ghost: 1 } },
  trim: { name: 'Tail Trim', time: 5, weight: 9, color: '#a8cfa1', rest: 18, keep: true, mod: { light: 1 } },
  freeze: { name: 'Time Freeze', time: 6, weight: 10, color: '#a8e6ff', rest: 12, mod: { slow: 0.55 } },
  magnet: { name: 'Pearl Magnet', time: 8, weight: 10, color: '#f0a8c8', rest: 12, mod: { pull: 3 } },
  twin: { name: 'Twin Feast', time: 10, weight: 9, color: '#ffc46a', rest: 16, mod: { food: 2 } },
  portal: { name: 'Portal Stone', time: 0, weight: 5, color: '#b8a5df', rest: 18, keep: true, mod: {} },
  rage: { name: 'Dragon Rage', time: 5, weight: 7, color: '#ff8a5c', rest: 16, keep: true, mod: { rage: 1 } },
  lucky: { name: 'Lucky Feast', time: 5, weight: 6, color: '#ffe08a', rest: 20, mod: {} },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];
export type FusionId = 'fury' | 'spirit' | 'harvest' | 'feast' | 'rebirth';
export interface Fusion { id: FusionId; name: string; text: string; of: [PowerId, PowerId]; time: number; color: string; mod: Partial<Mods> }
export const FUSIONS: Fusion[] = [
  { id: 'fury', name: 'Guardian Fury', text: 'One hit forgiven, stones shatter', of: ['shield', 'rage'], time: 7, color: '#ffb45c', mod: { guard: 1, rage: 1 } },
  { id: 'spirit', name: 'Spirit Dimension', text: 'Pass through yourself and every stone', of: ['ghost', 'freeze'], time: 6, color: '#b9d4ff', mod: { ghost: 1, phase: 1, slow: 0.6 } },
  { id: 'harvest', name: 'Treasure Harvest', text: 'Everything near comes to you, food counts double', of: ['magnet', 'twin'], time: 9, color: '#ffd27a', mod: { pull: 5, food: 2 } },
  { id: 'feast', name: 'Endless Feast', text: 'Fruit everywhere, and you do not grow', of: ['trim', 'lucky'], time: 8, color: '#c9e89a', mod: { light: 1, feast: 1 } },
];
/** The fifth mix is carried, not timed: a Solar Orb caught while holding a Rebirth Lotus turns the lotus golden. */
export const GOLDEN = { id: 'rebirth' as FusionId, name: 'Celestial Rebirth', text: 'Your lotus will wake you as a golden dragon', color: '#ffe6a0' };

export const AWAKE = 8, AWAKE_X = 3, MAX_X = 9, /** Rewards for a whole trail or world multiply less. */ BONUS_X = 3, MIN_LEN = 4, TRIM = 6, GRACE = 0.1, RECOVER = 2, GHOST_MAX = 3;
export const comboX = (c: number) => Math.min(3, 1 + Math.floor(c / 5));
export const FEAST = 12; // eaten in one streak
/** Growth of the spirit: points plus sixty for each pearl. */
export const STAGES = [
  { name: 'Baby Serpent', at: 0, gift: '' }, { name: 'Jade Serpent', at: 700, gift: 'Streaks last longer' }, { name: 'Forest Guardian', at: 3000, gift: 'Shields last longer' }, { name: 'Celestial Dragon', at: 7500, gift: 'Energy fills faster' },
];
export const KINGDOMS = [
  { id: 'emerald', name: 'Emerald Forest', at: 0 }, { id: 'autumn', name: 'Golden Autumn', at: 1000 }, { id: 'twilight', name: 'Mystic Twilight', at: 3000 }, { id: 'frozen', name: 'Frozen Sanctuary', at: 6000 }, { id: 'heaven', name: 'Celestial Kingdom', at: 10000 },
] as const;
/** After the last kingdom the journey starts over, one kingdom every so many points. */
export const LAP = 7000;
export const kingdomAt = (score: number) => { const last = KINGDOMS.length - 1; if (score >= KINGDOMS[last].at + LAP) return Math.floor((score - KINGDOMS[last].at) / LAP) + last; let k = 0; while (k < last && score >= KINGDOMS[k + 1].at) k++; return k; };

export type EventId = 'lantern' | 'rain' | 'spirits' | 'bloom' | 'eclipse' | 'festival';
export const EVENTS: Record<EventId, { name: string; text: string; time: number }> = {
  lantern: { name: 'Lantern Festival', text: 'Peaches by lantern light', time: 13 }, rain: { name: 'Golden Rain', text: 'Fruit falls from the sky', time: 12 }, spirits: { name: 'Spirit Invasion', text: 'Catch them', time: 14 },
  bloom: { name: 'Crystal Bloom', text: 'Crystals break the ground', time: 13 }, eclipse: { name: 'Celestial Eclipse', text: 'The rarest fruit ripens in the dark', time: 13 }, festival: { name: 'Dragon Festival', text: 'Everyone is invited', time: 14 },
};
export const EVENT_IDS = Object.keys(EVENTS) as EventId[];
export type RealmId = 'vault' | 'wisps' | 'stars';
export const REALMS: Record<RealmId, { name: string; text: string; goal: number; time: number; prize: number }> = {
  vault: { name: 'Dragon Vault', text: 'Take the gold', goal: 12, time: 16, prize: 150 }, wisps: { name: 'Hall of Wisps', text: 'Catch the spirits', goal: 6, time: 18, prize: 180 }, stars: { name: 'Sea of Stars', text: 'Gather every pearl', goal: 8, time: 18, prize: 200 },
};
export const REALM_IDS = Object.keys(REALMS) as RealmId[];

export interface Mode { /** Half-width of the first island, and how often it may grow. */ half: number; grows: number; speed: [number, number]; magic: number; events: number; stones: number; guards: number; lotus: number; revive: boolean; worlds: boolean; gates: boolean; realms: boolean; safe?: boolean; rich?: number; itemGap: number; /** Milestones are measured in points of this size. */ pace: number }
export const MODES: Record<string, Mode> = {
  adventure: { half: 7, grows: 1, speed: [5.4, 10.5], magic: 1, events: 34, stones: 1, guards: 1, lotus: 1, revive: true, worlds: true, gates: true, realms: true, itemGap: 5.5, pace: 1 },
  daily: { half: 7, grows: 1, speed: [5.8, 10.5], magic: 1, events: 34, stones: 1, guards: 1, lotus: 1, revive: true, worlds: true, gates: true, realms: true, itemGap: 5.5, pace: 1 },
  endless: { half: 8, grows: 0, speed: [5.2, 15], magic: 1, events: 36, stones: 1, guards: 1, lotus: 1, revive: true, worlds: true, gates: true, realms: true, itemGap: 6, pace: 1 },
  classic: { half: 8, grows: 0, speed: [5.8, 12], magic: 0, events: 0, stones: 0, guards: 0, lotus: 0, revive: false, worlds: true, gates: false, realms: false, itemGap: 0, pace: 0.3 },
  treasure: { half: 8, grows: 0, speed: [6.8, 9], magic: 0.6, events: 17, stones: 0.5, guards: 0, lotus: 2, revive: true, worlds: true, gates: true, realms: false, rich: 1, itemGap: 2.2, pace: 0.9 },
  chaos: { half: 7, grows: 1, speed: [7, 12.5], magic: 2, events: 15, stones: 1.6, guards: 1.6, lotus: 1, revive: true, worlds: true, gates: true, realms: true, itemGap: 3, pace: 1.4 },
  zen: { half: 7, grows: 1, speed: [4.8, 6.5], magic: 1, events: 26, stones: 0, guards: 0, lotus: 0, revive: false, worlds: true, gates: true, realms: true, safe: true, itemGap: 6, pace: 0.9 },
  hardcore: { half: 7, grows: 1, speed: [7, 13], magic: 0.5, events: 40, stones: 1.7, guards: 1.7, lotus: 0, revive: false, worlds: true, gates: true, realms: false, itemGap: 9, pace: 0.8 },
};
export const ITEM_WEIGHT: [ItemKind, number][] = [['peach', 15], ['pearl', 22], ['lotus', 6], ['frost', 7], ['berry', 9], ['solar', 5], ['celestial', 2], ['egg', 6], ['rune', 15], ['rebirth', 2], ['sprite', 5]];
export const RICH_WEIGHT: [ItemKind, number][] = [['peach', 30], ['pearl', 24], ['gem', 18], ['celestial', 6], ['egg', 10], ['sprite', 10], ['solar', 4], ['rune', 8]];
