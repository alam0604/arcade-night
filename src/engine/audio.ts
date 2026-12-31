/** All sound is synthesised. There are no audio files in this project. */
export type SfxName =
  | 'shoot' | 'hit' | 'boom' | 'power' | 'hurt' | 'win' | 'lose' | 'click' | 'coin' | 'stamp'
  | 'move' | 'rotate' | 'lock' | 'clear' | 'big' | 'eat' | 'bounce' | 'brick' | 'wood' | 'wall' | 'pocket' | 'foul' | 'badge' | 'slice' | 'flap' | 'shift' | 'ice' | 'fire' | 'zap' | 'wind' | 'pickup';

type Tone = [wave: OscillatorType, from: number, to: number, dur: number, vol: number, delay?: number];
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
  slice: [['sine', 700, 180, 0.09, 0.12]], flap: [['triangle', 300, 520, 0.09, 0.14]], shift: [['sine', 220, 880, 0.35, 0.16], ['sine', 330, 1320, 0.4, 0.08, 0.05]], ice: [['triangle', 1800, 900, 0.16, 0.12], ['sine', 2600, 1700, 0.2, 0.06, 0.03]], fire: [['sawtooth', 120, 55, 0.4, 0.14]], zap: [['square', 1500, 200, 0.12, 0.07], ['sawtooth', 900, 90, 0.18, 0.07, 0.05]], wind: [['sine', 400, 760, 0.3, 0.07]], pickup: [['sine', 1046, 1568, 0.08, 0.1]],
  badge: [['triangle', 784, 784, 0.1, 0.16], ['triangle', 1175, 1175, 0.1, 0.16, 0.1], ['triangle', 1568, 1568, 0.35, 0.16, 0.2]],
};
const NOISY = new Set<SfxName>(['boom', 'hurt', 'stamp', 'big', 'fire']);

/** Original sixteen-step loops. Numbers are scale degrees, null is a rest. */
interface Track { bpm: number; root: number; scale: number[]; lead: OscillatorType; bass: (number | null)[]; arp: (number | null)[]; kick: string; tick: string; drone?: boolean; voice: 'koto' | 'theremin' | 'flute' | 'string' | 'synth' | 'mallet' | 'bend'; shift: number[] }
const _ = null;
export const TRACKS: Record<string, Track> = {
  invaders: { bpm: 132, root: 45, scale: [0, 2, 3, 7, 8], lead: 'square', bass: [0, _, 0, 0, _, 0, 0, _, 0, _, 0, 0, _, 0, 3, _], arp: [0, 2, 4, 5, 4, 2, 7, 5, 0, 2, 4, 9, 7, 5, 4, 2], kick: 'x...x...x...x...', tick: '..x...x...x...xx', voice: 'koto', shift: [0, 0, 3, 1] },
  blockverse: { bpm: 112, root: 43, scale: [0, 2, 3, 5, 7, 8, 10], lead: 'triangle', bass: [0, _, 4, _, 0, _, 4, _, 3, _, 0, _, 3, _, 0, _], arp: [7, _, 9, 11, _, 9, 7, _, 6, _, 7, 9, _, 4, _, _], kick: 'x.......x.......', tick: '....x.......x...', voice: 'theremin', shift: [0, 3, 5, 4] },
  serpent: { bpm: 96, root: 48, scale: [0, 2, 4, 7, 9], lead: 'sine', bass: [0, _, _, _, 2, _, _, _, 0, _, _, _, 3, _, _, _], arp: [5, _, 7, _, 9, 7, _, 5, _, 8, _, 7, _, 5, 4, _], kick: 'x.....x...x.....', tick: '..x..x....x..x..', voice: 'flute', shift: [0, 4, 2, 3] },
  carrom: { bpm: 88, root: 50, scale: [0, 1, 4, 5, 7, 8, 11], lead: 'triangle', bass: [0, _, _, _, _, _, 4, _, 0, _, _, _, _, _, _, _], arp: [7, _, _, 8, 7, _, 5, _, 4, _, 5, 4, 1, _, 0, _], kick: 'x..x..x...x..x..', tick: '.x..x..x.x..x.xx', drone: true, voice: 'string', shift: [0, 0, 2, 0] },
  slice: { bpm: 116, root: 48, scale: [0, 2, 4, 7, 9], lead: 'sine', bass: [0, _, _, 0, _, _, 2, _, 3, _, _, 3, _, 2, _, _], arp: [5, 7, _, 9, _, 7, 8, _, 5, _, 7, 9, _, 10, _, 7], kick: 'x..x..x.x..x..x.', tick: '..x..x.x..x..x.x', voice: 'mallet', shift: [0, 0, 3, 2] },
  wings: { bpm: 84, root: 50, scale: [0, 2, 5, 7, 9], lead: 'sine', bass: [0, _, _, _, _, _, 2, _, 3, _, _, _, _, _, _, _], arp: [5, _, _, 7, _, 8, _, _, 7, _, 5, _, _, 4, _, _], kick: 'x.......x.......', tick: '......x.......x.', voice: 'bend', shift: [0, 2, 3, 1] },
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
      this.veil = c.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.frequency.value = 18000; this.veil.connect(this.master); const wet = (this.wet = c.createGain()), dl = c.createDelay(1), fb = c.createGain(); wet.gain.value = 0; dl.delayTime.value = 0.31; fb.gain.value = 0.46; this.veil.connect(wet).connect(dl).connect(fb).connect(dl); dl.connect(this.master); this.sfxG.connect(this.master); this.musicG.connect(this.veil); this.ambG.connect(this.veil);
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
    else if (kind === 'mallet') { osc('sine', f).connect(g); const h = c.createGain(); h.gain.setValueAtTime(0.4, at); h.gain.exponentialRampToValueAtTime(0.001, at + 0.07); osc('sine', f * 4).connect(h).connect(g); G.exponentialRampToValueAtTime(0.17, at + 0.004); G.exponentialRampToValueAtTime(0.0001, (end = at + 0.34)); }
    else if (kind === 'bend') { const o = osc('triangle', f * 0.89), l = osc('sine', 6), lg = c.createGain(); lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * 0.014, at + 0.35); l.connect(lg).connect(o.frequency); o.frequency.setValueAtTime(f * 0.89, at + 0.03); o.frequency.exponentialRampToValueAtTime(f, at + 0.17); o.connect(g); G.exponentialRampToValueAtTime(0.14, at + 0.006); G.exponentialRampToValueAtTime(0.0001, (end = at + 1.25)); }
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
    if (NOISY.has(name)) this.hiss(now, 0.35, 0.22, name === 'stamp' ? 400 : 1400, this.sfxG);
  };
  private veil!: BiquadFilterNode; private wet!: GainNode; private shimmer: { stop: () => void } | null = null;
  /** The spirit world: music sinks under a veil, echoes, and a soft high chord hangs above it. */
  realm = (other: boolean) => {
    const c = this.ctx; if (!c) return; const t = c.currentTime; this.veil.frequency.cancelScheduledValues(t); this.veil.frequency.setTargetAtTime(other ? 950 : 18000, t, 0.22); this.wet.gain.setTargetAtTime(other ? 0.5 : 0, t, 0.2); this.shimmer?.stop(); this.shimmer = null; if (!other) return;
    const g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.028, t, 0.5); l.frequency.value = 0.35; lg.gain.value = 0.012; l.connect(lg).connect(g.gain); g.connect(this.master); const os = [587.3, 880, 1174.7, 1318.5].map((f, i) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (i - 1.5) * 5; o.connect(g); o.start(); return o; }); l.start();
    this.shimmer = { stop: () => { const e = c.currentTime; g.gain.cancelScheduledValues(e); g.gain.setTargetAtTime(0, e, 0.15); [...os, l].forEach((o) => o.stop(e + 0.9)); l.onended = () => g.disconnect(); } };
  };
  music(id: string | null) {
    this.realm(false);
    clearInterval(this.timer); this.timer = 0;
    this.drone.forEach((o) => { o.stop(); o.disconnect(); }); this.drone = [];
    this.track = id ? TRACKS[id] ?? null : null; this.stepI = 0;
    if (this.track && this.ctx) this.startTimer();
  }
  private startTimer() {
    clearInterval(this.timer);
    const c = this.ctx!, tr = this.track!;
    this.nextAt = c.currentTime + 0.1;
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
