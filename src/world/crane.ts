import * as THREE from 'three';
import type { Form } from '../games/wings';
import { canvasTex, col } from './kit';
import { PU } from './paper';

/**
 * One square sheet of paper, held by its corners: head at (1, 0), tail at (-1, 0), wing tips at (0, 1) and (0, -1).
 * Every form of the bird, and the sheet that shows the score, is this same set of creases moved to other places.
 */
type P2 = [number, number]; type P3 = [number, number, number];
const MID: P2[] = [[0, 0], [0.4, 0], [0.75, 0], [1, 0], [-0.4, 0], [-1, 0]]; // C N1 N2 H T1 T
const HALF: P2[] = [[0.22, 0.22], [-0.22, 0.22], [0.3, 0.6], [-0.3, 0.6], [0.5, 0.5], [-0.5, 0.5], [0, 1], [0.72, 0.28], [0.87, 0.13], [-0.75, 0.25]]; // RF RB MF MB EF EB L NE NH TE
export const SHEET: P2[] = [...MID, ...HALF, ...HALF.map(([u, v]) => [u, -v] as P2)];
const C = 0, N1 = 1, N2 = 2, H = 3, T1 = 4, T = 5, RF = 6, RB = 7, MF = 8, MB = 9, EF = 10, EB = 11, L = 12, NE = 13, NH = 14, TE = 15, SIDE = 10;
const TOP: P3[] = [[C, N1, RF], [C, RF, RB], [C, RB, T1], [N1, NE, EF], [N1, EF, RF], [RF, EF, MF], [MF, EF, L], [N1, N2, NE], [N2, NH, NE], [N2, H, NH], [RF, MF, MB], [RF, MB, RB], [MF, L, MB], [RB, MB, EB], [MB, L, EB], [T1, RB, EB], [T1, EB, TE], [T1, TE, T]];
export const FACES: P3[] = [...TOP, ...TOP.map(([a, b, c]) => [a, c, b].map((i) => (i >= RF ? i + SIDE : i)) as P3)];
const N = SHEET.length;
/** Where each point sits in each form. Wing points are [forward, height of the hinge, reach], and reach swings with the wing. */
const FORM: Record<Form, { mid: P3[]; half: P3[]; wing: number[] }> = {
  crane: { mid: [[0, 0.36, 0], [0.34, 0.1, 0], [0.92, 0.84, 0], [1.34, 0.6, 0], [-0.36, 0.1, 0], [-1.3, 0.78, 0]], half: [[0.3, -0.18, 0.12], [-0.3, -0.18, 0.12], [0.36, -0.14, 0.72], [-0.34, -0.12, 0.68], [0.44, -0.24, 0.24], [-0.42, -0.24, 0.22], [-0.16, -0.1, 1.5], [0.56, -0.08, 0.07], [0.96, 0.62, 0.05], [-0.56, 0.0, 0.07]], wing: [MF, MB, L, EF, EB] },
  dart: { mid: [[-0.05, 0.05, 0], [0.45, 0.03, 0], [0.95, 0.01, 0], [1.45, -0.02, 0], [-0.6, 0.06, 0], [-1.05, 0.05, 0]], half: [[0.2, 0.05, 0.06], [-0.55, 0.06, 0.07], [-0.2, 0.05, 0.3], [-0.8, 0.06, 0.28], [0.1, -0.2, 0.02], [-0.9, -0.27, 0.02], [-1.12, 0.05, 0.52], [0.6, -0.1, 0.02], [1.05, -0.05, 0.01], [-1.0, -0.14, 0.02]], wing: [MF, MB, L] },
  butterfly: { mid: [[0, 0.06, 0], [0.28, 0.06, 0], [0.42, 0.14, 0], [0.62, 0.3, 0], [-0.3, 0, 0], [-0.62, -0.16, 0]], half: [[0.2, 0.02, 0.08], [-0.2, 0, 0.08], [0.6, 0.02, 0.62], [-0.56, 0, 0.36], [0.82, 0.02, 1.42], [-0.86, 0, 0.98], [-0.06, 0, 0.8], [0.4, 0, 0.05], [0.5, 0.16, 0.04], [-0.46, -0.1, 0.05]], wing: [MF, MB, L, EF, EB] },
  phoenix: { mid: [[0, 0.3, 0], [0.36, 0.12, 0], [0.95, 0.9, 0], [1.38, 0.72, 0], [-0.4, 0.1, 0], [-1.7, 0.25, 0]], half: [[0.34, -0.16, 0.12], [-0.34, -0.16, 0.12], [0.55, -0.05, 0.85], [-0.5, -0.05, 0.85], [0.75, -0.1, 0.5], [-0.8, -0.15, 0.55], [-0.35, 0.1, 2], [0.56, -0.06, 0.07], [0.98, 0.68, 0.05], [-0.9, 0, 0.25]], wing: [MF, MB, L, EF, EB] },
  dragon: { mid: [[0, 0.2, 0], [0.4, 0.22, 0], [0.85, 0.42, 0], [1.42, 0.08, 0], [-0.4, 0.14, 0], [-1, 0.02, 0]], half: [[0.25, -0.2, 0.22], [-0.3, -0.2, 0.22], [0.1, 0.1, 0.6], [-0.4, 0.1, 0.55], [0.5, -0.18, 0.22], [-0.6, -0.15, 0.2], [-0.55, 0.3, 1.05], [0.7, -0.06, 0.18], [1.05, -0.1, 0.12], [-0.8, -0.06, 0.14]], wing: [MF, MB, L] },
  owl: { mid: [[0, 0.44, 0], [0.4, 0.36, 0], [0.66, 0.66, 0], [0.86, 0.28, 0], [-0.4, 0.2, 0], [-0.95, -0.06, 0]], half: [[0.3, -0.36, 0.3], [-0.35, -0.3, 0.28], [0.42, -0.02, 0.85], [-0.48, -0.02, 0.8], [0.52, -0.3, 0.36], [-0.55, -0.3, 0.32], [-0.1, 0.02, 1.6], [0.66, -0.04, 0.27], [0.78, 0.58, 0.26], [-0.76, -0.16, 0.22]], wing: [MF, MB, L] },
  hummingbird: { mid: [[0, 0.2, 0], [0.3, 0.2, 0], [0.55, 0.36, 0], [1.5, 0.24, 0], [-0.3, 0.08, 0], [-0.9, -0.3, 0]], half: [[0.2, -0.12, 0.12], [-0.2, -0.12, 0.1], [0.22, 0.08, 0.55], [-0.18, 0.06, 0.5], [0.3, -0.1, 0.15], [-0.35, -0.12, 0.12], [-0.15, 0.1, 1.1], [0.46, 0.04, 0.1], [0.68, 0.24, 0.08], [-0.6, -0.25, 0.1]], wing: [MF, MB, L] },
};
export interface Sheet { c: string; back: string; ink: string; tip: string; shine?: number; /** Colours run across the sheet. */ rain?: number; /** Specks of starlight. */ sky?: number }
export const PAPERS: Record<string, Sheet> = { ivory: { c: '#fff8ec', back: '#f1dfd0', ink: '#d9a08e', tip: '#3f4568' }, sakura: { c: '#f4b7c8', back: '#fff2ef', ink: '#fff6f4', tip: '#b8506e' }, sage: { c: '#a9cdb8', back: '#f6f2e2', ink: '#f4f7ea', tip: '#466b5a' }, lilac: { c: '#bfaae6', back: '#f4eefc', ink: '#f3ecff', tip: '#5a4690' }, ink: { c: '#4a5588', back: '#dfe3f6', ink: '#d8b968', tip: '#e8c46a' }, gold: { c: '#ecc25a', back: '#fff3cf', ink: '#b9772c', tip: '#9a4a2c', shine: 0.35 }, celestial: { c: '#8fb4ea', back: '#f2f4ff', ink: '#fff2c0', tip: '#f2c65a', sky: 0.5 }, galaxy: { c: '#5b3fa0', back: '#e6d4ff', ink: '#ff9fe0', tip: '#58d8f0', sky: 1, shine: 0.12 }, plum: { c: '#a04468', back: '#ffe6ea', ink: '#ffd0a0', tip: '#4a1c38' }, mint: { c: '#8fe0cc', back: '#fffaf0', ink: '#ffffff', tip: '#e8705c' } };
/** What the borrowed forms wear, and the special skins for each form. */
export const GUISE: Partial<Record<Form, Sheet>> = { phoenix: { c: '#f6b73c', back: '#fff0b0', ink: '#e8702c', tip: '#e0502c', shine: 0.5 }, dragon: { c: '#e88a72', back: '#fff0e2', ink: '#f2c65a', tip: '#c8402f' }, owl: { c: '#f2ecff', back: '#cdbdf0', ink: '#b9a5df', tip: '#8f7fc4' }, hummingbird: { c: '#7fd4da', back: '#f0fbf4', ink: '#3f96a8', tip: '#e8657f' } };
export const SKINS: Record<string, { form: Form; sheet: Sheet }> = { rose: { form: 'butterfly', sheet: { c: '#f08aa8', back: '#ffe2ea', ink: '#fff4f0', tip: '#a82c58', shine: 0.15 } }, rainbow: { form: 'dart', sheet: { c: '#ffffff', back: '#fff6e6', ink: '#ffffff', tip: '#ffffff', rain: 1 } }, jade: { form: 'dragon', sheet: { c: '#4fb88a', back: '#dff6e6', ink: '#f2d070', tip: '#1f6a50', shine: 0.25 } }, moonlight: { form: 'owl', sheet: { c: '#56639f', back: '#dfe6ff', ink: '#e6ecff', tip: '#f4e2a0', sky: 0.6 } }, legendary: { form: 'phoenix', sheet: { c: '#ff7a4a', back: '#fff2b0', ink: '#ffe070', tip: '#b02a6a', shine: 0.7, rain: 0.35 } } };

/** Decorative prints, drawn as one repeating tile. White is ink, black is bare paper. */
export function printTile(id: string) {
  const t = canvasTex(256, 256, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; const line = (p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    if (id === 'waves') for (let y = 0; y <= 5; y++) for (let x = -1; x <= 4; x++) for (const r of [64, 44, 24]) { const X = x * 128 + (y % 2) * 64, Y = y * 64 + 32; if (r === 64) { c.fillStyle = '#000'; c.beginPath(); c.arc(X, Y, 64, Math.PI, 0); c.fill(); } c.beginPath(); c.arc(X, Y, r - 3, Math.PI, 0); c.stroke(); }
    if (id === 'hemp') for (const [X, Y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + Math.PI / 6, b = a + 6.283 / 6, m = (a + b) / 2, R = 128, p = [X + Math.cos(a) * R * 0.86, Y + Math.sin(a) * R], q = [X + Math.cos(m) * R * 0.52, Y + Math.sin(m) * R * 0.58], s = [X + Math.cos(b) * R * 0.86, Y + Math.sin(b) * R]; line([X, Y, p[0], p[1], q[0], q[1], X, Y]); line([q[0], q[1], s[0], s[1]]); }
    if (id === 'blossom') for (const [X, Y, R] of [[64, 60, 40], [196, 120, 30], [84, 194, 28], [226, 226, 18], [152, 16, 14]]) for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + X; c.beginPath(); c.ellipse(X + ox + Math.cos(a) * R * 0.56, Y + oy + Math.sin(a) * R * 0.56, R * 0.48, R * 0.36, a, 0, 6.3); c.fill(); } c.fillStyle = '#000'; c.beginPath(); c.arc(X + ox, Y + oy, R * 0.17, 0, 6.3); c.fill(); c.fillStyle = '#fff'; }
    if (id === 'shell') { const R = 256 / 3, W = 128; for (let y = -1; y < 4; y++) for (let x = -1; x < 4; x++) for (const k of [0.98, 0.6]) { const X = x * W + (y % 2 ? W / 2 : 0), Y = y * R * 1.5, p: number[] = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * 6.283 + Math.PI / 6; p.push(X + Math.cos(a) * W * 0.577 * k, Y + Math.sin(a) * R * k); } line(p); } }
  }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export class Crane {
  /** A soft dark card behind the bird, so it stands out on any sky. */
  readonly under = new THREE.MeshBasicMaterial({ color: '#3a2f56', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, fog: false });
  readonly mesh: THREE.Mesh; readonly root = new THREE.Group(); private geo = new THREE.BufferGeometry(); private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private now = new Float32Array(N * 3); private a = new Float32Array(N * 3); private b = new Float32Array(N * 3); private u; private print = ''; private rim = SHEET.map(([u, v]) => Math.abs(u) + Math.abs(v));
  constructor() {
    const n = FACES.length * 3; this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); const uv = new Float32Array(n * 2), ba = new Float32Array(n * 3); FACES.forEach((f, i) => f.forEach((v, k) => { const [x, y] = SHEET[v]; uv[(i * 3 + k) * 2] = (x + y + 1) / 2; uv[(i * 3 + k) * 2 + 1] = (y - x + 1) / 2; ba[(i * 3 + k) * 3 + k] = 1; }));
    this.geo.setAttribute('position', this.pos); this.geo.setAttribute('normal', this.nor); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setAttribute('bary', new THREE.BufferAttribute(ba, 3));
    const u = (this.u = { uC: { value: new THREE.Color() }, uBack: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uPrint: { value: null as THREE.Texture | null }, uGlow: { value: 0.16 }, uFlat: { value: 0 }, uFly: { value: 0 }, uShine: { value: 0 }, uRain: { value: 0 }, uSky: { value: 0 }, uSoul: { value: 0 }, uGild: { value: 0 }, uTip: { value: new THREE.Color() }, uCrown: { value: new THREE.Color('#d9503f') } }), m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, PU); s.vertexShader = 'attribute vec3 bary; varying vec3 vB; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bary; vU=uv;');
      s.fragmentShader = 'uniform vec3 uC,uBack,uInk,uTip,uCrown; uniform sampler2D uPrint,uFib; uniform float uGlow,uFlat,uFly,uShine,uPx,uRain,uSky,uSoul,uGild,uT; varying vec3 vB; varying vec2 vU;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 bd=vB/max(fwidth(vB),vec3(1e-5)); float ed=min(bd.x,min(bd.y,bd.z))/uPx,fb=texture2D(uFib,vU*mix(1.1,2.6,uFlat)).r; float pr=texture2D(uPrint,vU*mix(3.,5.,uFlat)).r*mix(.8,.16,uFlat); vec3 pc=mix(uC,uInk,pr); pc=mix(pc,.62+.38*cos(6.2832*(vU.x*1.1+vU.y*.5)+vec3(0.,2.1,4.2)),uRain); { vec2 sg=floor(vU*26.); float sh0=fract(sin(dot(sg,vec2(12.99,78.2)))*43758.5); pc+=uSky*step(.86,sh0)*smoothstep(.34,.1,length(fract(vU*26.)-.5))*(.7+.3*sin(uT*3.+sh0*90.)); pc=mix(pc,pc+vec3(.28,.05,.2)*smoothstep(.3,.8,sin(vU.x*9.+vU.y*6.)),uSky*.5); } pc=mix(pc,uBack,.35*(gl_FrontFacing?0.:1.)); vec2 sq=vec2(vU.x-vU.y,vU.x+vU.y-1.); float rm=abs(sq.x)+abs(sq.y); float tw=mix(step(mix(.74,.87,uFlat),abs(sq.y)),step(.93,rm)*step(.1,abs(sq.x))*step(abs(sq.x),.7),uFly),tc=step(mix(.8,.87,uFlat),sq.x)*step(sq.x,.94),tb=step(.94,sq.x),tl=step(sq.x,-.87); pc=mix(pc,uTip,max(tw,tl)*mix(1.,.8,uFlat)); pc=mix(pc,uCrown,tc); pc=mix(pc,vec3(.93,.62,.2),tb); float ln=1.-smoothstep(.4,1.5,ed),sh=1.-smoothstep(1.,9.,ed); pc*=(.9+fb*.2)*(1.-sh*.16*(1.-uFlat*.6)); diffuseColor.rgb=mix(pc,pc*mix(.6,.76,uFlat),ln*.8)*mix(1.,.9,uFlat); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.3,.05)+vec3(.72,.46,.09)*(.7+.5*ln),uGild); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.68,1.)+ln*.3,uSoul*.75);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(uGlow+uSoul*.5+uGild*.25+uShine*pow(clamp(dot(normalize(vNormal),normalize(vec3(-.3,.75,.6))),0.,1.),6.));'); };
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; const under = new THREE.Mesh(this.geo, this.under); under.frustumCulled = false; under.position.set(0.09, -0.2, -0.3); under.scale.setScalar(1.03); under.renderOrder = 59; this.root.add(under, this.mesh); this.wear('ivory', 'plain');
  }
  private tiles = new Map<string, THREE.Texture>();
  wear(paper: string | Sheet, print: string) {
    const p = typeof paper === 'string' ? PAPERS[paper] ?? PAPERS.ivory : paper, u = this.u; u.uC.value.copy(col(p.c)); u.uBack.value.copy(col(p.back)); u.uInk.value.copy(col(p.ink)); u.uShine.value = p.shine ?? 0; u.uRain.value = p.rain ?? 0; u.uSky.value = p.sky ?? 0; u.uTip.value.copy(col(p.tip));
    if (print !== this.print) { this.print = print; let t = this.tiles.get(print); if (!t) this.tiles.set(print, (t = printTile(print))); u.uPrint.value = t; }
  }
  /** soul makes the sheet see-through and pale, gild turns it to gold leaf. */
  tint(soul: number, gild: number) { this.u.uSoul.value = soul; this.u.uGild.value = gild; (this.mesh.material as THREE.Material).opacity = 1 - soul * 0.42; }
  private shape(f: Form, out: Float32Array, swing: number, bend: number) {
    const F = FORM[f]; for (let i = 0; i < 6; i++) { out[i * 3] = F.mid[i][0]; out[i * 3 + 1] = F.mid[i][1]; out[i * 3 + 2] = 0; }
    for (let i = 0; i < SIDE; i++) { const [x, y, z] = F.half[i], w = F.wing.includes(i + RF); const a = w ? swing + bend * z : 0, Y = y + (w ? Math.sin(a) * z : 0), Z = w ? Math.cos(a) * z : z; for (let s = 0; s < 2; s++) { const o = (RF + i + s * SIDE) * 3; out[o] = x; out[o + 1] = Y; out[o + 2] = s ? -Z : Z; } }
  }
  /**
   * from and to are forms, k runs from 0 to 1 through the fold, open from 0 to 1 flattens everything into the sheet,
   * which is then w by h. The outer paper always moves first and the middle follows, as it does in the hand.
   */
  pose(from: Form, to: Form, k: number, swing: number, bend: number, open: number, w: number, h: number) {
    const { a, b, now } = this; this.shape(to, b, to === 'dart' ? 0.12 : swing, to === 'dart' ? 0 : bend); if (k < 1) this.shape(from, a, from === 'dart' ? 0.12 : swing, from === 'dart' ? 0 : bend); this.u.uFlat.value = open; this.u.uGlow.value = 0.02; this.u.uFly.value = (to === 'butterfly' ? (k > 0.5 ? 1 : 0) : from === 'butterfly' && k < 0.5 ? 1 : 0) * (open > 0.3 ? 0 : 1);
    for (let i = 0; i < N; i++) {
      const o = i * 3, late = (1 - this.rim[i]) * 0.45; let x = b[o], y = b[o + 1], z = b[o + 2]; if (k < 1) { const q = Math.min(1, Math.max(0, (k * 1.45 - late) / 1)), e = q * q * (3 - 2 * q), arc = Math.sin(e * Math.PI) * 0.34 * this.rim[i]; x = a[o] + (x - a[o]) * e; y = a[o + 1] + (y - a[o + 1]) * e + arc; z = a[o + 2] + (z - a[o + 2]) * e; }
      if (open > 0) { const q = Math.min(1, Math.max(0, open * 1.5 - late)), e = q * q * (3 - 2 * q), [u, v] = SHEET[i], X = ((u + v) * w) / 2, Y = ((v - u) * h) / 2, Z = (i % 3 === 0 ? 0.05 : i % 3 === 1 ? -0.05 : 0) * w * 0.16; x += (X - x) * e; y += (Y - y) * e + Math.sin(e * Math.PI) * 0.4 * this.rim[i]; z += (Z - z) * e; }
      now[o] = x; now[o + 1] = y; now[o + 2] = z;
    }
    const p = this.pos.array as Float32Array, n = this.nor.array as Float32Array; for (let f = 0; f < FACES.length; f++) { const F = FACES[f], i = F[0] * 3, j = F[1] * 3, l = F[2] * 3, o = f * 9, ux = now[j] - now[i], uy = now[j + 1] - now[i + 1], uz = now[j + 2] - now[i + 2], vx = now[l] - now[i], vy = now[l + 1] - now[i + 1], vz = now[l + 2] - now[i + 2]; let X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; const s = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); X *= s; Y *= s; Z *= s; for (let q = 0; q < 3; q++) { const g = F[q] * 3; p[o + q * 3] = now[g]; p[o + q * 3 + 1] = now[g + 1]; p[o + q * 3 + 2] = now[g + 2]; n[o + q * 3] = X; n[o + q * 3 + 1] = Y; n[o + q * 3 + 2] = Z; } }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  dispose() { for (const t of this.tiles.values()) t.dispose(); }
}
