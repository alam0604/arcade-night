import type { Player } from '../state/progression';
import { levelOf } from '../state/progression';
import type { GameId } from './games';

export interface Option { id: string; name: string; color: string; how: string; open: (p: Player) => boolean }
export interface Slot { id: string; name: string; options: Option[] }
const free = { how: '', open: () => true }, total = (k: string, n: number) => (p: Player) => (p.totals[k] ?? 0) >= n, level = (n: number) => ({ how: `Reach level ${n}`, open: (p: Player) => levelOf(p.xp).level >= n });

export const SLOTS: Partial<Record<GameId, Slot[]>> = {
  slice: [{ id: 'blade', name: 'Blade', options: [{ id: 'steel', name: 'Steel', color: '#eafcff', ...free }, { id: 'reef', name: 'Reef', color: '#ff7f6a', how: 'Slice 150 fruits', open: total('slice.fruit', 150) }, { id: 'fern', name: 'Fern', color: '#8ff06a', how: 'Finish 8 recipes', open: total('slice.recipes', 8) }, { id: 'opal', name: 'Opal', color: '#c7a6ff', ...level(5) }] }],
  wings: [{ id: 'bird', name: 'Bird', options: [{ id: 'chim', name: 'Chim', color: '#ffcf3f', ...free }, { id: 'sen', name: 'Sen', color: '#ff8fb4', how: 'Collect 80 lanterns', open: total('wings.lanterns', 80) }, { id: 'ngoc', name: 'Ngọc', color: '#38c9b4', how: 'Slip through 15 walls', open: total('wings.screens', 15) }, { id: 'giay', name: 'Giấy', color: '#fff6e4', how: 'Fly 500 metres in one go', open: total('wings.x_distance', 500) }] },
    { id: 'extra', name: 'Extra', options: [{ id: 'none', name: 'Nothing', color: '#5a4a6a', ...free }, { id: 'nonla', name: 'Leaf hat', color: '#e8cf8a', how: 'Collect 30 lanterns', open: total('wings.lanterns', 30) }, { id: 'scarf', name: 'Red scarf', color: '#e2453a', how: 'Find 5 feathers', open: total('wings.feathers', 5) }, { id: 'lotus', name: 'Lotus', color: '#ff9ac0', how: 'Reach the Spirit Forest', open: total('wings.x_land', 3) }, { id: 'charm', name: 'Lantern charm', color: '#ff8a2e', how: 'Find the hidden river', open: total('wings.rivers', 1) }] }],
};
/** The saved choice if it is still allowed, otherwise the first option. */
export const chosen = (g: GameId, slot: Slot, picks: Record<string, string>, p: Player) => slot.options.find((o) => o.id === picks[`${g}.${slot.id}`] && o.open(p)) ?? slot.options[0];
export const loadout = (g: GameId, picks: Record<string, string>, p: Player) => Object.fromEntries((SLOTS[g] ?? []).map((s) => [s.id, chosen(g, s, picks, p).id]));
