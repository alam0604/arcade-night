import { ENDLESS } from './edition';
import type { Player } from '../state/progression';
import type { GameId } from './games';

export interface Option { id: string; name: string; color: string; how: string; open: (p: Player) => boolean }
export interface Slot { id: string; name: string; options: Option[] }
const free = { how: '', open: () => true }, total = (k: string, n: number) => (p: Player) => (p.totals[k] ?? 0) >= n;

export const SLOTS: Partial<Record<GameId, Slot[]>> = {
  slice: [{ id: 'blade', name: 'Blade', options: [{ id: 'amethyst', name: 'Amethyst', color: '#a66bff', ...free }, { id: 'emerald', name: 'Emerald', color: '#3fd58a', how: 'Slice 150 fruits', open: total('slice.fruit', 150) }, { id: 'rose', name: 'Rose quartz', color: '#ffa6c4', how: 'Make 3 Life Blooms', open: total('slice.bloom', 3) }, { id: 'solar', name: 'Solar', color: '#ffb52e', how: 'Set off 15 reactions', open: total('slice.reactions', 15) }, { id: 'lunar', name: 'Lunar', color: '#c8d6ff', how: 'Freeze time 5 times', open: total('slice.frozen', 5) }, { id: 'nebula', name: 'Nebula', color: '#e05cff', how: 'Reach 4 Awakenings', open: total('slice.awakenings', 4) }] }],
  wings: [
    { id: 'paper', name: 'Paper', options: [{ id: 'ivory', name: 'Ivory', color: '#fff6e6', ...free }, { id: 'sakura', name: 'Sakura pink', color: '#f0b4c4', how: 'Collect 60 paper fragments', open: total('wings.frags', 60) }, { id: 'sage', name: 'Sage', color: '#a6c8b5', how: 'Pass 80 obstacles', open: total('wings.gates', 80) }, { id: 'lilac', name: 'Lilac', color: '#b9a5df', how: ENDLESS ? 'Pass 34 obstacles in one flight' : 'Reach the Floating Kingdom', open: total('wings.x_paper', 3) }, { id: 'ink', name: 'Deep ink', color: '#46507a', how: ENDLESS ? 'Pass 60 obstacles in one flight' : 'Reach the Moonlit Garden', open: total('wings.x_paper', 4) }, { id: 'gold', name: 'Gold leaf', color: '#e8bc55', how: 'Collect 40 golden stars', open: total('wings.stars', 40) }] },
    { id: 'print', name: 'Print', options: [{ id: 'plain', name: 'Plain', color: '#efe4d4', ...free }, { id: 'waves', name: 'Seigaiha waves', color: '#7184a8', how: 'Collect 5 golden stars', open: total('wings.stars', 5) }, { id: 'hemp', name: 'Asanoha hemp leaf', color: '#8fb89f', how: 'Thread 5 slots as a dart', open: total('wings.slots', 5) }, { id: 'blossom', name: 'Blossom', color: '#e9a9bc', how: 'Fly 400 metres in one go', open: total('wings.x_distance', 400) }, { id: 'shell', name: 'Kikko tortoiseshell', color: '#c9a24a', how: 'Become a butterfly 15 times', open: total('wings.glides', 15) }] },
  ],
};
/** The saved choice if it is still allowed, otherwise the first option. */
export const chosen = (g: GameId, slot: Slot, picks: Record<string, string>, p: Player) => slot.options.find((o) => o.id === picks[`${g}.${slot.id}`] && o.open(p)) ?? slot.options[0];
export const loadout = (g: GameId, picks: Record<string, string>, p: Player) => Object.fromEntries((SLOTS[g] ?? []).map((s) => [s.id, chosen(g, s, picks, p).id]));

export const allOpen = (g: GameId, p: Player) => (SLOTS[g] ?? []).every((s) => s.options.every((o) => o.open(p)));
