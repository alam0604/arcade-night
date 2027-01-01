import * as THREE from 'three';
import { merge, place, col } from '../kit';

type C = string | THREE.Color;
/** Gathers coloured low-poly parts into one mesh. Each part remembers where it is rooted, so it can grow out of the ground, and how much it sways. */
export class Kit {
  private parts: THREE.BufferGeometry[] = []; private r: [number, number, number, number] = [0, 0, 0, 0]; sway = 0;
  /** Everything added next grows from here. wait delays it, 0 to 1. */
  at(x: number, y: number, z: number, wait = 0, sway = 0) { this.r = [x, y, z, wait]; this.sway = sway; return this; }
  get empty() { return !this.parts.length; } get tris() { return this.parts.reduce((n, p) => n + p.attributes.position.count / 3, 0); }
  /** c is the colour at the foot and c2 at the top. */
  put(g: THREE.BufferGeometry, c: C, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, c2?: C) {
    const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(place(x, y, z, sx, sy, sz, rx, ry, rz)); const P = q.attributes.position, n = P.count, a = new Float32Array(n * 3), R = new Float32Array(n * 4), S = new Float32Array(n), A = typeof c === 'string' ? col(c) : c, B = c2 === undefined ? A : typeof c2 === 'string' ? col(c2) : c2; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P.getY(i)); hi = Math.max(hi, P.getY(i)); } const h = Math.max(1e-4, hi - lo);
    for (let i = 0; i < n; i++) { const k = (P.getY(i) - lo) / h; a[i * 3] = A.r + (B.r - A.r) * k; a[i * 3 + 1] = A.g + (B.g - A.g) * k; a[i * 3 + 2] = A.b + (B.b - A.b) * k; R.set(this.r, i * 4); S[i] = this.sway; }
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('aRoot', new THREE.BufferAttribute(R, 4)); q.setAttribute('aSway', new THREE.BufferAttribute(S, 1)); this.parts.push(q); g.dispose(); return this;
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: C, ry = 0, rx = 0, rz = 0, c2?: C) { return this.put(new THREE.BoxGeometry(1, 1, 1), c, x, y + h / 2, z, w, h, d, rx, ry, rz, c2); }
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, c: C, n = 7, rx = 0, rz = 0, c2?: C) { return this.put(new THREE.CylinderGeometry(r1, r0, h, n), c, x, y + h / 2, z, 1, 1, 1, rx, 0.3, rz, c2); }
  cone(x: number, y: number, z: number, r: number, h: number, c: C, n = 7, rx = 0, ry = 0, rz = 0, c2?: C) { return this.put(new THREE.ConeGeometry(r, h, n), c, x, y + h / 2, z, 1, 1, 1, rx, ry, rz, c2); }
  /** A rounded lump with flat faces. */
  lump(x: number, y: number, z: number, r: number, c: C, c2?: C, sy = 1, d = 1, ry = 0, sz = 1) { return this.put(new THREE.IcosahedronGeometry(1, d), c, x, y, z, r, r * sy, r * sz, 0, ry, 0, c2); }
  ball(x: number, y: number, z: number, r: number, c: C, c2?: C, sy = 1, sz = 1, seg = 12, rx = 0, ry = 0, rz = 0) { return this.put(new THREE.SphereGeometry(1, seg, Math.max(5, (seg * 0.65) | 0)), c, x, y, z, r, r * sy, r * sz, rx, ry, rz, c2); }
  /** A tapering tube through points: horns, roots, stems. */
  horn(pts: [number, number, number][], r0: number, r1: number, c: C, c2?: C, n = 10, rad = 6, twist = 0) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), P: number[] = [], I: number[] = [], U: number[] = []; const N = new THREE.Vector3(0.3, 0.2, 1).normalize(), t = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), A = typeof c === 'string' ? col(c) : c, B = c2 === undefined ? A : typeof c2 === 'string' ? col(c2) : c2;
    for (let i = 0; i <= n; i++) { const u = i / n, o = cv.getPoint(u); cv.getTangent(u, t); b.crossVectors(t, N).normalize(); N.crossVectors(b, t).normalize(); const r = r0 + (r1 - r0) * u; for (let k = 0; k < rad; k++) { const a = (k / rad) * Math.PI * 2 + twist * u, w = r * (twist ? 1 + 0.22 * Math.cos(a * 3 - twist * u * 2) : 1); q.copy(o).addScaledVector(N, Math.cos(a) * w).addScaledVector(b, Math.sin(a) * w); P.push(q.x, q.y, q.z); U.push(u); if (i < n) { const a0 = i * rad + k, a1 = i * rad + ((k + 1) % rad); I.push(a0, a1, a0 + rad, a1, a1 + rad, a0 + rad); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uu', new THREE.Float32BufferAttribute(U, 1)); g.setIndex(I); g.computeVertexNormals(); const f = g.toNonIndexed(), uu = f.attributes.uu, m = uu.count, cc = new Float32Array(m * 3), R = new Float32Array(m * 4), S = new Float32Array(m).fill(this.sway); for (let i = 0; i < m; i++) { const k = uu.getX(i); cc[i * 3] = A.r + (B.r - A.r) * k; cc[i * 3 + 1] = A.g + (B.g - A.g) * k; cc[i * 3 + 2] = A.b + (B.b - A.b) * k; R.set(this.r, i * 4); } f.deleteAttribute('uu'); f.setAttribute('color', new THREE.BufferAttribute(cc, 3)); f.setAttribute('aRoot', new THREE.BufferAttribute(R, 4)); f.setAttribute('aSway', new THREE.BufferAttribute(S, 1)); this.parts.push(f); g.dispose(); return this;
  }
  /** A petal or leaf: long, pointed, gently cupped. It starts at the point and reaches along a, rising by e. */
  petal(x: number, y: number, z: number, l: number, w: number, a: number, e: number, c: C, c2?: C, cup = 0.25) { const g = new THREE.BufferGeometry(), v = (u: number, s: number) => [s * w * Math.sin(Math.PI * Math.pow(u, 0.75)) * 0.5, Math.abs(s) * cup * w * Math.sin(Math.PI * u) + u * u * l * 0.12, u * l], P: number[] = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const A = v(i / 4, 0), B = v((i + 1) / 4, 0), D = v(i / 4, s), E = v((i + 1) / 4, s); if (s < 0) P.push(...A, ...B, ...E, ...A, ...E, ...D); else P.push(...A, ...E, ...B, ...A, ...D, ...E); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.put(g, c, x, y, z, 1, 1, 1, -e, a, 0, c2); }
  geo() { if (!this.parts.length) this.put(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), '#000'); const g = merge(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = []; return g; }
}
export const JU = { t: { value: 0 } };
const GROW = 'attribute vec4 aRoot; attribute float aSway; uniform float uRise,uT; vec3 grow(vec3 p){ float k=clamp(uRise*1.7-aRoot.w*.7,0.,1.); float e=k>=1.?1.:1.-pow(1.-k,3.)*cos(k*7.); vec3 d=p-aRoot.xyz; d*=vec3(mix(.3,1.,k),e,mix(.3,1.,k)); d.x+=sin(uT*1.15+aRoot.x*1.7+d.y*.5)*aSway*max(d.y,0.)*.035; d.z+=cos(uT*.9+aRoot.z*1.3)*aSway*max(d.y,0.)*.02; return k<=0.?aRoot.xyz:aRoot.xyz+d; }\n';
/** Painted surfaces that can grow and sway. rise is shared with the shadow. */
export function decoMat(rise: { value: number }, glow = false, lamp?: { value: number }) {
  const m = glow ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uRise = rise; s.uniforms.uT = JU.t; if (lamp) s.uniforms.uLamp = lamp; s.vertexShader = GROW + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=grow(transformed);'); if (glow) s.fragmentShader = 'uniform float uLamp;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=uLamp;'); }; m.customProgramCacheKey = () => `jdeco${glow ? 1 : 0}`; return m;
}
export function decoDepth(rise: { value: number }) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uRise = rise; s.uniforms.uT = JU.t; s.vertexShader = GROW + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=grow(transformed);'); }; return m; }
