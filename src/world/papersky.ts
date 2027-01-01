import * as THREE from 'three';
import { PU } from './paper';

/** The light of each place, shared by the flight and the sanctuary. */
export interface Tone { top: string; mid: string; low: string; sun: string; at: [number, number, number]; light: string; power: number; fill: string; ground: string; fillK: number; fog: string; w0: string; w1: string; tint: string; lamp: number; moon: number; petal: string; petal2: string }
export const TONES: Tone[] = [
  { top: '#92bdd4', mid: '#f4c6cb', low: '#ffe6c4', sun: '#fffaf0', at: [0.4, 0.42, 0.13], light: '#fff0da', power: 2.35, fill: '#fff4ee', ground: '#cdb8a8', fillK: 1.5, fog: '#f3dcd8', w0: '#9fc9cf', w1: '#5f9fae', tint: '#ffffff', lamp: 1, moon: 0, petal: '#f6bccb', petal2: '#fff0f0' },
  { top: '#8b7ba6', mid: '#ee9f86', low: '#ffd9a0', sun: '#fff0c4', at: [0.32, 0.12, 0.2], light: '#ffd2a0', power: 2.5, fill: '#f3cfd0', ground: '#9a6a68', fillK: 1.35, fog: '#f2b598', w0: '#d08c86', w1: '#7d5a7c', tint: '#fff2ea', lamp: 1.25, moon: 0, petal: '#f0955e', petal2: '#ffd08a' },
  { top: '#a493d6', mid: '#d6c0ea', low: '#ffe9bc', sun: '#fff6d8', at: [0.36, 0.5, 0.15], light: '#ffeccb', power: 2.4, fill: '#eee4ff', ground: '#b8a4d6', fillK: 1.5, fog: '#e6d6f0', w0: '#ffffff', w1: '#d3c4ee', tint: '#fffaff', lamp: 1.05, moon: 0, petal: '#ffffff', petal2: '#f4d58a' },
  { top: '#262c4e', mid: '#3c4676', low: '#7184a8', sun: '#fff3d2', at: [0.34, 0.46, 0.2], light: '#c9d2ff', power: 1.75, fill: '#98a4dc', ground: '#4a4672', fillK: 1.5, fog: '#4a5587', w0: '#56659c', w1: '#2e3661', tint: '#e2e2ff', lamp: 1.55, moon: 1, petal: '#cfc2f2', petal2: '#ffe6a6' },
  // Celestial Garden, Golden Kingdom, Dream Forest, then the phoenix's golden sky and the Golden Hour
  { top: '#8f79d8', mid: '#c9b0f2', low: '#ffe9d0', sun: '#fff6cf', at: [0.34, 0.42, 0.2], light: '#fff0d8', power: 2.35, fill: '#efe4ff', ground: '#b49ae0', fillK: 1.55, fog: '#dccdf6', w0: '#fbf6ff', w1: '#c3aef0', tint: '#ffffff', lamp: 1.15, moon: 0.4, petal: '#ffffff', petal2: '#ffe08a' },
  { top: '#e08a3a', mid: '#f6b850', low: '#fff0b8', sun: '#fffbe0', at: [0.3, 0.3, 0.26], light: '#fff0c0', power: 2.5, fill: '#ffeec2', ground: '#c98a3a', fillK: 1.45, fog: '#f8d488', w0: '#ffe08a', w1: '#dc9a36', tint: '#ffffff', lamp: 1.3, moon: 0, petal: '#ffd866', petal2: '#fff6d0' },
  { top: '#0f2b3c', mid: '#1c5260', low: '#3f9a90', sun: '#c9fff0', at: [0.36, 0.44, 0.17], light: '#b6f4e8', power: 1.7, fill: '#7cc8c8', ground: '#2a5060', fillK: 1.45, fog: '#24606a', w0: '#2f7f88', w1: '#123a48', tint: '#dffcf4', lamp: 1.75, moon: 1, petal: '#74f0cf', petal2: '#d8b0ff' },
  { top: '#d9642e', mid: '#ffae3c', low: '#fff3b0', sun: '#ffffff', at: [0.05, 0.1, 0.3], light: '#ffe8a8', power: 2.7, fill: '#ffe2a0', ground: '#d98a3a', fillK: 1.5, fog: '#ffc860', w0: '#ffe08a', w1: '#e89a36', tint: '#ffe9b8', lamp: 1.5, moon: 0.25, petal: '#ffd84a', petal2: '#fff8d8' },
  { top: '#c96a5c', mid: '#f79a5c', low: '#ffdf8e', sun: '#fff4c4', at: [0.3, 0.02, 0.24], light: '#ffd488', power: 2.6, fill: '#ffdcb8', ground: '#b06a50', fillK: 1.4, fog: '#f8b070', w0: '#f2b070', w1: '#b06858', tint: '#ffeccc', lamp: 1.35, moon: 0, petal: '#ffcf52', petal2: '#fff0b8' },
];
const c3 = () => ({ value: new THREE.Color() });
/** A tunnel of scalloped sheets around the sun, each lying in the shadow of the sheet in front. */
export const skyMat = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { ...PU, top: c3(), mid: c3(), low: c3(), sun: c3(), at: { value: new THREE.Vector3() }, half2: { value: new THREE.Vector2(16, 9) }, moon: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: `varying vec2 u; uniform vec3 top,mid,low,sun,at; uniform vec2 half2; uniform float moon,uT; uniform sampler2D uFib;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } vec3 ramp(float t){ return t<.42?mix(low,mid,t/.42):mix(mid,top,(t-.42)/.58); }
      void main(){ vec2 p=(u*2.-1.)*half2,q=p-at.xy; float r=length(q),a=atan(q.y,q.x),r2=length(q-vec2(-.34,.62)),R=at.z; vec3 c=ramp(1.);
        for(int k=0;k<8;k++){ float i=float(7-k),n=9.+i*3.,b=R*1.35+1.5+i*2.1+i*i*.17,am=.42+i*.1,sc=am*abs(cos(a*n*.5+i*1.3+sin(uT*.05+i)*.12)),e=b+sc; if(r<e){ c=ramp(i/8.); float d=e-r2; c*=mix(.8,1.,smoothstep(-.5,1.25,d)); } c+=.09*smoothstep(.09,.02,abs(e-r)); }
        float dr=length(q-vec2(.22,-.34)); float cr=length(q-vec2(-R*.42,R*.2)); float inD=smoothstep(R+.03,R-.03,r)*mix(1.,smoothstep(R*.86-.03,R*.86+.03,cr),moon); float shD=smoothstep(R+.5,R-.35,dr)*mix(1.,smoothstep(R*.6,R*1.05,length(q-vec2(-R*.42+.22,R*.2-.34))),moon); c*=1.-shD*.2; c=mix(c,sun*(.95+.05*step(.5,fract(a*2.546))),inD);
        vec2 g=floor(p*1.25); float k=h(g); vec2 f=fract(p*1.25)-.5-(vec2(h(g+3.),h(g+7.))-.5)*.5; float sp=min(abs(f.x)+abs(f.y)*.35,abs(f.y)+abs(f.x)*.35); c+=moon*step(.8,k)*smoothstep(.075,.05,sp+.02)*vec3(1.,.9,.62)*(.35+.45*sin(uT*(1.+k)+k*300.))*(1.-inD);
        c*=.9+.2*texture2D(uFib,p*.13).r; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
