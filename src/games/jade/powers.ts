import { FUSIONS, PLAIN, POWERS, POWER_IDS, type Fusion, type Mods, type PowerId } from './rules';

export interface Slot { id: PowerId | null; left: number; time: number }
const KEYS = Object.keys(PLAIN) as (keyof Mods)[];
/** Two slots, one pocket. Everything they do is one set of modifiers, rebuilt from nothing each time, so no effect can be left behind. */
export class Magic {
  readonly slots: Slot[] = [{ id: null, left: 0, time: 1 }, { id: null, left: 0, time: 1 }]; fusion: Fusion | null = null; fusionLeft = 0; pocket: PowerId | null = null; readonly mods: Mods = { ...PLAIN };
  /** When each power may be found again. */ readonly rest = Object.fromEntries(POWER_IDS.map((p) => [p, 0])) as Record<PowerId, number>;
  constructor(private on: { fused: (f: Fusion) => void; ended: () => void; stuck: () => boolean; extra: (id: PowerId) => number }) {}
  has(id: PowerId) { return this.slots[0].id === id || this.slots[1].id === id; }
  get ready() { return !!this.pocket && !this.fusion; }
  start(id: PowerId) {
    this.rest[id] = POWERS[id].rest; const time = POWERS[id].time + this.on.extra(id); if (!time || this.fusion) return; for (const s of this.slots) if (s.id === id) { s.left = s.time = time; return; }
    for (const s of this.slots) if (s.id) { const f = FUSIONS.find((q) => (q.of[0] === id && q.of[1] === s.id) || (q.of[1] === id && q.of[0] === s.id)); if (f) { for (const p of this.slots) { p.id = null; p.left = 0; } this.fusion = f; this.fusionLeft = f.time; this.build(); this.on.fused(f); return; } }
    const s = this.slots.find((q) => !q.id) ?? (this.slots[0].left < this.slots[1].left ? this.slots[0] : this.slots[1]); s.id = id; s.left = s.time = time; this.build();
  }
  /** The guard took a hit. A fusion ends with it, so nobody stays untouchable. */
  spendGuard() { if (!this.mods.guard) return false; if (this.fusion) { this.fusion = null; this.fusionLeft = 0; } else for (const s of this.slots) if (s.id && POWERS[s.id].mod.guard) { s.id = null; s.left = 0; } this.build(); this.on.ended(); return true; }
  tick(dt: number) {
    for (const p of POWER_IDS) if (this.rest[p] > 0) this.rest[p] -= dt; let end = false;
    for (const s of this.slots) if (s.id && (s.left -= dt) <= 0) { if (POWERS[s.id].mod.ghost && this.on.stuck()) s.left = 0.001; else { s.id = null; s.left = 0; end = true; } }
    if (this.fusion && (this.fusionLeft -= dt) <= 0) { if (this.fusion.mod.ghost && this.on.stuck()) this.fusionLeft = 0.001; else { this.fusion = null; end = true; } } if (end) { this.build(); this.on.ended(); }
  }
  private build() { const M = this.mods; for (const k of KEYS) M[k] = PLAIN[k]; const mix = (m: Partial<Mods>) => { for (const k of KEYS) { const v = m[k]; if (v !== undefined) M[k] = k === 'slow' ? Math.min(M[k], v) : Math.max(M[k], v); } }; if (this.fusion) mix(this.fusion.mod); else for (const s of this.slots) if (s.id) mix(POWERS[s.id].mod); }
}
export function weigh<T>(list: readonly (readonly [T, number])[], roll: number): T { let t = 0; for (const [, w] of list) t += w; let r = roll * t; for (const [v, w] of list) if ((r -= w) < 0) return v; return list[list.length - 1][0]; }
