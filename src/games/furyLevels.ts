/** Twelve hand-placed scenes. Units are metres, x from the left edge, y is the underside of each piece. */
export type Mat = 'wood' | 'ice' | 'stone';
export type Guardian = 'fox' | 'owl' | 'bear' | 'hare' | 'lynx';
export interface Level {
  name: string; hint: string; crew: Guardian[];
  /** material, centre x, underside y, width, height, optional tilt in degrees */
  blocks: [Mat, number, number, number, number, number?][];
  imps: [number, number][];
  /** Frozen crystal seals that must be broken as well. */
  seals?: [number, number][];
  /** x, underside y, radius */
  snowballs?: [number, number, number][];
  /** Static snowbanks: centre x, underside y, width, height, optional tilt */
  banks?: [number, number, number, number, number?][];
  /** Stretches of slippery ground. */
  lake?: [number, number];
  /** Hanging plank bridges: from x, to x, height, planks */
  bridge?: [number, number, number, number];
}
type B = Level['blocks'];
/** Two posts and a lintel. */
const gate = (m: Mat, x: number, y: number, w: number, h: number, top: Mat = m): B => [[m, x - w / 2 + 0.2, y, 0.4, h], [m, x + w / 2 - 0.2, y, 0.4, h], [top, x, y + h, w + 0.5, 0.4]];
/** A pitched roof made of two leaning boards on a flat one. */
const roof = (m: Mat, x: number, y: number, w: number): B => [[m, x - w / 4, y + 0.12, w * 0.56, 0.3, 28], [m, x + w / 4, y + 0.12, w * 0.56, 0.3, -28]];
const wall = (m: Mat, x: number, y: number, n: number, s = 0.9): B => Array.from({ length: n }, (_, i) => [m, x, y + i * s, s, s] as B[number]);

export const LEVELS: Level[] = [
  { name: 'First snow', hint: 'Pull back, let go', crew: ['fox', 'fox', 'fox'], blocks: [...gate('wood', 19, 0, 3, 2.2), ['wood', 19, 2.6, 1, 0.8]], imps: [[19, 0]] },
  { name: 'The woodshed', hint: 'Tap in flight: the fox bursts into flame', crew: ['fox', 'fox', 'hare'], blocks: [...gate('wood', 19, 0, 3.2, 2.2), ...gate('wood', 19, 2.6, 2.6, 1.9), ...roof('wood', 19, 4.9, 3)], imps: [[19, 0], [19, 2.6]] },
  { name: 'Glass house', hint: 'Ice breaks easily and slides', crew: ['hare', 'fox', 'owl'], blocks: [...gate('ice', 17.5, 0, 3, 2), ...gate('ice', 21.5, 0, 3, 2), ['wood', 19.5, 2.4, 6.4, 0.4], ...gate('ice', 19.5, 2.8, 3, 1.8)], imps: [[17.5, 0], [21.5, 0], [19.5, 2.8]], lake: [14, 26] },
  { name: 'Stone cellar', hint: 'The owl makes anything brittle', crew: ['owl', 'fox', 'bear', 'owl'], blocks: [...wall('stone', 17.4, 0, 3), ['stone', 19.2, 2.7, 4.6, 0.5], ...wall('stone', 21, 0, 3), ['wood', 19.2, 3.2, 0.5, 1.8], ['wood', 19.2, 5, 2.4, 0.35]], imps: [[18.7, 0], [19.8, 0]] },
  { name: 'Snowball hill', hint: 'Set the big one rolling', crew: ['hare', 'bear', 'fox'], blocks: [['wood', 15.7, 3.15, 0.35, 1.5], ...gate('wood', 22.5, 0, 2.8, 1.9), ...gate('ice', 26, 0, 2.8, 1.9)], banks: [[15.4, 0, 4.6, 3], [18.9, 0, 4.4, 1.2, -18]], snowballs: [[16.9, 3.15, 0.95]], imps: [[22.5, 0], [26, 0]] },
  { name: 'Hanging bridge', hint: 'Cut the bridge and it all comes down', crew: ['fox', 'owl', 'fox', 'bear'], blocks: [['stone', 15.6, 0, 1.4, 3.4], ['stone', 24.4, 0, 1.4, 3.4], ...gate('ice', 20, 0, 2.6, 1.6)], bridge: [16.3, 23.7, 3.3, 8], imps: [[18.8, 3.7], [21.2, 3.7], [20, 0]] },
  { name: 'The frozen lake', hint: 'Everything glides here', crew: ['bear', 'hare', 'lynx'], blocks: [...gate('wood', 16.5, 0, 2.6, 2), ...wall('ice', 19.4, 0, 3), ...gate('wood', 22.4, 0, 2.6, 2), ...wall('ice', 25.4, 0, 3), ['wood', 22.4, 2.4, 1, 1]], lake: [12, 31], imps: [[16.5, 0], [22.4, 0], [27, 0]], snowballs: [[14.2, 0, 0.6]] },
  { name: 'Three towers', hint: 'The lynx splits in three', crew: ['lynx', 'lynx', 'fox', 'hare'], blocks: [16, 20, 24].flatMap((x, i) => [...gate(i === 1 ? 'ice' : 'wood', x, 0, 2.2, 2.4), ...gate('wood', x, 2.8, 1.9, 1.6)]) as B, imps: [[16, 2.8], [20, 2.8], [24, 2.8]] },
  { name: 'Crystal seals', hint: 'Break the blue seals too', crew: ['owl', 'hare', 'bear', 'lynx'], blocks: [...gate('stone', 17.6, 0, 3, 2.2, 'wood'), ...gate('wood', 17.6, 2.6, 2.4, 1.7), ...gate('stone', 23, 0, 3, 2.2, 'ice'), ...gate('ice', 23, 2.6, 2.4, 1.7)], seals: [[17.6, 2.6], [23, 0]], imps: [[17.6, 0], [23, 2.6]] },
  { name: 'Old fortress', hint: 'Bear first, questions later', crew: ['bear', 'owl', 'fox', 'bear', 'hare'], blocks: [...wall('stone', 16, 0, 4), ...wall('stone', 25, 0, 4), ['wood', 20.5, 3.6, 10, 0.4], ...gate('wood', 18.6, 0, 2.6, 2), ...gate('wood', 22.4, 0, 2.6, 2), ...gate('ice', 20.5, 4, 3, 1.8), ...roof('wood', 20.5, 6.2, 3.4)], imps: [[18.6, 0], [22.4, 0], [20.5, 4]] },
  { name: 'Avalanche', hint: 'One push, three snowballs', crew: ['hare', 'bear', 'lynx', 'fox'], blocks: [['wood', 14.7, 3.65, 0.3, 1.2], ['wood', 21.2, 0, 0.4, 2], ...gate('wood', 23, 0, 2.6, 2), ...gate('stone', 26.6, 0, 2.6, 2, 'wood'), ...gate('ice', 24.8, 2.4, 4, 1.7)], banks: [[14.6, 0, 5.2, 3.5], [18.5, 0, 5, 1.2, -22]], snowballs: [[15.6, 3.65, 0.7], [14, 3.65, 0.6], [12.8, 3.65, 0.6]], imps: [[23, 0], [26.6, 0], [24.8, 2.4]] },
  { name: 'Hall of the north', hint: 'Everything you have learned', crew: ['owl', 'bear', 'lynx', 'fox', 'hare', 'bear'], blocks: [...gate('stone', 17, 0, 3, 2.3), ...gate('stone', 24.6, 0, 3, 2.3), ...gate('ice', 17, 2.7, 2.6, 1.9), ...gate('ice', 24.6, 2.7, 2.6, 1.9), ...gate('wood', 20.8, 0, 3.2, 3), ['wood', 20.8, 5, 9.6, 0.4], ...gate('wood', 20.8, 5.4, 3, 1.8), ...roof('wood', 20.8, 7.6, 3.6)], seals: [[20.8, 5.4]], imps: [[17, 0], [24.6, 0], [17, 2.7], [24.6, 2.7], [20.8, 0]], lake: [15, 27] },
];
