/** All sound is synthesised. There are no audio files in this project. */
export type SfxName =
  | 'shoot' | 'hit' | 'boom' | 'power' | 'hurt' | 'win' | 'lose' | 'click' | 'coin' | 'stamp'
  | 'move' | 'rotate' | 'lock' | 'clear' | 'big' | 'eat' | 'bounce' | 'brick' | 'wood' | 'wall' | 'pocket' | 'foul' | 'badge' | 'slice' | 'ice' | 'fire' | 'zap' | 'wind' | 'pickup' | 'rustle' | 'fold' | 'unfold' | 'tear' | 'chime' | 'pass' | 'curse' | 'miss' | 'awaken'
  | `pw-${'shield' | 'rush' | 'slow' | 'tiny' | 'spirit' | 'magnet' | 'phoenix' | 'golden' | 'keep' | 'break' | 'end'}` | `fu-${'storm' | 'harvest' | 'treasure' | 'astral' | 'rebirth'}` | `form-${'dragon' | 'owl' | 'hummingbird'}` | 'ready' | 'box' | 'portal' | 'feather' | 'crumple' | 'streak' | 'event' | 'tick' | 'big-chime'
  | `ji-${'apple' | 'peach' | 'pearl' | 'lotus' | 'frost' | 'berry' | 'solar' | 'celestial' | 'egg' | 'rune' | 'trail' | 'sprite' | 'gem' | 'rebirth'}` | `jp-${'shield' | 'ghost' | 'trim' | 'freeze' | 'magnet' | 'twin' | 'portal' | 'rage' | 'lucky'}` | `jf-${'fury' | 'spirit' | 'harvest' | 'feast' | 'rebirth'}`
  | `gem-${'strawberry' | 'kiwi' | 'orange' | 'peach' | 'apple' | 'melon' | 'sun' | 'dragon' | 'moon' | 'gold'}` | `react-${'nova' | 'frozen' | 'transmute' | 'storm' | 'bloom'}` | `blade-${'amethyst' | 'solar' | 'nebula' | 'emerald' | 'lunar' | 'rose'}`;

type Tone = [wave: OscillatorType, from: number, to: number, dur: number, vol: number, delay?: number];
/** A struck glass bowl: a pure note, one inharmonic partial and a short high click. */
const glass = (f: number, k: number, d = 0.42): Tone[] => [['sine', f, f * 0.998, d, 0.13], ['sine', f * k, f * k * 0.995, d * 0.5, 0.05], ['triangle', f * 5.2, f * 4, 0.03, 0.05]];
/** A run of small jade bells. */
const jade = (f: number[]): Tone[] => f.flatMap((q, i): Tone[] => [['sine', q, q * 0.999, 0.55, 0.11, i * 0.055], ['sine', q * 2.76, q * 2.75, 0.2, 0.03, i * 0.055]]);
const TONES: Record<SfxName, Tone[]> = {
  shoot: [['square', 880, 240, 0.09, 0.05]],
  hit: [['square', 300, 180, 0.06, 0.08]],
  boom: [['sawtooth', 160, 40, 0.3, 0.16]],
  power: [['triangle', 440, 880, 0.1, 0.16], ['triangle', 660, 1320, 0.14, 0.14, 0.08]],
  hurt: [['sawtooth', 320, 60, 0.4, 0.18]],
  win: [['square', 523, 523, 0.12, 0.09], ['square', 659, 659, 0.12, 0.09, 0.12], ['square', 784, 784, 0.12, 0.09, 0.24], ['square', 1047, 1047, 0.36, 0.1, 0.36]],
  lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 294, 0.2, 0.18, 0.2], ['triangle', 233, 110, 0.6, 0.2, 0.4]],
  click: [['square', 620, 760, 0.04, 0.05]],
  coin: [['square', 988, 988, 0.07, 0.08], ['square', 1319, 1319, 0.3, 0.08, 0.07]],
  stamp: [['sine', 130, 50, 0.22, 0.5], ['square', 90, 60, 0.08, 0.12]],
  move: [['square', 260, 240, 0.025, 0.035]],
  rotate: [['triangle', 420, 560, 0.05, 0.1]],
  lock: [['sine', 190, 90, 0.09, 0.22]],
  clear: [['triangle', 520, 1040, 0.18, 0.18], ['sine', 1040, 1560, 0.22, 0.1, 0.06]],
  big: [['sawtooth', 220, 880, 0.35, 0.1], ['triangle', 880, 1760, 0.4, 0.14, 0.1]],
  eat: [['sine', 480, 960, 0.09, 0.2]],
  bounce: [['sine', 360, 300, 0.05, 0.16]],
  brick: [['triangle', 900, 1300, 0.07, 0.14]],
  wood: [['sine', 1500, 700, 0.03, 0.22], ['triangle', 420, 260, 0.04, 0.16]],
  wall: [['sine', 260, 140, 0.06, 0.24]],
  pocket: [['sine', 330, 80, 0.25, 0.32], ['triangle', 1200, 1600, 0.2, 0.08, 0.1]],
  foul: [['sawtooth', 200, 140, 0.18, 0.12], ['sawtooth', 150, 100, 0.3, 0.12, 0.18]],
  slice: [['sine', 700, 180, 0.09, 0.12]], ice: [['triangle', 1800, 900, 0.16, 0.12], ['sine', 2600, 1700, 0.2, 0.06, 0.03]], fire: [['sawtooth', 120, 55, 0.4, 0.14]], zap: [['square', 1500, 200, 0.12, 0.07], ['sawtooth', 900, 90, 0.18, 0.07, 0.05]], wind: [['sine', 400, 760, 0.3, 0.07]], pickup: [['sine', 1046, 1568, 0.08, 0.1]],
  // Paper sounds are mostly noise, shaped in PAPER below
  rustle: [], fold: [['triangle', 620, 930, 0.07, 0.05, 0.08]], unfold: [['sine', 520, 780, 0.22, 0.06, 0.05], ['sine', 780, 1170, 0.3, 0.04, 0.12]], tear: [['triangle', 210, 90, 0.2, 0.1]], pass: [['sine', 880, 878, 0.22, 0.05]],
  chime: [['sine', 1174.7, 1174, 0.7, 0.1], ['sine', 1760, 1758, 0.9, 0.08, 0.07], ['sine', 2349, 2346, 1, 0.05, 0.15]],
  curse: [['sawtooth', 130, 38, 0.6, 0.2], ['square', 233, 58, 0.5, 0.07], ['sine', 61, 40, 0.9, 0.3]], miss: [['sine', 392, 262, 0.35, 0.12]],
  awaken: [['sine', 73, 147, 2.4, 0.25], ...[294, 440, 587, 740, 880, 1175, 1480, 1760].map((f, i): Tone => ['sine', f, f, 2.2 - i * 0.12, 0.085, i * 0.11])],
  // Every gem rings on its own note, with its own overtones
  'gem-strawberry': glass(1175, 2.76), 'gem-kiwi': glass(784, 3.01), 'gem-orange': glass(659, 2.4), 'gem-peach': glass(988, 2.01), 'gem-apple': glass(880, 3.5), 'gem-melon': glass(392, 2.2, 0.6), 'gem-sun': glass(523, 4.02, 0.6), 'gem-dragon': glass(1319, 2.51), 'gem-moon': glass(587, 5.1, 0.9), 'gem-gold': [...glass(1047, 2.0, 0.6), ['sine', 1568, 1568, 0.6, 0.07, 0.07], ['sine', 2093, 2093, 0.7, 0.05, 0.14]],
  'react-nova': [['sawtooth', 180, 34, 0.9, 0.16], ['sine', 440, 1760, 0.35, 0.12], ['sine', 90, 40, 1.1, 0.35]], 'react-frozen': [['sine', 2349, 1175, 1.1, 0.07], ['sine', 3136, 1568, 1.4, 0.05, 0.06], ['triangle', 587, 294, 1.2, 0.08]], 'react-transmute': [523, 659, 784, 1047, 1319, 1568].map((f, i): Tone => ['triangle', f, f, 0.5, 0.08, i * 0.05]), 'react-storm': [['square', 1700, 120, 0.2, 0.06], ['sawtooth', 1100, 70, 0.35, 0.08, 0.06], ['square', 2100, 160, 0.16, 0.05, 0.16], ['sine', 70, 40, 0.8, 0.28]], 'react-bloom': [392, 494, 587, 784, 988].map((f, i): Tone => ['sine', f, f * 1.002, 0.9, 0.09, i * 0.07]),
  'blade-amethyst': [['sine', 1400, 2100, 0.12, 0.035]], 'blade-solar': [['sawtooth', 300, 520, 0.16, 0.03]], 'blade-nebula': [['sine', 330, 880, 0.24, 0.05], ['sine', 495, 1320, 0.24, 0.03, 0.03]], 'blade-emerald': [['triangle', 700, 520, 0.12, 0.05]], 'blade-lunar': [['sine', 1760, 1318, 0.3, 0.035]], 'blade-rose': [['sine', 988, 1318, 0.18, 0.04]],
  // Paper Wings: each power-up, mix and borrowed form has a short phrase of its own
  'pw-shield': [['triangle', 392, 392, 0.3, 0.12], ['triangle', 587, 587, 0.5, 0.1, 0.06]], 'pw-rush': [['sawtooth', 160, 720, 0.5, 0.06], ['sine', 320, 1440, 0.55, 0.1]], 'pw-slow': [['sine', 880, 220, 0.9, 0.12], ['triangle', 1320, 330, 1, 0.05, 0.05]], 'pw-tiny': [['sine', 900, 1800, 0.12, 0.12], ['sine', 1350, 2700, 0.14, 0.08, 0.1]], 'pw-spirit': [['sine', 440, 660, 1, 0.1], ['sine', 443, 665, 1, 0.1], ['sine', 1320, 1980, 1.1, 0.03]], 'pw-magnet': [['square', 220, 440, 0.16, 0.05], ['square', 220, 440, 0.16, 0.05, 0.18]],
  'pw-phoenix': [440, 554, 659, 880, 1109].map((f, i): Tone => ['triangle', f, f, 0.7, 0.1, i * 0.07]), 'pw-golden': [784, 988, 1175, 1568].map((f, i): Tone => ['sine', f, f, 0.5, 0.1, i * 0.05]), 'pw-keep': [['sine', 660, 660, 0.1, 0.1], ['sine', 990, 990, 0.16, 0.1, 0.09]], 'pw-break': [['triangle', 1568, 392, 0.3, 0.14], ['sine', 2349, 587, 0.4, 0.08, 0.03]], 'pw-end': [['sine', 660, 440, 0.2, 0.07]],
  'fu-storm': [['sawtooth', 110, 880, 0.8, 0.09], ['sine', 440, 1760, 0.8, 0.1, 0.1], ['sine', 65, 130, 1, 0.25]], 'fu-harvest': [659, 831, 988, 1319, 1661].map((f, i): Tone => ['sine', f, f, 1.1, 0.07, i * 0.09]), 'fu-treasure': [1047, 1319, 1568, 2093, 1568, 2093].map((f, i): Tone => ['square', f, f, 0.1, 0.035, i * 0.06]), 'fu-astral': [['sine', 220, 1760, 1.3, 0.1], ['sine', 330, 2640, 1.3, 0.06], ['triangle', 55, 110, 1.4, 0.2]], 'fu-rebirth': [294, 440, 587, 740, 880, 1175].map((f, i): Tone => ['triangle', f, f * 1.003, 1.2, 0.09, i * 0.08]),
  'form-dragon': [['sawtooth', 90, 260, 0.7, 0.13], ['sine', 180, 520, 0.8, 0.14]], 'form-owl': [['sine', 392, 349, 0.35, 0.16], ['sine', 392, 330, 0.5, 0.16, 0.42]], 'form-hummingbird': Array.from({ length: 6 }, (_, i): Tone => ['triangle', 1400 + i * 120, 1700 + i * 120, 0.05, 0.08, i * 0.045]),
  ready: [587, 740, 880, 1175].map((f, i): Tone => ['sine', f, f, 0.6, 0.09, i * 0.1]), box: [['triangle', 523, 784, 0.12, 0.1, 0.1], ['sine', 1047, 1568, 0.3, 0.1, 0.24]], portal: [['sine', 180, 900, 0.9, 0.12], ['sine', 270, 1350, 0.9, 0.07], ['triangle', 90, 45, 1, 0.14]], feather: [['sine', 1319, 1760, 0.4, 0.09], ['sine', 1976, 2637, 0.5, 0.04, 0.06]], crumple: [], streak: [['triangle', 784, 784, 0.1, 0.12], ['triangle', 988, 988, 0.1, 0.12, 0.08], ['triangle', 1319, 1319, 0.4, 0.12, 0.16]], event: [['sine', 523, 523, 0.5, 0.08], ['sine', 784, 784, 0.7, 0.08, 0.14]], tick: [['sine', 880, 880, 0.08, 0.16]], 'big-chime': [587, 880, 1175, 1480, 1760].map((f, i): Tone => ['sine', f, f, 1, 0.09, i * 0.08]),
  // Jade Dragon: a pentatonic bell for each treasure, a short phrase for each power
  'ji-apple': [['sine', 440, 660, 0.09, 0.18], ['triangle', 880, 880, 0.12, 0.05, 0.04]], 'ji-peach': jade([587, 880]), 'ji-pearl': jade([659, 988, 1319]), 'ji-lotus': jade([392, 587, 784]), 'ji-frost': [['sine', 2093, 1568, 0.4, 0.08], ['sine', 3136, 2349, 0.5, 0.04, 0.05]], 'ji-berry': jade([494, 740, 659]), 'ji-solar': [['sawtooth', 110, 440, 0.5, 0.05], ...jade([440, 660, 880, 1320])], 'ji-celestial': jade([784, 988, 1175, 1568, 1976]), 'ji-egg': [['triangle', 300, 190, 0.07, 0.2], ['triangle', 420, 260, 0.06, 0.16, 0.08], ...jade([880, 1175])], 'ji-rune': jade([330, 494]), 'ji-trail': [['sine', 988, 1175, 0.12, 0.12]], 'ji-sprite': [['sine', 880, 1480, 0.35, 0.09], ['sine', 886, 1490, 0.35, 0.07]], 'ji-gem': [['triangle', 1568, 1560, 0.3, 0.1], ['sine', 3951, 3900, 0.12, 0.03]], 'ji-rebirth': jade([294, 440, 587, 880]),
  'jp-shield': [['triangle', 392, 392, 0.3, 0.12], ['triangle', 587, 587, 0.5, 0.1, 0.06]], 'jp-ghost': [['sine', 330, 660, 1, 0.1], ['sine', 334, 667, 1, 0.1], ['sine', 1320, 990, 1.1, 0.03]], 'jp-trim': [['triangle', 1200, 500, 0.08, 0.14], ['triangle', 1000, 400, 0.08, 0.12, 0.09]], 'jp-freeze': [['sine', 1760, 440, 0.9, 0.1], ['triangle', 2637, 660, 1, 0.04, 0.05]], 'jp-magnet': [['square', 220, 440, 0.16, 0.05], ['sine', 440, 880, 0.3, 0.1, 0.1]], 'jp-twin': jade([523, 659, 523, 784]), 'jp-portal': [['sine', 180, 900, 0.7, 0.12], ['sine', 270, 1350, 0.7, 0.07]], 'jp-rage': [['sawtooth', 75, 210, 0.7, 0.16], ['square', 110, 82, 0.5, 0.05], ['sine', 150, 420, 0.7, 0.12]], 'jp-lucky': jade([659, 784, 988, 1175, 1319, 1568]),
  'jf-fury': [['sawtooth', 65, 260, 1, 0.16], ...jade([294, 440, 587])], 'jf-spirit': [['sine', 220, 1760, 1.3, 0.1], ['sine', 330, 2640, 1.3, 0.05], ['triangle', 55, 110, 1.4, 0.2]], 'jf-harvest': jade([523, 659, 784, 1047, 1319]), 'jf-feast': jade([392, 494, 587, 784, 988, 1175]), 'jf-rebirth': jade([294, 440, 587, 740, 880, 1175, 1480]),
  badge: [['triangle', 784, 784, 0.1, 0.16], ['triangle', 1175, 1175, 0.1, 0.16, 0.1], ['triangle', 1568, 1568, 0.35, 0.16, 0.2]],
};
/** Short crackles of filtered noise: [delay, length, loudness, pitch]. */
const PAPER: Partial<Record<SfxName, [number, number, number, number][]>> = {
  rustle: [[0, 0.05, 0.16, 2600], [0.045, 0.08, 0.1, 4200]], fold: [[0, 0.03, 0.22, 5200], [0.05, 0.04, 0.26, 3400], [0.11, 0.05, 0.2, 6000]], unfold: [[0, 0.09, 0.14, 2400], [0.07, 0.12, 0.16, 3600], [0.16, 0.14, 0.1, 5200]],
  box: [[0, 0.06, 0.2, 3000], [0.06, 0.08, 0.16, 4600]], crumple: [[0, 0.05, 0.14, 1800], [0.05, 0.06, 0.12, 3200], [0.11, 0.09, 0.08, 4800]], 'pw-break': [[0, 0.03, 0.25, 6000], [0.03, 0.05, 0.2, 4200], [0.09, 0.07, 0.12, 7000]], 'pw-rush': [[0, 0.4, 0.14, 1400], [0.2, 0.4, 0.1, 2600]],
  tear: Array.from({ length: 11 }, (_, i) => [i * 0.024, 0.03, 0.3 - i * 0.018, 2200 + i * 330] as [number, number, number, number]),
};
const NOISY = new Set<SfxName>(['boom', 'hurt', 'stamp', 'big', 'fire', 'curse', 'react-nova', 'react-storm']);

/** Original sixteen-step loops. Numbers are scale degrees, null is a rest. */
interface Track { bpm: number; root: number; scale: number[]; lead: OscillatorType; bass: (number | null)[]; arp: (number | null)[]; kick: string; tick: string; drone?: boolean; voice: 'koto' | 'theremin' | 'flute' | 'string' | 'synth' | 'mallet' | 'bell'; /** Extra notes while the music is lifted. */ high?: number[]; shift: number[]; /** A slow flute line, every other phrase. */ air?: (number | null)[]; /** Soft wind under the music. */ breeze?: boolean }
const _ = null;
export const TRACKS: Record<string, Track> = {
  invaders: { bpm: 132, root: 45, scale: [0, 2, 3, 7, 8], lead: 'square', bass: [0, _, 0, 0, _, 0, 0, _, 0, _, 0, 0, _, 0, 3, _], arp: [0, 2, 4, 5, 4, 2, 7, 5, 0, 2, 4, 9, 7, 5, 4, 2], kick: 'x...x...x...x...', tick: '..x...x...x...xx', voice: 'koto', shift: [0, 0, 3, 1] },
  blockverse: { bpm: 112, root: 43, scale: [0, 2, 3, 5, 7, 8, 10], lead: 'triangle', bass: [0, _, 4, _, 0, _, 4, _, 3, _, 0, _, 3, _, 0, _], arp: [7, _, 9, 11, _, 9, 7, _, 6, _, 7, 9, _, 4, _, _], kick: 'x.......x.......', tick: '....x.......x...', voice: 'theremin', shift: [0, 3, 5, 4] },
  serpent: { bpm: 92, root: 50, scale: [0, 2, 4, 7, 9], lead: 'sine', bass: [0, _, _, _, 2, _, _, _, 0, _, _, _, 3, _, _, _], arp: [5, _, 7, _, 9, 7, _, 5, _, 8, _, 7, _, 5, 4, _], air: [10, _, _, _, 12, _, 11, _, 10, _, _, _, 8, _, _, _], high: [10, 12, 14, 12, 13, 15, 14, 12], kick: 'x.......x.......', tick: '....x.......x...', voice: 'koto', shift: [0, 4, 2, 3], breeze: true },
  slice: { bpm: 74, root: 45, scale: [0, 2, 4, 6, 7, 9, 11], lead: 'sine', bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], arp: [7, _, 9, _, 11, _, 13, _, 11, _, 14, _, 9, _, 11, _], high: [14, 16, 18, 16, 21, 18, 16, 20], kick: '................', tick: '................', voice: 'bell', shift: [0, 5, 3, 4], air: [_, _, _, _, 11, _, _, _, _, _, 9, _, _, _, _, _], breeze: true },
  wings: { bpm: 66, root: 50, scale: [0, 2, 3, 7, 8], lead: 'sine', bass: [0, _, _, _, _, _, _, _, 3, _, _, _, _, _, 2, _], arp: [5, _, 7, 8, _, 7, _, 5, 4, _, 5, _, 3, _, _, _], kick: '................', tick: '................', voice: 'koto', shift: [0, 3, 1, 0], air: [7, _, _, _, _, _, 8, _, 9, _, _, _, 7, _, _, _], breeze: true },
  prism: { bpm: 120, root: 45, scale: [0, 2, 4, 5, 7, 9, 10], lead: 'sawtooth', bass: [0, 0, _, 0, 0, _, 0, _, 0, 0, _, 0, 0, _, 4, _], arp: [7, _, 9, _, 11, _, 14, 11, _, 9, _, 11, 9, _, 7, _], kick: 'x...x...x...x...', tick: '..x...x...x...x.', voice: 'synth', shift: [0, 5, 3, 4] },
};
export type Ambience = 'off' | 'rain' | 'hum' | 'waves';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private sfxG!: GainNode; private musicG!: GainNode; private ambG!: GainNode;
  private noise!: AudioBuffer;
  private timer = 0; private stepI = 0; private nextAt = 0; private track: Track | null = null;
  private drone: OscillatorNode[] = [];
  private amb: { stop: () => void } | null = null;
  private ambKind: Ambience = 'off';
  vol = { master: 0.8, sfx: 0.9, music: 0.5, ambience: 0.4 };

  /** Browsers only allow sound after a gesture, so this is called from input handlers. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as any).webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC() as AudioContext);
      const lim = c.createDynamicsCompressor(); lim.connect(c.destination);
      this.master = c.createGain(); this.master.connect(lim);
      this.sfxG = c.createGain(); this.musicG = c.createGain(); this.ambG = c.createGain();
      this.sfxG.connect(this.master); this.musicG.connect(this.master); this.ambG.connect(this.master);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
      if (this.ambKind !== 'off') { const k = this.ambKind; this.ambKind = 'off'; this.ambience(k); }
      if (this.track) this.startTimer();
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }
  setVolumes(v: Partial<AudioEngine['vol']>) { Object.assign(this.vol, v); this.apply(); }
  private apply() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master; this.sfxG.gain.value = this.vol.sfx;
    this.musicG.gain.value = this.vol.music * 0.7; this.ambG.gain.value = this.vol.ambience;
  }
  private tone(t: Tone, out: GainNode, at: number) {
    const c = this.ctx!, [w, f0, f1, d, v, del = 0] = t, o = c.createOscillator(), g = c.createGain(), s = at + del;
    o.type = w; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(g).connect(out); o.start(s); o.stop(s + d + 0.02);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  }
  /** Five small synth instruments, each a nod to a sound from its world. */
  private voice(kind: Track['voice'], f: number, at: number, len: number) {
    const c = this.ctx!, g = c.createGain(), out = this.musicG, os: OscillatorNode[] = [], osc = (type: OscillatorType, fr: number, detune = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, at); o.detune.value = detune; os.push(o); return o; }; let end = at + 0.5; const G = g.gain; G.setValueAtTime(0.0001, at); let head: AudioNode = g;
    if (kind === 'koto') { const o = osc('triangle', f * 1.012); o.frequency.exponentialRampToValueAtTime(f, at + 0.05); o.connect(g); const h = c.createGain(); h.gain.setValueAtTime(0.35, at); h.gain.exponentialRampToValueAtTime(0.001, at + 0.12); osc('sine', f * 3).connect(h).connect(g); G.exponentialRampToValueAtTime(0.13, at + 0.004); G.exponentialRampToValueAtTime(0.0001, (end = at + 0.55)); }
    else if (kind === 'theremin') { end = at + len * 2.6; const o = osc('sine', f * 0.94), l = osc('sine', 5.6), lg = c.createGain(); l.frequency.setValueAtTime(5.6, at); lg.gain.value = f * 0.012; l.connect(lg).connect(o.frequency); o.frequency.exponentialRampToValueAtTime(f, at + 0.09); o.connect(g); G.linearRampToValueAtTime(0.075, at + 0.08); G.exponentialRampToValueAtTime(0.0001, end); }
    else if (kind === 'flute') { end = at + len * 2.4; osc('sine', f).connect(g); const h = c.createGain(); h.gain.value = 0.18; osc('triangle', f * 2).connect(h).connect(g); G.linearRampToValueAtTime(0.09, at + 0.05); G.exponentialRampToValueAtTime(0.0001, end); this.hiss(at, 0.07, 0.03, 3200, out, 'bandpass'); }
    else if (kind === 'string') { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(f * 7, at); b.frequency.exponentialRampToValueAtTime(f * 2, at + 0.5); b.connect(g); const o = osc('sawtooth', f * 1.03); o.frequency.exponentialRampToValueAtTime(f, at + 0.07); o.connect(b); osc('sawtooth', f * 1.5, 6).connect(b); G.exponentialRampToValueAtTime(0.2, at + 0.005); G.exponentialRampToValueAtTime(0.0001, (end = at + 0.9)); }
    else if (kind === 'bell') { osc('sine', f).connect(g); const h = c.createGain(); h.gain.setValueAtTime(0.32, at); h.gain.exponentialRampToValueAtTime(0.001, at + 0.5); osc('sine', f * 2.76).connect(h).connect(g); osc('sine', f * 1.003).connect(g); G.exponentialRampToValueAtTime(0.085, at + 0.006); G.exponentialRampToValueAtTime(0.0001, (end = at + 1.7)); }
    else if (kind === 'mallet') { osc('sine', f).connect(g); const h = c.createGain(); h.gain.setValueAtTime(0.4, at); h.gain.exponentialRampToValueAtTime(0.001, at + 0.07); osc('sine', f * 4).connect(h).connect(g); G.exponentialRampToValueAtTime(0.17, at + 0.004); G.exponentialRampToValueAtTime(0.0001, (end = at + 0.34)); }
    else { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(3400, at); b.frequency.exponentialRampToValueAtTime(500, at + 0.3); b.connect(g); for (const d of [-9, 9]) osc('sawtooth', f, d).connect(b); G.exponentialRampToValueAtTime(0.06, at + 0.006); G.exponentialRampToValueAtTime(0.0001, (end = at + 0.36)); }
    head.connect(out); for (const o of os) { o.start(at); o.stop(end + 0.02); } os[0].onended = () => { os.forEach((o) => o.disconnect()); g.disconnect(); };
  }
  private hiss(at: number, d: number, v: number, freq: number, out: GainNode, type: BiquadFilterType = 'lowpass') {
    const c = this.ctx!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    n.connect(f).connect(g).connect(out); n.start(at, Math.random()); n.stop(at + d);
    n.onended = () => { n.disconnect(); f.disconnect(); g.disconnect(); };
  }
  private lastPlayed: Partial<Record<SfxName, number>> = {};
  sfx = (name: SfxName) => {
    const c = this.ctx; if (!c || c.state !== 'running' || this.vol.master * this.vol.sfx === 0) return;
    const now = c.currentTime;
    if (now - (this.lastPlayed[name] ?? -1) < 0.03) return; // stops stacked copies in one frame
    this.lastPlayed[name] = now;
    for (const t of TONES[name]) this.tone(t, this.sfxG, now);
    if (name === 'brick') this.hiss(now, 0.16, 0.12, 5200, this.sfxG, 'highpass'); // glass
    if (name === 'slice' || name === 'wind') this.hiss(now, name === 'slice' ? 0.1 : 0.3, 0.14, name === 'slice' ? 3600 : 1200, this.sfxG, 'bandpass');
    if (name === 'ice') this.hiss(now, 0.12, 0.2, name === 'ice' ? 4800 : 1500, this.sfxG, name === 'ice' ? 'highpass' : 'lowpass');
    if (name.startsWith('gem-') || name.startsWith('blade-')) this.hiss(now, name === 'blade-solar' ? 0.22 : 0.09, name.startsWith('gem') ? 0.09 : 0.07, name === 'blade-solar' ? 900 : name === 'blade-emerald' ? 2400 : name === 'blade-nebula' ? 1300 : 5600, this.sfxG, 'bandpass');
    for (const [at, len, vol, freq] of PAPER[name] ?? []) this.hiss(now + at, len, vol, freq * (0.88 + Math.random() * 0.24), this.sfxG, 'bandpass');
    if (NOISY.has(name)) this.hiss(now, 0.35, 0.22, name === 'stamp' ? 400 : 1400, this.sfxG);
  };
  private high = false;
  lift = (on: boolean) => { this.high = on; };
  private wind: { stop: () => void } | null = null;
  music(id: string | null) {
    this.high = false; this.wind?.stop(); this.wind = null;
    clearInterval(this.timer); this.timer = 0;
    this.drone.forEach((o) => { o.stop(); o.disconnect(); }); this.drone = [];
    this.track = id ? TRACKS[id] ?? null : null; this.stepI = 0;
    if (this.track && this.ctx) this.startTimer();
  }
  private startTimer() {
    clearInterval(this.timer);
    const c = this.ctx!, tr = this.track!;
    this.nextAt = c.currentTime + 0.1;
    if (tr.breeze) { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 520; g.gain.value = 0.05; l.frequency.value = 0.09; lg.gain.value = 0.035; l.connect(lg).connect(g.gain); n.connect(f).connect(g).connect(this.ambG); n.start(); l.start(); this.wind = { stop: () => { n.stop(); l.stop(); n.disconnect(); g.disconnect(); } }; }
    if (tr.drone) for (const semi of [0, 7]) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = hz(tr.root - 12 + semi); g.gain.value = 0.05;
      o.connect(g).connect(this.musicG); o.start(); this.drone.push(o);
    }
    this.timer = window.setInterval(() => this.schedule(), 40);
  }
  private schedule() {
    const c = this.ctx!, tr = this.track; if (!tr || c.state !== 'running') return;
    if (this.nextAt < c.currentTime) this.nextAt = c.currentTime + 0.05;
    const len = 60 / tr.bpm / 4;
    while (this.nextAt < c.currentTime + 0.14) {
      const i = this.stepI % 16, bar = Math.floor(this.stepI / 16), sh = tr.shift[bar % 4], t = this.nextAt;
      const b = tr.bass[i], a = tr.arp[(i + (bar % 8 >= 4 ? 8 : 0)) % 16];
      if (b !== null) { const f = hz(note(tr, b + sh)); this.tone(['triangle', f, f, len * 1.7, 0.22], this.musicG, t); }
      if (a !== null && bar % 8 !== 0) { const f = hz(note(tr, a + sh) + 12); this.voice(tr.voice, f, t, len); }
      if (this.high && tr.high && i % 2 === 0) this.voice(tr.voice, hz(note(tr, tr.high[(i / 2 + (bar % 2) * 3) % 8] + sh)), t, len); if (this.high && i % 8 === 0) this.tone(['sine', 98, 49, 0.3, 0.3], this.musicG, t);
      const w = tr.air?.[i]; if (w !== null && w !== undefined && bar % 4 > 1) this.voice('flute', hz(note(tr, w + sh)), t, len * 1.6);
      if (tr.kick[i] === 'x') this.tone(['sine', tr.drone ? 210 : 130, tr.drone ? 95 : 42, 0.14, 0.32], this.musicG, t);
      if (tr.tick[i] === 'x') this.hiss(t, 0.04, 0.07, 6500, this.musicG, 'highpass');
      this.stepI++; this.nextAt += len;
    }
  }
  ambience(kind: Ambience) {
    if (kind === this.ambKind) return;
    this.ambKind = kind;
    this.amb?.stop(); this.amb = null;
    if (!this.ctx || kind === 'off') return;
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    n.buffer = this.noise; n.loop = true;
    f.type = kind === 'rain' ? 'bandpass' : 'lowpass'; f.frequency.value = kind === 'rain' ? 2600 : kind === 'waves' ? 420 : 160;
    g.gain.value = kind === 'rain' ? 0.09 : kind === 'waves' ? 0.2 : 0.3;
    l.frequency.value = kind === 'waves' ? 0.12 : 0.3; lg.gain.value = kind === 'waves' ? 0.13 : 0.02;
    l.connect(lg).connect(g.gain); n.connect(f).connect(g).connect(this.ambG);
    const extra: OscillatorNode[] = [];
    if (kind === 'hum') for (const fr of [60, 120.5]) { const o = c.createOscillator(); o.frequency.value = fr; const og = c.createGain(); og.gain.value = 0.05; o.connect(og).connect(this.ambG); o.start(); extra.push(o); }
    n.start(); l.start();
    this.amb = { stop: () => { [n, l, ...extra].forEach((s) => { s.stop(); s.disconnect(); }); f.disconnect(); g.disconnect(); } };
  }
  suspend() { void this.ctx?.suspend(); }
  resume() { if (this.ctx?.state === 'suspended') void this.ctx.resume(); }
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const note = (t: Track, deg: number) => t.root + 12 * Math.floor(deg / t.scale.length) + t.scale[((deg % t.scale.length) + t.scale.length) % t.scale.length];

export const audio = new AudioEngine();
