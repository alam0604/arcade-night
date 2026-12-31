import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mulberry } from '../engine/base';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const place = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, out = new THREE.Matrix4()) => out.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

const colors = new Map<string, THREE.Color>();
/** Parses CSS colours, including the space-separated hsl() that THREE.Color does not read. */
export function col(c: string): THREE.Color {
  let k = colors.get(c);
  if (!k) { const m = /^hsl\(([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%\)$/.exec(c); k = m ? new THREE.Color().setHSL((+m[1] % 360) / 360, +m[2] / 100, +m[3] / 100, THREE.SRGBColorSpace) : new THREE.Color(c); colors.set(c, k); }
  return k;
}
export const hot = (c: string, k: number) => col(c).clone().multiplyScalar(k);

/** Collects boxes and bakes them into two draw calls: one lit, one glowing. */
export class Boxes {
  private solid: [THREE.Matrix4, THREE.Color][] = []; private glow: [THREE.Matrix4, THREE.Color][] = [];
  /** y is the underside, which makes stacking easy to write. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry = 0, rx = 0, rz = 0) { this.solid.push([place(x, y + h / 2, z, w, h, d, rx, ry, rz), col(c)]); return this; }
  lit(x: number, y: number, z: number, w: number, h: number, d: number, c: string, k = 2, ry = 0, rz = 0) { this.glow.push([place(x, y + h / 2, z, w, h, d, 0, ry, rz), hot(c, k)]); return this; }
  bake(parent: THREE.Object3D, o: { rough?: number; metal?: number; shadow?: boolean; geo?: THREE.BufferGeometry; env?: number } = {}) {
    const geo = o.geo ?? new THREE.BoxGeometry(1, 1, 1), out: THREE.InstancedMesh[] = [];
    if (this.solid.length) { const m = instanced(geo, new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.75, metalness: o.metal ?? 0.05, envMapIntensity: o.env ?? 1 }), this.solid); m.castShadow = m.receiveShadow = o.shadow ?? true; parent.add(m); out.push(m); }
    if (this.glow.length) { const m = instanced(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), this.glow); parent.add(m); out.push(m); }
    this.solid = []; this.glow = []; return out;
  }
}
export function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: [THREE.Matrix4, THREE.Color?][]) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  items.forEach(([mx, c], i) => { m.setMatrixAt(i, mx); if (c) m.setColorAt(i, c); }); m.count = items.length; m.computeBoundingSphere(); return m;
}
/** An instanced mesh rewritten every frame: begin(), add() for each thing, end(). */
export class Swarm {
  readonly mesh: THREE.InstancedMesh; private n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly max: number, parent: THREE.Object3D, shadow = false) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(c: THREE.Color, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { if (this.n >= this.max) return; this.mesh.setMatrixAt(this.n, place(x, y, z, sx, sy, sz, rx, ry, rz, _m)); this.mesh.setColorAt(this.n, c); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
}
/** Turns a pixel sprite into a puffed-up voxel model, thicker toward the middle. */
export function voxels(rows: readonly string[], main: string, light: string, unit: number, puff = 2) {
  const W = rows[0].length, H = rows.length, solid = (x: number, y: number) => rows[y]?.[x] !== undefined && rows[y][x] !== '.', parts: THREE.BufferGeometry[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!solid(x, y)) continue; let e = 0; while (e < puff && solid(x - e - 1, y) && solid(x + e + 1, y) && solid(x, y - e - 1) && solid(x, y + e + 1)) e++;
    const eye = rows[y][x] === 'o', g = new THREE.BoxGeometry(unit * 0.97, unit * 0.97, unit * (1.6 + e * 1.7 + (eye ? 0.7 : 0))); g.translate((x - (W - 1) / 2) * unit, ((H - 1) / 2 - y) * unit, 0);
    const c = eye ? hot(light, 1.5) : col(main), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const sh = eye ? 1 : 0.8 + 0.2 * Math.sin(x * 2.1 + y); a[i * 3] = c.r * sh; a[i * 3 + 1] = c.g * sh; a[i * 3 + 2] = c.b * sh; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
  }
  const out = mergeGeometries(parts)!; parts.forEach((g) => g.dispose()); return out;
}
export const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
export const rounded = (w: number, h: number, d: number, r = 0.1, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
export const gradient = (stops: [number, string][]) => canvasTex(4, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, s]) => g.addColorStop(p, s)); c.fillStyle = g; c.fillRect(0, 0, 4, 512); });

/** Many drifting points or streaks, moved on the graphics card. */
export function drift(n: number, box: [number, number, number], center: [number, number, number], o: { color: string; k?: number; size: number; vel: [number, number, number]; sway?: number; round?: boolean; blink?: number; seed?: number }) {
  const r = mulberry(o.seed ?? 5), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: o.blink ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { t: { value: 0 }, box: { value: new THREE.Vector3(...box) }, mid: { value: new THREE.Vector3(...center) }, vel: { value: new THREE.Vector3(...o.vel) }, c: { value: hot(o.color, o.k ?? 1) }, size: { value: o.size }, sway: { value: o.sway ?? 0 }, blink: { value: o.blink ?? 0 }, px: { value: 800 }, a: { value: 1 } },
    vertexShader: 'attribute float seed; uniform float t,size,sway,px; uniform vec3 box,mid,vel; varying float s; void main(){ s=seed; vec3 q=fract(position+vel*t*(.6+seed*.8)/box)-.5; q*=box; q.x+=sin(t*(.5+seed)+seed*40.)*sway; q.z+=cos(t*(.4+seed)+seed*70.)*sway; vec4 v=modelViewMatrix*vec4(q+mid,1.); gl_Position=projectionMatrix*v; gl_PointSize=size*(.6+seed*.8)*px/-v.z; }',
    fragmentShader: `uniform vec3 c; uniform float t,blink,a; varying float s; void main(){ vec2 u=gl_PointCoord-.5; float d=${o.round === false ? 'max(abs(u.x),abs(u.y))' : 'length(u)'}; if(d>.5) discard; float k=blink>0. ? smoothstep(.5,0.,d)*(.35+.65*pow(.5+.5*sin(t*blink*(1.+s)+s*60.),2.)) : 1.; gl_FragColor=vec4(c*(.8+s*.3),k*a); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.onBeforeRender = (_r, _s, cam) => { m.uniforms.px.value = (_r.domElement.height / 2) * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5]; }; return pts;
}
/** Falling streaks for rain: each is a short line, moved on the graphics card. */
export function streaks(n: number, box: [number, number, number], mid: [number, number, number], vel: [number, number, number], color: string, a: number) {
  const r = mulberry(9), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = [r(), r(), r()]; for (let k = 0; k < 2; k++) { p.set(q, i * 6 + k * 3); e[i * 2 + k] = k; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, box: { value: new THREE.Vector3(...box) }, mid: { value: new THREE.Vector3(...mid) }, vel: { value: new THREE.Vector3(...vel) }, c: { value: col(color) }, a: { value: a } }, vertexShader: 'attribute float end; uniform float t; uniform vec3 box,mid,vel; varying float k; void main(){ k=end; vec3 q=(fract(position+vel*t/box)-.5)*box+mid-vel*end*.028; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }', fragmentShader: 'uniform vec3 c; uniform float a; varying float k; void main(){ gl_FragColor=vec4(c,a*(1.-k)); }' });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; return l;
}
export const tick = (p: THREE.Points | THREE.LineSegments, t: number) => { (p.material as THREE.ShaderMaterial).uniforms.t.value = t; };
