import type { Player } from '../state/progression';
import { levelOf } from '../state/progression';
import { LEVELS } from '../games/furyLevels';
import type { GameId } from './games';

export interface Option { id: string; name: string; color: string; how: string; open: (p: Player) => boolean; mark?: (p: Player) => string }
export interface Slot { id: string; name: string; options: Option[] }
const free = { how: '', open: () => true }, total = (k: string, n: number) => (p: Player) => (p.totals[k] ?? 0) >= n, level = (n: number) => ({ how: `Reach level ${n}`, open: (p: Player) => levelOf(p.xp).level >= n });

export const SLOTS: Partial<Record<GameId, Slot[]>> = {
  slice: [{ id: 'blade', name: 'Blade', options: [{ id: 'steel', name: 'Steel', color: '#eafcff', ...free }, { id: 'reef', name: 'Reef', color: '#ff7f6a', how: 'Slice 150 fruits', open: total('slice.fruit', 150) }, { id: 'fern', name: 'Fern', color: '#8ff06a', how: 'Finish 8 recipes', open: total('slice.recipes', 8) }, { id: 'opal', name: 'Opal', color: '#c7a6ff', ...level(5) }] }],
  wings: [{ id: 'bird', name: 'Bird', options: [{ id: 'chim', name: 'Chim', color: '#ffcf3f', ...free }, { id: 'sen', name: 'Sen', color: '#ff8fb4', how: 'Collect 80 lanterns', open: total('wings.lanterns', 80) }, { id: 'ngoc', name: 'Ngọc', color: '#38c9b4', how: 'Slip through 15 walls', open: total('wings.screens', 15) }, { id: 'giay', name: 'Giấy', color: '#fff6e4', how: 'Fly 500 metres in one go', open: total('wings.x_distance', 500) }] }],
  fury: [{ id: 'level', name: 'Scene', options: LEVELS.map((l, i) => ({ id: String(i + 1), name: l.name, color: '', how: `Clear scene ${i}`, open: (p) => i === 0 || (p.totals['fury.x_level'] ?? 1) >= i + 1, mark: (p) => '★'.repeat(p.totals[`fury.x_s${i + 1}`] ?? 0) })) }],
  rush: [
    { id: 'who', name: 'Runner', options: [{ id: 'freja', name: 'Freja', color: '#ffd25a', ...free }, { id: 'emil', name: 'Emil', color: '#c4612e', how: 'Pick up 300 coins', open: total('rush.coins', 300) }, { id: 'aya', name: 'Aya', color: '#3a2a24', how: 'Do 10 parkour moves', open: total('rush.moves', 10) }] },
    { id: 'fit', name: 'Outfit', options: [{ id: 'rain', name: 'Raincoat', color: '#ffc21f', ...free }, { id: 'knit', name: 'Jumper', color: '#d8343f', how: 'Run 600 metres in one go', open: total('rush.x_distance', 600) }, { id: 'fest', name: 'Festival', color: '#a04cff', ...level(4) }] },
    { id: 'board', name: 'Board', options: [{ id: 'oak', name: 'Oak', color: '#c98a4b', ...free }, { id: 'tide', name: 'Tide', color: '#2fb8e6', how: 'Find 5 secret stars', open: total('rush.stars', 5) }, { id: 'glow', name: 'Glow', color: '#ff4fa3', ...level(7) }] },
  ],
};
/** The saved choice if it is still allowed, otherwise the first option. */
export const chosen = (g: GameId, slot: Slot, picks: Record<string, string>, p: Player) => slot.options.find((o) => o.id === picks[`${g}.${slot.id}`] && o.open(p)) ?? (g === 'fury' ? [...slot.options].reverse().find((o) => o.open(p))! : slot.options[0]);
export const loadout = (g: GameId, picks: Record<string, string>, p: Player) => Object.fromEntries((SLOTS[g] ?? []).map((s) => [s.id, chosen(g, s, picks, p).id]));
