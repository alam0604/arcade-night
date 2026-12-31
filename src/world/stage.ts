import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type Level = 'low' | 'medium' | 'high';
export interface Tier { dpr: number; shadow: number; bloom: boolean; density: number; samples: number }
export const TIERS: Record<Level, Tier> = {
  low: { dpr: 1, shadow: 0, bloom: false, density: 0.4, samples: 0 },
  medium: { dpr: 1.5, shadow: 1024, bloom: true, density: 0.75, samples: 0 },
  high: { dpr: 2, shadow: 2048, bloom: true, density: 1, samples: 4 },
};
/** A sensible first guess. The stage corrects it from measured frame times. */
export function guessLevel(): Level {
  const cores = navigator.hardwareConcurrency ?? 4, phone = matchMedia('(pointer: coarse)').matches;
  return phone ? (cores >= 8 ? 'medium' : 'low') : cores >= 8 ? 'high' : 'medium';
}

/** A gentle miniature-lens blur for an orthographic camera. The playing depth stays perfectly sharp. */
class FocusPass extends Pass {
  private m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, f: { value: new THREE.Vector4() }, nf: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D a,z; uniform vec2 px,nf; uniform vec4 f; varying vec2 u;
    float coc(vec2 p){ float q=texture2D(z,p).x; if(q>.9995) return 0.; float d=nf.x+q*(nf.y-nf.x); return smoothstep(f.y,f.z,abs(d-f.x)); }
    void main(){ float c=coc(u); vec4 s=texture2D(a,u); if(c<.02){ gl_FragColor=s; return; } float w=1.; for(int i=0;i<14;i++){ float n=float(i); float r=sqrt((n+.5)/14.),t=n*2.39996; vec2 q=u+vec2(cos(t),sin(t))*r*px*f.w*c; float k=max(.04,min(1.,coc(q)*1.4)); s+=texture2D(a,q)*k; w+=k; } gl_FragColor=s/w; }` });
  private q = new FullScreenQuad(this.m);
  constructor(cam: THREE.OrthographicCamera, dof: [number, number, number, number]) { super(); this.m.uniforms.f.value.set(...dof); this.m.uniforms.nf.value.set(cam.near, cam.far); }
  override setSize(w: number, h: number) { const k = h / 800; this.m.uniforms.px.value.set(k / w, k / h); }
  override render(r: THREE.WebGLRenderer, w: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget) { this.m.uniforms.a.value = b.texture; this.m.uniforms.z.value = b.depthTexture; r.setRenderTarget(this.renderToScreen ? null : w); this.q.render(r); }
  override dispose() { this.m.dispose(); this.q.dispose(); }
}
/** Owns the WebGL context, post-processing and resolution. Knows nothing about any game. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private w = 0; private h = 0; private scale = 1; private slow = 0; private fast = 0;
  readonly tier: Tier;
  constructor(readonly canvas: HTMLCanvasElement, readonly level: Level, private auto: boolean) {
    this.tier = { ...TIERS[level] };
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.tier.bloom, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = this.tier.shadow > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
  }
  attach(scene: THREE.Scene, camera: THREE.Camera, strength: number, exposure: number, dof: [number, number, number, number] | null = null) {
    this.renderer.toneMappingExposure = exposure;
    if (!this.tier.bloom) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.tier.samples });
    if (dof) rt.depthTexture = new THREE.DepthTexture(4, 4);
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(scene, camera));
    if (dof) this.composer.addPass(new FocusPass(camera as THREE.OrthographicCamera, dof));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), strength, 0.45, 1);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
  }
  /** Returns true when the size changed. */
  fit(): boolean {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h || (w === this.w && h === this.h)) return false;
    this.w = w; this.h = h; this.resize(); return true;
  }
  private resize() {
    const r = Math.min(devicePixelRatio || 1, this.tier.dpr) * this.scale;
    this.renderer.setPixelRatio(r); this.renderer.setSize(this.w, this.h, false);
    if (this.composer) { this.composer.setPixelRatio(r); this.composer.setSize(this.w, this.h); }
  }
  get aspect() { return this.w / (this.h || 1); }
  render(scene: THREE.Scene, camera: THREE.Camera) { if (this.composer) this.composer.render(); else this.renderer.render(scene, camera); }
  /** Dynamic resolution: drop pixels first, then bloom, then shadows. Climb back slowly. */
  adapt(ms: number) {
    if (!this.auto) return;
    if (ms > 19.5) { this.fast = 0; if (++this.slow > 45) { this.slow = 0; if (this.scale > 0.6) { this.scale *= 0.85; this.resize(); } else if (this.composer) { this.composer.dispose(); this.composer = null; this.renderer.setRenderTarget(null); this.resize(); } else if (this.renderer.shadowMap.autoUpdate) this.renderer.shadowMap.autoUpdate = false; } }
    else { this.slow = Math.max(0, this.slow - 1); if (ms < 12 && this.scale < 1 && ++this.fast > 600) { this.fast = 0; this.scale = Math.min(1, this.scale / 0.85); this.resize(); } }
  }
  get info() { return { calls: this.renderer.info.render.calls, tris: this.renderer.info.render.triangles, scale: this.scale, bloom: !!this.composer, level: this.level }; }
  dispose() { this.composer?.dispose(); this.bloom?.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
