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
  /** Same as add, with a ready quaternion. */
  addQ(c: THREE.Color, x: number, y: number, z: number, q: THREE.Quaternion, sx: number, sy = sx, sz = sx) { if (this.n >= this.max) return; this.mesh.setMatrixAt(this.n, _m.compose(_p.set(x, y, z), q, _s.set(sx, sy, sz))); this.mesh.setColorAt(this.n, c); this.n++; }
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
    vertexShader: 'attribute float seed; uniform float t,size,sway,px; uniform vec3 box,mid,vel; varying float s; void main(){ s=seed; vec3 q=fract(position+vel*t*(.6+seed*.8)/box)-.5; q*=box; q.x+=sin(t*(.5+seed)+seed*40.)*sway; q.z+=cos(t*(.4+seed)+seed*70.)*sway; vec4 v=modelViewMatrix*vec4(q+mid,1.); gl_Position=projectionMatrix*v; gl_PointSize=size*(.6+seed*.8)*px/(projectionMatrix[3][3]>.5?1.:-v.z); }',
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

/** Builds one mesh out of coloured primitives, so a whole character or prop is a single draw call. */
export class Model {
  private parts: THREE.BufferGeometry[] = [];
  put(g: THREE.BufferGeometry, c: string | THREE.Color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, dark = 0) {
    let q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(place(x, y, z, sx, sy, sz, rx, ry, rz)); const n = q.attributes.position.count, a = new Float32Array(n * 3), k = typeof c === 'string' ? col(c) : c, P = q.attributes.position; q.computeBoundingBox(); const b = q.boundingBox!, h = Math.max(1e-3, b.max.y - b.min.y);
    for (let i = 0; i < n; i++) { const s = 1 - dark * (1 - (P.getY(i) - b.min.y) / h); a[i * 3] = k.r * s; a[i * 3 + 1] = k.g * s; a[i * 3 + 2] = k.b * s; }
    for (const name of Object.keys(q.attributes)) if (name !== 'position' && name !== 'normal') q.deleteAttribute(name); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.parts.push(q); g.dispose(); return this;
  }
  /** y is the underside. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry = 0, rx = 0, rz = 0, dark = 0) { return this.put(new THREE.BoxGeometry(1, 1, 1), c, x, y + h / 2, z, w, h, d, rx, ry, rz, dark); }
  soft(x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0.1, ry = 0, rx = 0, rz = 0) { return this.put(rounded(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y + h / 2, z, 1, 1, 1, rx, ry, rz); }
  ball(x: number, y: number, z: number, r: number, c: string, sy = 1, sz = 1, seg = 14, rx = 0, ry = 0, rz = 0, dark = 0) { return this.put(new THREE.SphereGeometry(1, seg, Math.max(6, (seg * 0.7) | 0)), c, x, y, z, r, r * sy, r * sz, rx, ry, rz, dark); }
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, c: string, seg = 10, rx = 0, ry = 0, rz = 0, dark = 0) { return this.put(new THREE.CylinderGeometry(r1, r0, h, seg), c, x, y + h / 2, z, 1, 1, 1, rx, ry, rz, dark); }
  cone(x: number, y: number, z: number, r: number, h: number, c: string, seg = 8, rx = 0, ry = 0, rz = 0, dark = 0) { return this.put(new THREE.ConeGeometry(r, h, seg), c, x, y + h / 2, z, 1, 1, 1, rx, ry, rz, dark); }
  /** Triangular roof running along z. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry = 0) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.put(g, c, x, y, z, 1, 1, 1, 0, ry, 0); }
  geo() { const g = merge(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = []; return g; }
  mesh(o: { rough?: number; metal?: number; glow?: number; flat?: boolean; opacity?: number; shadow?: boolean } = {}) { const m = new THREE.Mesh(this.geo(), paintMat(o)); m.castShadow = m.receiveShadow = o.shadow ?? true; return m; }
}
export const paintMat = (o: { rough?: number; metal?: number; glow?: number; flat?: boolean; opacity?: number } = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.72, metalness: o.metal ?? 0, flatShading: o.flat ?? false, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1 });
export const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

/** A sky that can change colour every frame: three bands, a sun or moon with a halo, and stars. */
export class Sky {
  readonly u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0.3, 0.3, -1) }, sunC: { value: new THREE.Color() }, size: { value: 0.03 }, stars: { value: 0 }, t: { value: 0 }, aurora: { value: 0 }, line: { value: 0 } };
  readonly mesh: THREE.Mesh;
  constructor(scene: THREE.Scene, r = 170) {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 top,mid,low,sun,sunC; uniform float size,stars,t,aurora,line; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); } float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(vec3(i)),h(vec3(i+1.)),f); }
      void main(){ vec3 q=normalize(d); float y=q.y-line; vec3 c=mix(low,mid,smoothstep(-.12,.16,y)); c=mix(c,top,smoothstep(.12,.62,y)); float a=distance(q,normalize(sun)); c+=sunC*(exp(-a*7.)*.38+exp(-a*2.4)*.16); c=mix(c,sunC*1.25,smoothstep(size,size*.86,a));
      if(stars>0.){ vec3 g=floor(q*90.); float k=h(g); vec3 f=fract(q*90.)-.5; c+=stars*step(.985,k)*smoothstep(.28,0.,length(f))*(.5+.5*sin(t*(1.+k*3.)+k*600.))*smoothstep(-.02,.2,y); }
      if(aurora>0.){ float x=atan(q.x,-q.z); for(int i=0;i<3;i++){ float fi=float(i); float b=.14+fi*.09+.07*sin(x*(2.1+fi*.6)+t*.13+fi*2.)+.05*n1(x*5.+t*.2+fi*9.); float e=y-b; float ray=.55+.45*n1(x*(34.+fi*9.)+t*.7); float band=smoothstep(-.012,.02,e)*exp(-e*(7.5-fi))*ray*(.55+.45*sin(x*1.7+t*.21+fi*1.4)); vec3 ac=mix(vec3(.12,1.,.55),vec3(.55,.25,1.),clamp(e*4.2,0.,1.)); c+=ac*max(0.,band)*aurora*.75; } }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.renderOrder = -10; this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  set(top: string, mid: string, low: string, sunC: string) { this.u.top.value.copy(col(top)); this.u.mid.value.copy(col(mid)); this.u.low.value.copy(col(low)); this.u.sunC.value.copy(col(sunC)); }
}
/** Colours and lights for one moment of the day. */
export interface Mood { top: string; mid: string; low: string; sunC: string; sun: [number, number, number]; size: number; stars: number; light: string; power: number; fill: string; ground: string; fillK: number; fog: string }
/** Blends a sky, a key light, a fill light and the haze between two moods. */
export function mood(sky: Sky, key: THREE.DirectionalLight, fill: THREE.HemisphereLight, fog: THREE.Fog | null, a: Mood, b: Mood, k: number) {
  const u = sky.u; u.top.value.copy(col(a.top)).lerp(col(b.top), k); u.mid.value.copy(col(a.mid)).lerp(col(b.mid), k); u.low.value.copy(col(a.low)).lerp(col(b.low), k); u.sunC.value.copy(col(a.sunC)).lerp(col(b.sunC), k); u.sun.value.set(...a.sun).lerp(_p.set(...b.sun), k); u.size.value = a.size + (b.size - a.size) * k; u.stars.value = a.stars + (b.stars - a.stars) * k;
  key.color.copy(col(a.light)).lerp(col(b.light), k); key.intensity = a.power + (b.power - a.power) * k; fill.color.copy(col(a.fill)).lerp(col(b.fill), k); fill.groundColor.copy(col(a.ground)).lerp(col(b.ground), k); fill.intensity = a.fillK + (b.fillK - a.fillK) * k; fog?.color.copy(col(a.fog)).lerp(col(b.fog), k);
}
/** Water with moving glints. */
export function water(w: number, d: number, deep: string, shine: string, scale = 1) {
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, a: { value: col(deep).clone() }, b: { value: col(shine).clone() }, s: { value: scale }, off: { value: 0 } }]), vertexShader: '#include <fog_pars_vertex>\n varying vec2 v; void main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.); v=(modelMatrix*vec4(position,1.)).xz; gl_Position=projectionMatrix*mvPosition; \n#include <fog_vertex>\n}', fragmentShader: '#include <fog_pars_fragment>\n uniform vec3 a,b; uniform float t,s,off; varying vec2 v; void main(){ vec2 p=vec2(v.x+off,v.y)*s; float n=sin(p.x*1.3+t*1.1+sin(p.y*2.1+t*.7)*1.6)*sin(p.y*3.4-t*.9+sin(p.x*.9)*1.3); float g=smoothstep(.55,.98,n); float w=.5+.5*sin(p.x*.35+p.y*.6+t*.3); gl_FragColor=vec4(mix(a,b,w*.28+g*.72),1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); return q;
}
/** Falling water: bright streaks running down a plane. */
export function falls(w: number, h: number) {
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, tint: { value: col('#e9ffff').clone() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; uniform vec3 tint; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ float a=n(vec2(u.x*${(w * 4).toFixed(1)},u.y*${(h * 0.5).toFixed(1)}+t*2.6)),b=n(vec2(u.x*${(w * 9).toFixed(1)},u.y*${(h * 0.9).toFixed(1)}+t*4.)); float k=a*.6+b*.5; float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x); gl_FragColor=vec4(tint*(.55+k*.6),(.55+k*.45)*e*smoothstep(0.,.05,u.y)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
export const setT = (m: THREE.Mesh, t: number) => { (m.material as THREE.ShaderMaterial).uniforms.t.value = t; };
