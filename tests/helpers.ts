import type { BaseGame, GameEnv } from '../src/engine/base';
import { mulberry } from '../src/engine/base';
import { STEP } from '../src/engine/loop';
export const env = (seed = 1): GameEnv => ({ sfx: () => {}, quality: 0.2, reduced: true, rng: mulberry(seed) });
export function run(g: BaseGame, seconds: number, bot: (g: any) => void = () => {}) { const n = Math.round(seconds / STEP); for (let i = 0; i < n && !g.over; i++) { if (i % 6 === 0) bot(g); g.step(STEP); } return g; }
