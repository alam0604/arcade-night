import type { Player } from '../state/progression';

/** The Origami Sanctuary: what can be folded for it, and what each piece costs in stars. */
export type DecoId = 'flowers' | 'lantern' | 'cherry' | 'butterflies' | 'bridge' | 'cranes' | 'koi' | 'temple' | 'island' | 'dragon';
export interface Deco { id: DecoId; name: string; cost: number; max: number; /** Floats in the sky instead of standing on the ground. */ air?: boolean }
export const DECOS: Deco[] = [
  { id: 'flowers', name: 'Flowers', cost: 5, max: 12 }, { id: 'lantern', name: 'Lantern', cost: 8, max: 8 }, { id: 'butterflies', name: 'Butterflies', cost: 10, max: 4, air: true }, { id: 'cherry', name: 'Cherry tree', cost: 15, max: 8 }, { id: 'bridge', name: 'Bridge', cost: 20, max: 2 },
  { id: 'cranes', name: 'Paper cranes', cost: 22, max: 4, air: true }, { id: 'koi', name: 'Koi pond', cost: 30, max: 2 }, { id: 'temple', name: 'Temple', cost: 45, max: 3 }, { id: 'island', name: 'Floating island', cost: 60, max: 3, air: true }, { id: 'dragon', name: 'Little dragon', cost: 80, max: 2, air: true },
];
export const DECO = Object.fromEntries(DECOS.map((d) => [d.id, d])) as Record<DecoId, Deco>;
export type SkyId = 'day' | 'sunset' | 'moon';
export const SKIES: { id: SkyId; name: string; cost: number }[] = [{ id: 'day', name: 'Day', cost: 0 }, { id: 'sunset', name: 'Sunset', cost: 40 }, { id: 'moon', name: 'Moonlight', cost: 80 }];
/** x runs from -1 to 1 across the garden. y is depth on the ground, 0 at the back to 1 in front, or height in the air, 0 low to 1 high. */
export interface Placed { id: string; k: DecoId; x: number; y: number }
export interface Garden { put: Placed[]; sky: SkyId; skies: SkyId[]; spent: number }
export const emptyGarden = (): Garden => ({ put: [], sky: 'day', skies: ['day'], spent: 0 });
/** Every star ever caught, minus the ones already folded into the garden. */
export const starsLeft = (p: Player, g: Garden) => Math.max(0, (p.totals['wings.stars'] ?? 0) - g.spent);
export function buy(g: Garden, k: DecoId, stars: number, id: string): Garden | null { const d = DECO[k]; if (stars < d.cost || g.put.filter((q) => q.k === k).length >= d.max) return null; const n = g.put.length; return { ...g, spent: g.spent + d.cost, put: [...g.put, { id, k, x: (((n * 0.618) % 1) * 2 - 1) * 0.6, y: d.air ? 0.45 + ((n * 0.37) % 1) * 0.35 : 0.3 + ((n * 0.43) % 1) * 0.45 }] }; }
export const place = (g: Garden, id: string, x: number, y: number): Garden => ({ ...g, put: g.put.map((q) => (q.id === id ? { ...q, x: Math.max(-1, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) } : q)) });
/** Taking a piece away gives all its stars back, so nothing is ever a mistake. */
export const remove = (g: Garden, id: string): Garden => { const q = g.put.find((a) => a.id === id); return q ? { ...g, spent: Math.max(0, g.spent - DECO[q.k].cost), put: g.put.filter((a) => a.id !== id) } : g; };
export function openSky(g: Garden, id: SkyId, stars: number): Garden | null { if (g.skies.includes(id)) return { ...g, sky: id }; const s = SKIES.find((q) => q.id === id)!; return stars < s.cost ? null : { ...g, sky: id, skies: [...g.skies, id], spent: g.spent + s.cost }; }
/** 0 to 1: how much the garden has come to life. */
export const lively = (g: Garden) => Math.min(1, g.put.length / 14);
export function readGarden(s: any): Garden { const e = emptyGarden(); if (!s || typeof s !== 'object') return e; const put = (Array.isArray(s.put) ? s.put : []).filter((q: any) => q && typeof q.id === 'string' && q.k in DECO && Number.isFinite(q.x) && Number.isFinite(q.y)); const skies = ['day', ...(Array.isArray(s.skies) ? s.skies : []).filter((q: any) => q === 'sunset' || q === 'moon')] as SkyId[]; return { put, skies: [...new Set(skies)], sky: skies.includes(s.sky) ? s.sky : 'day', spent: Number.isFinite(s.spent) ? Math.max(0, s.spent) : 0 }; }
