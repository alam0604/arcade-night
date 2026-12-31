import * as THREE from 'three';
import { SPRITES, type SpriteName } from '../games/sprites';
import { mulberry } from '../engine/base';
import { Boxes, Swarm, canvasTex, col, drift, gradient, hot, streaks, instanced, place, rounded, tick, voxels } from './kit';
import { World } from './world';

const CY = '#29e6ff', PK = '#ff3d8f', VI = '#8a5cff', RD = '#ff2f4e';
const FOE: Record<string, [string, string]> = { mask: ['#ff2f62', '#ffe9d0'], moth: ['#9a5cff', '#f0e2ff'], kasa: ['#2f86ff', '#d8f4ff'], lantern: ['#ff8a2b', '#fff0b0'] };
const DROP: Record<string, string> = { W: '#ff3d9a', R: '#ffd23d', S: '#3df0ff', N: '#b48cff' };

/** A voxel city block on dark water, under Mount Fuji. */
export default class Tokyo extends World {
  flat = false; view: [number, number, number] = [0, -0.035, 1];
  menu = { pos: [30, 19, 34] as [number, number, number], look: [0, 5, -15] as [number, number, number] };
  intro = { pos: [-46, 34, 52] as [number, number, number], look: [0, 12, -40] as [number, number, number] };
  bloom = 0.3; exposure = 1; party = ['#ff2f62', '#29e6ff', '#ffd23d', '#ffffff', '#ff9ecb'];
  private foes = new Map<string, Swarm>(); private ship = new THREE.Group(); private jets!: THREE.Mesh[]; private bossM!: THREE.Mesh; private shield!: THREE.Mesh; private bolts!: Swarm; private orbs!: Swarm; private drops = new Map<string, THREE.Mesh>();
  private veil!: THREE.Mesh; private rain!: THREE.LineSegments; private petals!: THREE.Points; private cars!: Swarm; private train = new THREE.Group(); private holo!: THREE.Mesh; private water!: THREE.ShaderMaterial; private lamps!: Swarm; private px = 270; private bank = 0; private flash!: THREE.PointLight; private white = new THREE.Color(1, 1, 1); private hit = new THREE.Color(5, 5, 5);

  protected build() {
    const s = this.scene, r = mulberry(11); this.field.position.set(0, 16.5, 0);
    s.background = gradient([[0, '#170a3e'], [0.42, '#3a1470'], [0.62, '#7a2380'], [0.7, '#c23a78'], [0.76, '#38206e'], [1, '#050a2a']]); s.fog = new THREE.Fog('#2a1260', 75, 210);
    this.env((e) => { this.panel(e, '#3a1f8a', 1.2, [0, 0, -9], [22, 18, 0.1]); this.panel(e, CY, 5, [-8, 1, 0], [0.1, 6, 3]); this.panel(e, PK, 5, [8, 1, 0], [0.1, 6, 3]); this.panel(e, '#101a5a', 1.5, [0, 8, 0], [20, 0.1, 20]); }, 0.8);
    s.add(new THREE.HemisphereLight(col('#7d6bff'), col('#0a1030'), 1.5)); this.sun('#b9a8ff', 1.7, [-22, 40, 26], 27, [0, 0, -14]);
    const glowL = new THREE.PointLight(col(CY), 160, 34, 1.7); glowL.position.set(-3, 5, -6); s.add(glowL); const pk = new THREE.PointLight(col(PK), 200, 30, 1.7); pk.position.set(3, 9, -10); s.add(pk);

    const city = new THREE.Group(), B = new Boxes(); city.position.z = -17;
    // Floating slab: soil, grass lip, asphalt, lane marks
    for (const [x, z, w, d] of [[0, 0, 38, 20], [-13, 7, 14, 10], [12, 6, 17, 11]]) { B.box(x, -2.6, z, w, 1.5, d, '#4a2415').box(x, -3.4, z, w * 0.86, 0.9, d * 0.8, '#2c140e').box(x, -1.1, z, w + 0.3, 0.55, d + 0.3, '#2f7a3a').box(x, -0.6, z, w - 0.8, 0.5, d - 0.8, '#15172a'); }
    for (let i = -17; i < 18; i += 1.6) B.lit(i, -0.08, 9.4 - Math.max(0, 1) * 1.6, 0.8, 0.02, 0.12, '#ffd98a', 0.8);
    for (let i = 0; i < 90; i++) { const x = -18 + r() * 36, e = r() < 0.5 ? 9.9 : -9.6; B.box(x, -0.6, e, 0.16, 0.2 + r() * 0.35, 0.16, r() < 0.3 ? '#57b04f' : '#2f8a42'); }

    const tower = (x: number, z: number, w: number, d: number, h: number, o: { c?: string; strip?: string; band?: boolean; step?: boolean; seed: number }) => {
      const q = mulberry(o.seed), c = o.c ?? '#12131f', st = o.strip ?? CY, f = z + d / 2, y0 = -0.1;
      B.box(x, y0, z, w, h, d, c); if (o.step) B.box(x, y0 + h, z, w * 0.72, h * 0.22, d * 0.72, '#1c1b30').lit(x, y0 + h * 1.22, z, w * 0.74, 0.16, d * 0.74, st, 1.5);
      B.box(x, y0 + h, z, w + 0.35, 0.3, d + 0.35, '#3a3558'); B.lit(x, y0 + h - 0.45, z, w + 0.12, 0.16, d + 0.12, st, 2.2);
      for (const sx of [-1, 1]) B.lit(x + sx * (w / 2 + 0.02), y0, f + 0.02, 0.2, h - 0.4, 0.2, sx > 0 ? st : '#c9b8ff', sx > 0 ? 2.4 : 0.8);
      const nx = Math.max(2, Math.floor(w / 0.85)), ny = Math.floor((h - 1.4) / 0.95);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const on = q(), wx = x + ((i + 0.5) / nx - 0.5) * (w - 0.8), wy = y0 + 0.7 + j * 0.95; if (on < 0.5) B.lit(wx, wy, f + 0.03, 0.46, 0.56, 0.06, on < 0.09 ? '#ffc978' : on < 0.16 ? PK : on < 0.3 ? '#57d9f0' : '#1c6f96', on < 0.16 ? 1 : on < 0.3 ? 0.75 : 0.35); else B.box(wx, wy, f + 0.02, 0.46, 0.56, 0.05, '#1d2740'); if (i === 0) B.box(x, wy - 0.24, f + 0.06, w - 0.5, 0.1, 0.22, '#2a2846'); }
      for (let j = 0; j < Math.floor(h / 1.3); j++) for (let i = 0; i < 2; i++) if (q() < 0.55) B.lit(x + w / 2 + 0.03, y0 + 0.8 + j * 1.3, z + (i - 0.5) * d * 0.5, 0.06, 0.6, d * 0.24, q() < 0.25 ? '#ffc978' : '#1f6f9a', 0.5);
      for (let i = 0; i < 5; i++) B.box(x + (q() - 0.5) * w * 0.7, y0 + h + 0.3, z + (q() - 0.5) * d * 0.7, 0.3 + q(), 0.2 + q() * 0.6, 0.3 + q() * 0.8, ['#7d63d8', '#c5b8ee', '#4a4078'][(q() * 3) | 0]);
      const pz = z + (q() - 0.3) * d * 0.4; B.box(x + w / 2 + 0.16, y0 + h * 0.45, pz, 0.16, h * 0.55, 0.16, '#6b54c8').box(x + w / 2 + 0.16, y0 + h * 0.45, pz + 0.35, 0.16, h * 0.55, 0.16, '#8a74e6').box(x + w / 2 + 0.2, y0 + h * 0.6, pz + 0.17, 0.34, 0.2, 0.7, '#d5ccf5');
    };
    tower(-14.6, -3.5, 5.6, 6, 11, { seed: 3, step: true }); tower(-8.2, -5.8, 5, 5, 15.5, { seed: 4, c: '#17152a' }); tower(8.2, -6, 5.4, 5, 13.6, { seed: 8, strip: VI, step: true }); tower(14.8, -3, 5, 6.4, 9.6, { seed: 9 });
    tower(-15.6, 5.8, 5.4, 4.6, 5.4, { seed: 5, strip: PK }); tower(15, 5.4, 5, 4.6, 5, { seed: 6, strip: CY, c: '#181433' }); tower(1.8, -7.2, 4.4, 3.6, 10.4, { seed: 12, strip: PK, c: '#141227' });
    // Sky bridge between the two tallest towers
    B.box(-3, 7.4, -7.4, 5.8, 1.6, 1.6, '#1a1930').lit(-3, 7.7, -6.56, 5.6, 0.9, 0.06, '#2ab6da', 0.9).lit(-3, 9.05, -7.4, 5.9, 0.12, 1.7, CY, 2); for (let i = 0; i < 6; i++) B.box(-5.6 + i * 1.05, 7.4, -6.5, 0.16, 1.6, 0.18, '#4a4078');
    // Pagoda with lit eaves
    for (let i = 0; i < 5; i++) { const y = -0.1 + i * 1.75, w = 4.4 - i * 0.55; B.box(8.8, y, 4.4, w * 0.62, 1.4, w * 0.62, '#5a1626').box(8.8, y + 1.3, 4.4, w, 0.2, w, '#231a38').box(8.8, y + 1.5, 4.4, w * 0.8, 0.18, w * 0.8, '#33264f').lit(8.8, y + 1.22, 4.4, w + 0.06, 0.09, w + 0.06, '#ff8a3d', 1.6); for (const sx of [-1, 1]) { B.box(8.8 + sx * w * 0.5, y + 1.42, 4.4 + w * 0.5, 0.34, 0.26, 0.34, '#33264f'); B.lit(8.8 + sx * w * 0.16, y + 0.35, 4.4 + w * 0.315, w * 0.17, 0.65, 0.05, '#ffcf82', 1.5); } } B.box(8.8, 8.6, 4.4, 0.18, 2, 0.18, '#d9a441').lit(8.8, 10.5, 4.4, 0.3, 0.3, 0.3, '#ffd98a', 2);
    // Low market halls with glowing canopies
    B.box(-6.6, -0.1, 5.6, 7.4, 1.5, 3, '#141526').box(-6.6, 1.4, 5.6, 7.8, 0.22, 3.4, '#bfb3e6').lit(-6.6, 0.1, 7.14, 7, 0.95, 0.06, '#24c4e6', 1.2).lit(-6.6, 1.3, 5.6, 7.9, 0.1, 3.5, CY, 2); for (let i = 0; i < 8; i++) B.box(-9.7 + i * 0.9, 1.62, 5.6, 0.34, 0.24, 2.4, '#6b54c8'); for (let i = 0; i < 9; i++) B.box(-10 + i * 0.85, -0.1, 7.2, 0.1, 1.3, 0.12, '#2a2846');
    B.box(2.6, -0.1, 6.4, 4.8, 1.2, 2.4, '#141526').box(2.6, 1.1, 6.4, 5.1, 0.2, 2.7, '#8a7bd0').lit(2.6, 0.1, 7.63, 4.4, 0.8, 0.06, '#ff9a4d', 1.3).lit(2.6, 1, 6.4, 5.2, 0.1, 2.8, PK, 2);
    // Torii standing in the water
    for (const sx of [-1, 1]) B.box(-0.4 + sx * 2.3, -3.6, 14.4, 0.5, 6, 0.5, '#d42a2f').box(-0.4 + sx * 2.3, -3.6, 14.4, 0.7, 0.9, 0.7, '#221321'); B.box(-0.4, 1.2, 14.4, 5.6, 0.42, 0.42, '#d42a2f').box(-0.4, 2.35, 14.4, 7, 0.36, 0.62, '#e2383a').box(-0.4, 2.7, 14.4, 7.5, 0.22, 0.8, '#1c1420').box(-0.4, 1.6, 14.4, 0.6, 0.8, 0.3, '#d9a441');
    // Cherry tree
    const tr = (x: number, y: number, z: number, w: number) => B.box(x, y, z, w, 0.36, w, r() < 0.5 ? '#5a2f1c' : '#6e3b22', r());
    for (let i = 0; i < 26; i++) { const k = i / 26, w = 1.9 * (1 - k * 0.55) + (i < 4 ? (4 - i) * 0.5 : 0); tr(Math.sin(k * 3) * 0.7 - 0.6, -0.1 + i * 0.26, 0.6 + Math.cos(k * 4) * 0.3, w); }
    const petal: [THREE.Matrix4, THREE.Color][] = [], tips: [number, number, number, number][] = [[-4.4, 6.9, 1.6, 1.8], [-2, 8.6, 0.2, 2.1], [1, 8.9, 0.8, 1.9], [3.2, 7.3, 1.4, 1.8], [-3.4, 4.9, 2.6, 1.3], [2.2, 5.3, 2.6, 1.4], [-0.6, 7.4, 2.4, 1.6], [0.4, 9.4, -1.2, 1.7], [-3.6, 8.1, -1.6, 1.6]];
    for (const [x, y, z, R] of tips) { for (let i = 0; i < 14; i++) { const k = i / 14; tr(-0.4 + (x + 0.4) * k, 4.6 + (y - 4.8) * k + Math.sin(k * 3) * 0.3, 0.6 + (z - 0.6) * k, 0.65 * (1 - k * 0.5)); } const n = Math.round(150 * R * (0.5 + this.dense * 0.5)) / 1.6; for (let i = 0; i < n; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1), q = R * Math.cbrt(0.35 + r() * 0.65), sz = 0.26 + r() * 0.2; petal.push([place(x + Math.sin(b) * Math.cos(a) * q * 1.25, y + Math.cos(b) * q * 0.72, z + Math.sin(b) * Math.sin(a) * q, sz, sz, sz, r(), r(), r()), r() < 0.12 ? hot('#ffe3ee', 1.15) : col(['#ff8fb8', '#f56a9e', '#d94f86', '#ffb3cf'][(r() * 4) | 0])]); } }
    const pm = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: col('#ff5a96'), emissiveIntensity: 0.1 }), petal); pm.castShadow = true; city.add(pm);
    const baked = B.bake(city, { rough: 0.42, metal: 0.25, env: 1.1 });

    // Signs. Real words: play, night market, cherry, ramen, game, cafe.
    const words = ['遊', '夜市', '桜', 'ラーメン', 'ゲーム', '喫茶'], sg: [number, number, number, number, number, string, number][] = [[-11.2, 7.2, -0.2, 1.1, 3.4, VI, 1], [-5.1, 10.6, -3, 1.2, 3.6, PK, 4], [11.4, 7.4, -3.2, 1.2, 4, CY, 3], [17.6, 5, 0.6, 1, 2.6, RD, 5], [-12.4, 3, 8.3, 1, 2.4, '#ff8a3d', 2], [2.2, 7.6, -5.1, 1.9, 1.9, PK, 0]];
    for (const [x, y, z, w, h, c, wi] of sg) { const tex = canvasTex(128, Math.round((128 * h) / w), (g) => { const H0 = g.canvas.height; g.fillStyle = '#140a24'; g.fillRect(0, 0, 128, H0); g.strokeStyle = c; g.lineWidth = 9; g.strokeRect(8, 8, 112, H0 - 16); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const cs = [...words[wi]], sz = Math.min(92, ((H0 - 40) / cs.length) * 0.92); g.font = `900 ${sz}px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif`; cs.forEach((q, i) => { g.save(); g.translate(64, 20 + ((i + 0.5) / cs.length) * (H0 - 40)); if (q === 'ー') g.rotate(Math.PI / 2); g.fillText(q, 0, 0); g.restore(); }); }); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) })); m.position.set(x, y, z); city.add(m); }
    // Hologram: a slowly turning ring of light with the word for play
    this.holo = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1.9, 40, 1, true), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.95, map: canvasTex(1024, 128, (g) => { g.fillStyle = 'rgba(41,230,255,.10)'; g.fillRect(0, 0, 1024, 128); g.fillStyle = CY; g.font = '900 84px "Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif'; g.textBaseline = 'middle'; g.fillText('東京  ARCADIA  遊ぶ  夜', 20, 66); for (let y = 0; y < 128; y += 4) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, 1024, 1.5); } }) })); this.holo.position.set(-8.2, 18.9, -5.8); city.add(this.holo);
    s.add(city);
    // Mirror image under the waterline, then the water over it
    if (this.stage.level !== 'low') { const mir = new THREE.Group(); mir.position.set(0, -6.4, -17); mir.scale.y = -1; for (const b of baked) { const m = new THREE.InstancedMesh(b.geometry, b.material, b.count); m.instanceMatrix = b.instanceMatrix; m.instanceColor = b.instanceColor; m.frustumCulled = false; mir.add(m); } s.add(mir); }
    this.water = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'uniform float t; varying vec3 w; void main(){ vec2 p=w.xz; float a=sin(p.x*.7+t*.8+sin(p.y*.9+t*.5)*1.6)+sin(p.y*1.3-t*.7+sin(p.x*.4)*2.); float l=smoothstep(1.72,1.96,a); float d=length(p-vec2(0.,-17.)); vec3 c=mix(vec3(.012,.03,.12),vec3(.10,.04,.24),smoothstep(20.,120.,d)); float g=exp(-pow((d-22.)/13.,2.)); c+=l*mix(vec3(.02,.4,.6),vec3(.55,.1,.4),.5+.5*sin(p.x*.13))*(.25+g); gl_FragColor=vec4(c,mix(.74,1.,smoothstep(26.,60.,d))); }' });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(420, 320), this.water); wm.rotation.x = -Math.PI / 2; wm.position.set(0, -3.2, -90); s.add(wm);
    // Fuji, built in terraces like everything else here, and the moon
    const F = new Boxes(); for (let i = 0; i < 34; i++) { const k = i / 34, w = 104 * Math.pow(1 - k, 1.45) + 9, snow = k > 0.62 + Math.sin(i * 2.1) * 0.02; if (snow) F.lit(-6, -3 + i * 1.02, -150, w, 1.05, w * 0.5, '#cdbdf5', 0.8); else F.box(-6, -3 + i * 1.02, -150, w, 1.05, w * 0.5, i % 2 ? '#3b2a78' : '#352570'); if (!snow && k > 0.5) for (let j = 0; j < 9; j++) if ((j * 7 + i) % 3) F.lit(-6 + (j - 4) * w * 0.105, -3 + i * 1.02, -150 + w * 0.25, w * 0.04, 1.06, 0.6, '#cdbdf5', 0.75); }
    for (let i = 0; i < 70; i++) { const h = 3 + r() * 9, x = -95 + i * 2.8; F.box(x, -3.2, -92 - r() * 12, 2.2 + r() * 1.4, h, 3, '#150f36'); if (r() < 0.75) F.lit(x, -2 + r() * h * 0.6, -90, 0.35, 0.5, 0.2, r() < 0.4 ? '#ffb86a' : CY, 1.3); } for (const m of F.bake(s, { shadow: false, rough: 1 })) (m.material as THREE.MeshStandardMaterial).fog = false;
    const moon = new THREE.Mesh(new THREE.CircleGeometry(8.5, 48), new THREE.MeshBasicMaterial({ color: hot('#ffe6d6', 0.95), fog: false })); moon.position.set(-66, 58, -170); s.add(moon);
    // String of lanterns, train, cars
    this.lamps = new Swarm(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), 22, s);
    const T = new Boxes(), rail = new Boxes(); for (let i = 0; i < 3; i++) { T.box(i * 3.3, 0, 0, 3.1, 1.1, 1, '#d8d2f2').box(i * 3.3, 1.1, 0, 3, 0.16, 0.9, '#6b54c8').lit(i * 3.3, 0.42, 0.51, 2.7, 0.36, 0.04, '#ffe3a1', 1.6).lit(i * 3.3, 0.14, 0.51, 3.1, 0.1, 0.05, RD, 1.8); } T.bake(this.train, { rough: 0.3, metal: 0.3 }); for (let i = -30; i <= 30; i += 5) rail.box(i, -3.4, -28, 0.5, 6.6, 0.5, '#241c4a'); rail.box(0, 3.1, -28, 130, 0.28, 1.5, '#3a2f6e').lit(0, 3.05, -27.2, 130, 0.08, 0.05, VI, 1.6).bake(s); s.add(this.train);
    this.cars = new Swarm(rounded(0.95, 0.42, 0.5, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.4 }), 10, s, true);
    this.rain = streaks(Math.round(900 * this.dense), [80, 50, 44], [0, 20, -10], [-4, -36, 0], '#9fc4ff', 0.34); this.petals = drift(Math.round(130 * this.dense), [46, 30, 26], [0, 12, -8], { color: '#ff9dc2', k: 0.95, size: 0.15, vel: [-1.4, -1.5, 0.3], sway: 1.2, round: false, seed: 3 }); s.add(this.rain, this.petals);

    // Darkens the city a little during play, so shots and ships always read
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, opacity: 0, map: gradient([[0, 'rgba(8,4,34,.25)'], [0.35, 'rgba(8,4,34,.5)'], [1, 'rgba(6,3,28,.9)']]) })); this.veil.position.set(0, 12, -2.4); s.add(this.veil);
    // Playfield models
    for (const k of ['mask', 'moth', 'kasa', 'lantern'] as SpriteName[]) for (let f = 0; f < 2; f++) this.foes.set(k + f, new Swarm(voxels(SPRITES[k][f], FOE[k][0], FOE[k][1], 0.145), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, emissive: 0xffffff, emissiveIntensity: 0, envMapIntensity: 1.2 }), 40, this.field));
    for (const [k, m] of this.foes) { const mt = m.mesh.material as THREE.MeshStandardMaterial; mt.emissive = col(FOE[k.slice(0, -1)][0]); mt.emissiveIntensity = 0.5; }
    this.bossM = new THREE.Mesh(voxels(SPRITES.boss[0], '#ff2f62', '#ffe2a0', 0.25, 4), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, emissive: col('#ff2f62'), emissiveIntensity: 0.35 })); this.bossM.visible = false; this.field.add(this.bossM);
    const S = new Boxes(); S.box(0, -0.5, 0, 0.42, 1.2, 0.36, '#e9e6ff').box(0, 0.6, 0, 0.26, 0.42, 0.24, '#cfc7ff').box(0, 0.96, 0, 0.1, 0.32, 0.1, '#ff3d8f').lit(0, 0.12, 0.17, 0.2, 0.42, 0.14, CY, 1.6);
    for (const q of [-1, 1]) S.box(q * 0.42, -0.5, 0, 0.44, 0.6, 0.16, '#a99cf0', 0, 0, q * -0.28).box(q * 0.78, -0.62, 0, 0.3, 0.44, 0.12, '#7d6ae0', 0, 0, q * -0.3).box(q * 0.95, -0.6, 0, 0.1, 0.86, 0.12, '#e9e6ff').lit(q * 0.95, 0.24, 0, 0.06, 0.2, 0.08, PK, 2).box(q * 0.24, -0.7, 0, 0.2, 0.36, 0.3, '#3a3558').lit(q * 0.62, -0.42, 0.09, 0.3, 0.07, 0.04, CY, 1.6, 0, q * -0.28); S.bake(this.ship, { rough: 0.25, metal: 0.55, shadow: false, env: 1.4 });
    this.jets = [-0.24, 0.24].map((x) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), new THREE.MeshBasicMaterial({ color: hot(CY, 2.4), toneMapped: false, transparent: true, opacity: 0.85 })); m.rotation.z = Math.PI; m.position.set(x, -1.1, 0); this.ship.add(m); return m; });
    this.shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshBasicMaterial({ color: hot(CY, 1.3), wireframe: true, transparent: true, opacity: 0.6 })); this.ship.add(this.shield); this.field.add(this.ship);
    const gm = () => new THREE.MeshBasicMaterial({ toneMapped: false }); this.bolts = new Swarm(rounded(0.13, 0.7, 0.13, 0.05), gm(), 90, this.field); this.orbs = new Swarm(new THREE.IcosahedronGeometry(1, 1), gm(), 160, this.field);
    for (const [k, c] of Object.entries(DROP)) { const m = new THREE.Mesh(rounded(0.95, 0.95, 0.95, 0.14), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(96, 96, (g) => { g.fillStyle = '#120a26'; g.fillRect(0, 0, 96, 96); g.strokeStyle = c; g.lineWidth = 10; g.strokeRect(5, 5, 86, 86); g.fillStyle = c; g.font = '62px Bungee'; g.textAlign = 'center'; g.fillText(k, 48, 70); }) })); m.visible = false; this.field.add(m); this.drops.set(k, m); }
    this.flash = new THREE.PointLight(col(CY), 0, 14, 1.8); this.field.add(this.flash);
  }
  protected sync(g: any, dt: number) {
    const t = this.t; tick(this.rain, t); tick(this.petals, t); this.water.uniforms.t.value = t; this.holo.rotation.y = -t * 0.35;
    const vo = this.veil.material as THREE.MeshBasicMaterial; vo.opacity += ((this.playing ? 0.8 : 0) - vo.opacity) * Math.min(1, dt * 3); this.veil.visible = vo.opacity > 0.01;
    this.train.position.set(((t * 9) % 150) - 80, 3.38, -28);
    this.cars.begin(); for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1, x = (((i * 5.3 + t * (1.6 + (i % 3) * 0.5)) % 35) - 17.5) * d; this.cars.add(col(['#ff4a4a', '#e9f2ff', '#3d7bff', '#ffc13d'][i % 4]), x, 0.1, -17 + (d > 0 ? 8.5 : 7.1)); } this.cars.end();
    this.lamps.begin(); for (let i = 0; i < 22; i++) { const k = i / 21, x = -18 + k * 36; this.lamps.add(hot(i % 3 ? '#ff4a22' : '#ff9d2e', 1.15 + Math.sin(t * 3 + i) * 0.15), x, 4.6 - Math.sin(((k * 3) % 1) * Math.PI) * 1.1 + Math.sin(t * 1.4 + i) * 0.06, -6.6, 1, 1.2, 1); } this.lamps.end();
    const fr = (g.elapsed * 3) | 0; for (const m of this.foes.values()) m.begin();
    for (const e of g.enemies) if (e.on) this.foes.get(e.kind + ((fr + e.i) % 2))!.add(e.flash > 0 ? this.hit : this.white, this.lx(e.x), this.ly(e.y), Math.sin(t * 2 + e.i) * 0.12, 1, 1, 1, e.dive > 0 ? 0.5 : 0.12, Math.sin(t * 1.6 + e.i) * 0.4 + (e.dive > 0 ? Math.sin(t * 9) * 0.6 : 0), 0);
    for (const m of this.foes.values()) m.end();
    const b = g.boss; this.bossM.visible = !!b; if (b) { this.put(this.bossM, b.x, b.y, 0); this.bossM.rotation.set(0.1, Math.sin(t * 0.9) * 0.35, Math.sin(t * 1.3) * 0.05); (this.bossM.material as THREE.MeshStandardMaterial).emissiveIntensity = b.flash > 0 ? 2.5 : 0.35 + b.phase * 0.25; }
    const vx = (g.px - this.px) / Math.max(dt, 0.001); this.px = g.px; this.bank += (Math.max(-1, Math.min(1, vx / 420)) - this.bank) * Math.min(1, dt * 9); this.put(this.ship, g.px, g.py + Math.sin(t * 2.4) * 2, 0); this.ship.rotation.set(-0.12, this.bank * 0.75, -this.bank * 0.22);
    this.ship.visible = !(g.over && !g.won) && (g.inv <= 0 || ((g.inv * 12) | 0) % 2 === 1); this.shield.visible = g.shield > 0; this.shield.rotation.y = t; for (const j of this.jets) j.scale.y = 0.8 + Math.random() * 0.5;
    this.flash.intensity = g.held.has('fire') && !g.over ? 30 + Math.random() * 25 : 6; this.put(this.flash, g.px, g.py - 30, 1.2);
    this.bolts.begin(); for (const s of g.shots) if (s.on) this.bolts.add(s.pierce ? hot('#ffd23d', 2.6) : hot(CY, 2.6), this.lx(s.x), this.ly(s.y), 0, s.pierce ? 2 : 1, 1, 1, 0, 0, -Math.atan2(s.vx, -s.vy)); this.bolts.end();
    this.orbs.begin(); for (const s of g.foeShots) if (s.on) this.orbs.add(hot('#ff4a7d', 2.4), this.lx(s.x), this.ly(s.y), 0, s.r / 24, s.r / 24, s.r / 24, t * 5, t * 3); this.orbs.end();
    for (const m of this.drops.values()) m.visible = false; for (const d of g.drops) if (d.on) { const m = this.drops.get(d.kind)!; m.visible = true; this.put(m, d.x, d.y, 0); m.rotation.set(0.25, Math.sin(t * 2.4) * 0.6, 0); }
  }
}
