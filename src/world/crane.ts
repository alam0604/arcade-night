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
};
export const PAPERS: Record<string, { c: string; back: string; ink: string; tip: string; shine?: number }> = { ivory: { c: '#fff8ec', back: '#f1dfd0', ink: '#d9a08e', tip: '#3f4568' }, sakura: { c: '#f4b7c8', back: '#fff2ef', ink: '#fff6f4', tip: '#b8506e' }, sage: { c: '#a9cdb8', back: '#f6f2e2', ink: '#f4f7ea', tip: '#466b5a' }, lilac: { c: '#bfaae6', back: '#f4eefc', ink: '#f3ecff', tip: '#5a4690' }, ink: { c: '#4a5588', back: '#dfe3f6', ink: '#d8b968', tip: '#e8c46a' }, gold: { c: '#ecc25a', back: '#fff3cf', ink: '#b9772c', tip: '#9a4a2c', shine: 0.35 } };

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
    const u = (this.u = { uC: { value: new THREE.Color() }, uBack: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uPrint: { value: null as THREE.Texture | null }, uGlow: { value: 0.16 }, uFlat: { value: 0 }, uFly: { value: 0 }, uShine: { value: 0 }, uTip: { value: new THREE.Color() }, uCrown: { value: new THREE.Color('#d9503f') } }), m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, PU); s.vertexShader = 'attribute vec3 bary; varying vec3 vB; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bary; vU=uv;');
      s.fragmentShader = 'uniform vec3 uC,uBack,uInk,uTip,uCrown; uniform sampler2D uPrint,uFib; uniform float uGlow,uFlat,uFly,uShine,uPx; varying vec3 vB; varying vec2 vU;\n' + s.fragmentShader.replace('#include <color_fragment>', 'vec3 bd=vB/max(fwidth(vB),vec3(1e-5)); float ed=min(bd.x,min(bd.y,bd.z))/uPx,fb=texture2D(uFib,vU*mix(1.1,2.6,uFlat)).r; float pr=texture2D(uPrint,vU*mix(3.,5.,uFlat)).r*mix(.8,.16,uFlat); vec3 pc=mix(uC,uInk,pr); pc=mix(pc,uBack,.35*(gl_FrontFacing?0.:1.)); vec2 sq=vec2(vU.x-vU.y,vU.x+vU.y-1.); float rm=abs(sq.x)+abs(sq.y); float tw=mix(step(mix(.74,.87,uFlat),abs(sq.y)),step(.93,rm)*step(.1,abs(sq.x))*step(abs(sq.x),.7),uFly),tc=step(mix(.8,.87,uFlat),sq.x)*step(sq.x,.94),tb=step(.94,sq.x),tl=step(sq.x,-.87); pc=mix(pc,uTip,max(tw,tl)*mix(1.,.8,uFlat)); pc=mix(pc,uCrown,tc); pc=mix(pc,vec3(.93,.62,.2),tb); float ln=1.-smoothstep(.4,1.5,ed),sh=1.-smoothstep(1.,9.,ed); pc*=(.9+fb*.2)*(1.-sh*.16*(1.-uFlat*.6)); diffuseColor.rgb=mix(pc,pc*mix(.6,.76,uFlat),ln*.8)*mix(1.,.9,uFlat);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(uGlow+uShine*pow(clamp(dot(normalize(vNormal),normalize(vec3(-.3,.75,.6))),0.,1.),6.));'); };
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; const under = new THREE.Mesh(this.geo, this.under); under.frustumCulled = false; under.position.set(0.09, -0.2, -0.3); under.scale.setScalar(1.03); under.renderOrder = 59; this.root.add(under, this.mesh); this.wear('ivory', 'plain');
  }
  wear(paper: string, print: string) { const p = PAPERS[paper] ?? PAPERS.ivory; this.u.uC.value.copy(col(p.c)); this.u.uBack.value.copy(col(p.back)); this.u.uInk.value.copy(col(p.ink)); this.u.uShine.value = p.shine ?? 0; this.u.uTip.value.copy(col(p.tip)); if (print !== this.print) { this.print = print; this.u.uPrint.value?.dispose(); this.u.uPrint.value = printTile(print); } }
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
  dispose() { this.u.uPrint.value?.dispose(); }
}
