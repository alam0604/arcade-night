import { CLASH, FUSIONS, PLAIN, POWERS, POWER_IDS, REST, SETTLE, WEIGHT, type Fusion, type Mods, type PowerId } from './rules';

export interface Slot { id: PowerId | null; left: number; time: number }
export type Took = 'on' | 'again' | 'kept' | 'feather' | 'fused' | 'none';
const KEYS = Object.keys(PLAIN) as (keyof Mods)[];

/**
 * The only place where power-ups start, mix and end. It owns two slots, one pocket and one feather, and turns
 * them into a single set of modifiers. It has no clock of its own: the game passes time in.
 */
export class Powers {
  readonly slots: Slot[] = [{ id: null, left: 0, time: 1 }, { id: null, left: 0, time: 1 }];
  fusion: Fusion | null = null; fusionLeft = 0; pocket: PowerId | null = null; feather = false; rest = 0;
  /** The combined effect right now. Always rebuilt from scratch, so nothing can be left behind. */
  readonly mods: Mods = { ...PLAIN };
  constructor(private on: { fused: (f: Fusion) => void; ended: (id: PowerId | null) => void; /** True while there is no room to be solid or full-sized again. */ stuck: () => boolean }) {}
  has(id: PowerId) { return this.slots[0].id === id || this.slots[1].id === id; }
  left(id: PowerId) { for (const s of this.slots) if (s.id === id) return s.left; return 0; }
  get busy() { return this.fusion ? 2 : (this.slots[0].id ? 1 : 0) + (this.slots[1].id ? 1 : 0); }
  /** What happens when one is picked up. Special ones go into the pocket if it is free. */
  take(id: PowerId): Took {
    if (id === 'phoenix') { if (this.feather) return 'none'; this.feather = true; return 'feather'; }
    if (POWERS[id].keep && !this.pocket) { this.pocket = id; return 'kept'; } return this.start(id);
  }
  /** Uses the pocket. Refused for a moment after the last time the bird was untouchable. */
  /** Could the stored one be used right now? */
  get ready() { const id = this.pocket; return !!id && !this.fusion && !(POWERS[id].mod.ghost && this.rest > 0); }
  spend(): PowerId | null { const id = this.pocket; if (!id || !this.ready) return null; this.pocket = null; this.start(id); return id; }
  start(id: PowerId): Took {
    if (this.fusion) { if (!this.pocket) { this.pocket = id; return 'kept'; } return 'none'; }
    const P = POWERS[id]; for (const s of this.slots) if (s.id === id) { s.left = s.time = P.time; return 'again'; }
    for (const s of this.slots) if (s.id) { const f = FUSIONS.find((q) => (q.of[0] === id && q.of[1] === s.id) || (q.of[1] === id && q.of[0] === s.id)); if (f) { this.fuse(f); return 'fused'; } }
    for (const [a, b] of CLASH) for (const s of this.slots) if ((a === id && b === s.id) || (b === id && a === s.id)) this.end(s);
    let s = this.slots.find((q) => !q.id); if (!s) { s = this.slots[0].left < this.slots[1].left ? this.slots[0] : this.slots[1]; this.end(s); }
    s.id = id; s.left = s.time = P.time; this.build(); return 'on';
  }
  fuse(f: Fusion) { for (const s of this.slots) { s.id = null; s.left = 0; } this.fusion = f; this.fusionLeft = f.time; this.build(); this.on.fused(f); }
  /** The shield took a hit. */
  spendGuard() { for (const s of this.slots) if (s.id === 'shield') { this.end(s); this.build(); return true; } return false; }
  /** The feather brings the bird back, and with Golden Flight running it brings it back golden. */
  spendFeather() { if (!this.feather) return false; this.feather = false; if (this.has('golden')) this.fuse(FUSIONS[4]); return true; }
  private end(s: Slot) { const id = s.id; if (!id) return; if (POWERS[id].mod.ghost) this.rest = REST; s.id = null; s.left = 0; this.on.ended(id); }
  tick(dt: number) {
    this.rest = Math.max(0, this.rest - dt); const risky = (m: Partial<Mods>) => (m.ghost || m.size) && this.on.stuck();
    for (const s of this.slots) if (s.id && (s.left -= dt) <= 0) { if (risky(POWERS[s.id].mod)) s.left = 0.001; else { this.end(s); this.build(); } }
    if (this.fusion && (this.fusionLeft -= dt) <= 0) { if (risky(this.fusion.mod)) this.fusionLeft = 0.001; else { if (this.fusion.mod.ghost) this.rest = REST; this.fusion = null; this.build(); this.on.ended(null); } }
  }
  private build() {
    const M = this.mods; for (const k of KEYS) M[k] = PLAIN[k]; const mix = (m: Partial<Mods>) => { for (const k of KEYS) { const v = m[k]; if (v !== undefined) M[k] = SETTLE[k] === 'max' ? Math.max(M[k], v) : Math.min(M[k], v); } };
    if (this.fusion) mix(this.fusion.mod); else for (const s of this.slots) if (s.id) mix(POWERS[s.id].mod);
  }
}
/** Picks from a weighted list with one roll between 0 and 1. */
export function weigh<T>(list: readonly (readonly [T, number])[], roll: number): T { let t = 0; for (const [, w] of list) t += w; let r = roll * t; for (const [v, w] of list) if ((r -= w) < 0) return v; return list[list.length - 1][0]; }
export const drawPower = (roll: number, ban: readonly PowerId[] = []) => weigh(POWER_IDS.filter((p) => !ban.includes(p)).map((p) => [p, WEIGHT[POWERS[p].rarity]] as const), roll);
