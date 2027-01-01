import * as THREE from 'three';
import { Kit } from './build';
import { col } from '../kit';

export interface Look { c0: string; c1: string; gold: string; belly: string; glow: string; fin0: string; fin1: string; horn: string; horn2: string; eye: string; goldK: number; irid: number; rain: number; sky: number }
/** Four ages of the same dragon, in its own colours: mint child, teal and gold serpent, guardian with flowers on its back, and a dragon of golden fire. */
const AGES: Look[] = [
  { c0: '#7cc9a4', c1: '#b5e8c9', gold: '#e9c987', belly: '#f6f4e6', glow: '#c9ffe4', fin0: '#8fd9a6', fin1: '#c8f4b8', horn: '#d9b878', horn2: '#fbe9bd', eye: '#2a2430', goldK: 0.06, irid: 0, rain: 0, sky: 0 },
  { c0: '#156a5c', c1: '#2f9c84', gold: '#e8b64a', belly: '#ecc66a', glow: '#8ff0c8', fin0: '#c98f2c', fin1: '#ffdc84', horn: '#c98f2c', horn2: '#ffe29a', eye: '#ffa32e', goldK: 0.45, irid: 0, rain: 0, sky: 0 },
  { c0: '#1f6b5a', c1: '#56b08a', gold: '#d9a65a', belly: '#d8d09a', glow: '#8effd0', fin0: '#a8402c', fin1: '#ff9a4c', horn: '#8a7a68', horn2: '#e4d8bc', eye: '#ffb42e', goldK: 0.3, irid: 0.95, rain: 0, sky: 0 },
  { c0: '#c47a16', c1: '#ffc44c', gold: '#ffe594', belly: '#fff0c4', glow: '#ffd98a', fin0: '#f0801c', fin1: '#fff09a', horn: '#a06a34', horn2: '#ffe2a4', eye: '#fff6d8', goldK: 0.6, irid: 0.12, rain: 0, sky: 0.55 },
];
/** What a skin changes. Only colour and ornament: never size, speed or rules. */
const SKINS: Record<string, Partial<Look> & { deep?: [string, string] }> = {
  jade: {}, gold: { c0: '#b87a1c', c1: '#f4c65c', gold: '#fff3c0', belly: '#fff2d2', glow: '#ffe7a0', fin0: '#b0482c', fin1: '#ff9a5c', horn: '#8c5a24', horn2: '#ffe6a8' },
  sakura: { c0: '#d9748f', c1: '#f9c4d2', gold: '#fff0e4', belly: '#fff6f2', glow: '#ffd6e6', fin0: '#e0567c', fin1: '#ffd4e0', horn: '#b98a78', horn2: '#fff0e0' },
  midnight: { c0: '#1c2350', c1: '#4a5aa6', gold: '#b9c8ff', belly: '#c9d2f2', glow: '#8fb0ff', fin0: '#3a3f8c', fin1: '#a6b8ff', horn: '#6a74a8', horn2: '#e6ecff', eye: '#8fd8ff' },
  frost: { c0: '#6fa8d0', c1: '#d4effb', gold: '#ffffff', belly: '#ffffff', glow: '#d8fbff', fin0: '#7cc4ec', fin1: '#f2fdff', horn: '#9cc8e4', horn2: '#ffffff', eye: '#3f8fd8' },
  amethyst: { c0: '#5b3a96', c1: '#b48ae4', gold: '#f2ccff', belly: '#eadcff', glow: '#e2b4ff', fin0: '#7a3cb8', fin1: '#f0b8ff', horn: '#6c4a9c', horn2: '#f4e2ff', eye: '#ffc4f4' },
  phoenix: { c0: '#a82c1c', c1: '#f0743a', gold: '#ffd666', belly: '#ffe7b4', glow: '#ffcf7a', fin0: '#e04a1c', fin1: '#ffe27a', horn: '#a8641c', horn2: '#ffe7a0', eye: '#ffe27a' },
  galaxy: { c0: '#1a1446', c1: '#5a3a9c', gold: '#ffb8ec', belly: '#8f7ad0', glow: '#9fd0ff', fin0: '#3a2a90', fin1: '#f09ae8', horn: '#5a4a9c', horn2: '#d8c8ff', eye: '#ffffff', sky: 1 },
  obsidian: { c0: '#17161c', c1: '#45424e', gold: '#e0923c', belly: '#8a7f78', glow: '#ff8a3c', fin0: '#8c2c1c', fin1: '#ff8a3c', horn: '#26242c', horn2: '#a89c94', eye: '#ff6a2c' },
  rainbow: { c0: '#8a7ad8', c1: '#e8c8ff', gold: '#fff6d8', belly: '#ffffff', glow: '#ffffff', fin0: '#ff8fb0', fin1: '#fff0a0', horn: '#c9a8e8', horn2: '#ffffff', rain: 1 },
};
export function lookOf(skin: string, age: number): Look {
  const A = AGES[age], S = SKINS[skin] ?? SKINS.jade, L = { ...A, ...S } as Look; if (skin === 'jade') return L; const m = (a: string, b: string, k: number) => '#' + col(a).clone().lerp(col(b), k).getHexString(); L.goldK = Math.max(0.1, A.goldK); L.irid = Math.max(A.irid * 0.6, S.irid ?? 0); L.sky = Math.max(age === 3 ? 0.6 : 0, S.sky ?? 0);
  if (age === 0) { L.c0 = m(L.c0, '#ffffff', 0.16); L.c1 = m(L.c1, '#ffffff', 0.22); L.eye = A.eye; L.goldK = 0.08; } return L;
}
export interface Head { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry; eyes: THREE.BufferGeometry; eyeAt: [number, number]; jaw: THREE.BufferGeometry; jawAt: [number, number]; whisk: [number, number, number, number][]; scale: number; neck: number }
type P3 = [number, number, number];
const mir = (p: P3[], s: number) => p.map(([x, y, z]) => [x * s, y, z] as P3);

export function buildHead(age: number, L: Look): Head {
  const K = new Kit(), G = new Kit(), E = new Kit(), J = new Kit(); let eyeAt: [number, number], jawAt: [number, number], whisk: Head['whisk'], scale = 1, neck = 0.36;
  const dark = '#' + col(L.c0).clone().multiplyScalar(0.55).getHexString();
  if (age === 0) {
    // A round child with a pale face, blushing cheeks and horns too big for it
    scale = 1.02; neck = 0.33; eyeAt = [0.3, 0.6]; jawAt = [-0.06, 0.4]; K.ball(0, 0.24, 0.26, 0.62, L.c0, L.c1, 0.9, 0.95, 20); K.ball(0, 0.06, 0.52, 0.46, L.belly, L.belly, 0.66, 0.78, 18);
    for (const s of [-1, 1]) {
      K.ball(s * 0.27, 0.27, 0.52, 0.3, L.belly, L.belly, 1.08, 0.94, 14); K.ball(s * 0.46, 0.08, 0.64, 0.125, '#ff9c92', '#ffb4a8', 0.72, 0.5, 10, 0, s * 0.7); K.ball(s * 0.09, 0.16, 0.9, 0.028, '#4d7a68', undefined, 1, 1, 6);
      E.ball(s * 0.27, 0.06, 0.1, 0.19, '#ffffff', '#ffffff', 1.2, 0.62, 14, -0.35, s * 0.28); E.ball(s * 0.255, 0.07, 0.185, 0.135, L.eye, '#4a4254', 1.2, 0.55, 12, -0.35, s * 0.25); E.ball(s * 0.215, 0.14, 0.255, 0.047, '#ffffff', '#ffffff', 1, 1, 8); E.ball(s * 0.3, 0.03, 0.25, 0.024, '#ffffff', '#ffffff', 1, 1, 6);
      K.horn(mir([[0.34, 0.62, 0.08], [0.56, 0.86, 0], [0.66, 1.14, -0.02], [0.56, 1.42, 0.04]], s), 0.17, 0.03, L.horn, L.horn2, 10, 8); for (let i = 0; i < 2; i++) K.put(new THREE.TorusGeometry(0.155 - i * 0.022, 0.022, 5, 12), L.horn2, s * (0.45 + i * 0.12), 0.74 + i * 0.15, 0.035 - i * 0.02, 1, 1, 1, 1.1, s * 0.55, 0);
      K.sway = 0.5; for (let i = 0; i < 3; i++) K.petal(s * 0.54, 0.2 - i * 0.07, 0.14 - i * 0.03, 0.44 - i * 0.06, 0.24, s * (1.45 + i * 0.22), 0.5 - i * 0.45, L.fin0, L.fin1); K.sway = 0;
    }
    K.sway = 0.25; K.horn([[0, 0.7, 0.34], [0.02, 0.98, 0.3], [0.02, 1.13, 0.44], [0, 1.06, 0.6], [0, 0.95, 0.54]], 0.13, 0.05, L.fin0, L.fin1, 12, 7); K.ball(-0.06, 0.8, 0.14, 0.13, L.fin0, L.fin1); K.sway = 0;
    J.ball(0, -0.03, 0.2, 0.2, L.belly, L.belly, 0.4, 1, 10); J.ball(0.06, 0.02, 0.37, 0.07, '#ff8f9a', '#ffa4ac', 0.5, 1, 8); whisk = [[0.34, 0.02, 0.72, 0.4], [-0.34, 0.02, 0.72, 0.4]];
  } else {
    // The grown heads share a skull: brow, long snout, nostrils and jaw
    const g = age === 3, slim = age === 1; scale = [0, 1.06, 1.14, 1.2][age]; neck = [0, 0.36, 0.38, 0.4][age]; eyeAt = [0.3, 0.42]; jawAt = [-0.1, 0.2];
    K.ball(0, 0.16, 0.12, 0.47, L.c0, L.c1, 0.86, 1.06, 16); K.ball(0, 0.1, 0.56, 0.31, L.c0, L.c1, 0.7, 1.35, 14); K.ball(0, 0.15, 0.9, 0.215, L.c1, L.c1, 0.72, 0.85, 12); K.ball(0, -0.01, 0.56, 0.285, L.belly, L.belly, 0.44, 1.5, 12); K.lump(0, 0.3, 0.52, 0.1, L.gold, L.gold, 0.6, 0, 0, 3);
    for (const s of [-1, 1]) {
      K.ball(s * 0.105, 0.25, 0.98, 0.082, L.c1, L.gold, 0.85, 1.1, 8); K.ball(s * 0.115, 0.26, 1.045, 0.035, dark, dark, 1, 1, 6); K.petal(s * 0.08, 0.42, 0.66, 0.5, 0.16, s > 0 ? 2.72 : -2.72, 0.24, L.gold, L.horn2);
      const D = [s * 0.58, 0.4, 0.71], R0 = 0.145, O = [s * 0.235, 0.02, 0.03]; E.ball(O[0], O[1], O[2], R0, L.eye, L.eye, 0.92, 1.05, 14); E.ball(O[0] + D[0] * 0.03, O[1] + D[1] * 0.03, O[2] + D[2] * 0.03, R0 * 0.93, g ? '#ffffff' : '#fff0b0', L.eye, 0.9, 1, 12); E.put(new THREE.SphereGeometry(1, 8, 8), g ? '#b8560c' : '#1c120c', O[0] + D[0] * R0 * 0.82, O[1] + D[1] * R0 * 0.8, O[2] + D[2] * R0 * 0.86, 0.03, 0.095, 0.045, -0.45, s * 0.68, 0); E.ball(O[0] + D[0] * R0 + 0.02, O[1] + D[1] * R0 + 0.055, O[2] + D[2] * R0, 0.022, '#ffffff', '#ffffff', 1, 1, 6); K.put(new THREE.SphereGeometry(1, 10, 6), L.c0, s * 0.25, 0.43, 0.43, 0.2, 0.07, 0.19, 0.3, s * 0.5, s * 0.42, L.c1); K.horn(mir([[0.1, 0.38, 0.64], [0.24, 0.46, 0.56], [0.38, 0.52, 0.36], [0.44, 0.58, 0.14]], s), 0.045, 0.02, L.gold, L.horn2, 8, 5);
      K.petal(s * 0.27, 0.06, 0.28, 0.48, 0.2, s * 2.2, 0.1, L.c1, L.gold);
      if (slim) { K.horn(mir([[0.2, 0.46, 0.06], [0.34, 0.74, -0.12], [0.4, 1, -0.42], [0.3, 1.22, -0.66]], s), 0.105, 0.012, L.horn, L.horn2, 14, 7, 5); K.horn(mir([[0.32, 0.36, -0.02], [0.52, 0.5, -0.24], [0.62, 0.66, -0.52]], s), 0.06, 0.01, L.horn, L.horn2, 8, 5); K.sway = 0.3; for (let i = 0; i < 6; i++) K.petal(s * (0.34 + (i % 2) * 0.06), 0.34 - i * 0.1, -0.04 - (i % 2) * 0.06, 0.86 - Math.abs(i - 2) * 0.07, 0.17, s * (2.25 + i * 0.1), 0.42 - i * 0.16, L.fin0, L.fin1); K.sway = 0; }
      if (age === 2) { K.horn(mir([[0.17, 0.44, 0.08], [0.3, 0.72, -0.06], [0.3, 0.98, -0.3], [0.5, 1.18, -0.42], [0.62, 1.42, -0.34], [0.84, 1.5, -0.44]], s), 0.1, 0.014, L.horn, L.horn2, 20, 7, 9); K.horn(mir([[0.3, 0.38, 0], [0.46, 0.56, -0.18], [0.46, 0.78, -0.36], [0.6, 0.9, -0.44]], s), 0.06, 0.01, L.horn, '#5fc48e', 10, 6, 5); K.sway = 0.35; for (let i = 0; i < 5; i++) K.petal(s * 0.38, 0.3 - i * 0.13, 0 - i * 0.02, 0.78 - i * 0.06, 0.3, s * (1.95 + i * 0.13), 0.5 - i * 0.24, L.fin0, L.fin1); K.sway = 0; flower(K, s * 0.3, 0.52, -0.2, 0.22, s * 0.5); }
      if (g) { K.horn(mir([[0.16, 0.44, 0.1], [0.3, 0.76, -0.06], [0.42, 1.1, -0.26], [0.4, 1.48, -0.36]], s), 0.085, 0.02, L.horn, L.horn2, 14, 7); K.horn(mir([[0.3, 0.76, -0.06], [0.5, 0.88, 0.04], [0.62, 1.08, 0.06]], s), 0.055, 0.014, L.horn, L.horn2, 7, 6); K.horn(mir([[0.41, 1.1, -0.26], [0.6, 1.2, -0.36], [0.7, 1.4, -0.42]], s), 0.045, 0.012, L.horn, L.horn2, 7, 6); K.sway = 0.6; G.sway = 0.9; for (let i = 0; i < 8; i++) { const o = i % 2; K.petal(s * (0.16 + i * 0.035), 0.46 - i * 0.1, -0.1 - o * 0.05, 1.05 - i * 0.055, 0.24, s * (2.95 - i * 0.15), 0.62 - i * 0.17, L.fin0, L.fin1); if (o) G.petal(s * (0.14 + i * 0.03), 0.5 - i * 0.1, -0.16, 0.9 - i * 0.04, 0.1, s * (2.9 - i * 0.15), 0.72 - i * 0.18, '#ffb43c', '#fff2a8'); } for (let i = 0; i < 3; i++) K.petal(s * 0.1, -0.12, 0.44 + i * 0.13, 0.34, 0.12, s * 2.4, -0.7, L.fin0, L.fin1); K.sway = 0; }
    }
    if (g || age === 2) { K.sway = 0.4; for (let i = 0; i < 4; i++) K.petal(0, 0.5 - i * 0.02, 0.1 - i * 0.14, 0.6, 0.2, Math.PI, 1.05 - i * 0.16, L.fin0, L.fin1); K.sway = 0; }
    if (slim) for (let i = 0; i < 4; i++) K.petal(0, 0.47 - i * 0.03, 0.22 - i * 0.15, 0.34, 0.13, Math.PI, 1, L.fin0, L.fin1);
    J.ball(0, -0.05, 0.3, 0.235, L.belly, L.c0, 0.42, 1.75, 12); J.ball(0, 0.015, 0.34, 0.13, '#d8505c', '#f07a80', 0.3, 2, 8); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) J.cone(s * (0.17 - i * 0.03), 0.02, 0.36 + i * 0.13, 0.028, 0.1, '#fffaf0', undefined as any, 0, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) K.cone(s * (0.13 + i * 0.03), -0.13, 0.94 - i * 0.16, 0.03, 0.12, '#fffaf0', 5, Math.PI); J.sway = 0.4; J.petal(0, -0.1, 0.5, g ? 0.5 : 0.3, 0.16, 0.2, -0.9, L.fin0, L.fin1); J.petal(0.03, -0.1, 0.38, g ? 0.42 : 0.24, 0.14, -0.3, -1.2, L.fin0, L.fin1); J.sway = 0; whisk = [[0.16, 0.14, 1, [0, 0.95, 1.1, 1.7][age]], [-0.16, 0.14, 1, [0, 0.95, 1.1, 1.7][age]]];
  }
  return { solid: K.geo(), glow: G.geo(), eyes: E.geo(), eyeAt, jaw: J.geo(), jawAt, whisk, scale, neck };
}
/** An orchid: five pale lilac petals, a magenta lip and a yellow heart. */
export function flower(K: Kit, x: number, y: number, z: number, r: number, tilt = 0) { for (let i = 0; i < 5; i++) K.petal(x, y, z, r * (i % 2 ? 1.1 : 1), r * (i % 2 ? 0.95 : 0.6), (i / 5) * 6.283 + tilt, 0.3, '#c89af0', '#f6e6ff'); K.ball(x, y + r * 0.18, z, r * 0.24, '#d23a9a', '#ff8fd0', 0.9, 1, 7); K.ball(x, y + r * 0.34, z, r * 0.1, '#ffe06a', '#fff2a8', 1, 1, 5); }
/** A small foot with four soft toes, and a longer clawed one for the grown dragon. */
export function buildFoot(age: number, L: Look) { const K = new Kit(); if (age === 0) { K.ball(0, 0.02, 0, 0.19, L.c0, L.c1, 0.95, 1.1, 10); for (let i = -1; i <= 1; i++) K.ball(i * 0.1, -0.09, 0.17, 0.07, '#ffa6a0', '#ffc2b8', 0.9, 1.1, 7); } else { K.ball(0, 0.1, -0.06, 0.16, L.c0, L.c1, 1.2, 1.1, 9); K.horn([[0, 0.06, -0.04], [0.06, -0.06, 0.02], [0.02, -0.14, 0.1]], 0.11, 0.08, L.c0, L.c1, 5, 6); for (let i = -1; i <= 1; i++) { K.ball(i * 0.09, -0.14, 0.2, 0.06, L.c1, L.c1, 0.8, 1.5, 6, 0, i * 0.4); K.cone(i * 0.13, -0.2, 0.33, 0.032, 0.14, '#fff6e0', 5, 1.5, 0, 0); } K.sway = 0.5; for (let i = 0; i < 3; i++) K.petal(0, 0.16, -0.1, 0.44, 0.13, Math.PI + (i - 1) * 0.5, 0.5, L.fin0, L.fin1); } return K.geo(); }
/** The end of the tail: a leaf curl, a golden blade, a fern fan, or a flame. */
export function buildTail(age: number, L: Look) { const K = new Kit(); K.sway = age === 3 ? 0.7 : 0.35; const n = [4, 3, 5, 9][age], l = [0.42, 0.55, 0.75, 1.2][age]; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (age === 3 ? 0.2 : 0.42); K.petal(0, 0.02, 0, l * (1 - Math.abs(a) * 0.35), [0.26, 0.17, 0.22, 0.2][age], a, 0.3 + (i % 2) * 0.25, L.fin0, L.fin1); } return K.geo(); }
