import type { ReactNode } from 'react';

type P = [number, number];
/** Each letter is one or two strips of paper, folded at every corner. */
const LETTERS: Record<string, { w: number; s: P[][] }> = {
  P: { w: 3, s: [[[0, 6], [0, 0], [3, 0], [3, 3.1], [0, 3.1]]] }, A: { w: 3.6, s: [[[0.9, 4.1], [2.7, 4.1]], [[0, 6], [1.8, 0], [3.6, 6]]] }, E: { w: 2.8, s: [[[0, 3], [2.3, 3]], [[2.8, 0], [0, 0], [0, 6], [2.8, 6]]] }, R: { w: 3.1, s: [[[1.1, 3.1], [3.1, 6]], [[0, 6], [0, 0], [3, 0], [3, 3.1], [0, 3.1]]] },
  W: { w: 5, s: [[[0, 0], [1.25, 6], [2.5, 0.9], [3.75, 6], [5, 0]]] }, I: { w: 0, s: [[[0, 0], [0, 6]]] }, N: { w: 3.2, s: [[[0, 6], [0, 0], [3.2, 6], [3.2, 0]]] }, G: { w: 3.1, s: [[[3.1, 0], [0, 0], [0, 6], [3.1, 6], [3.1, 3.2], [1.6, 3.2]]] }, S: { w: 2.9, s: [[[2.9, 0], [0, 0], [0, 3], [2.9, 3], [2.9, 6], [0, 6]]] },
};
const TONE = ['#e8705c', '#c94f43', '#f08e78', '#d65b4c'];
/** The name of the game, folded from red ribbon. */
export function FoldTitle() {
  const T = 0.56; let n = 0; const rows = ['PAPER', 'WINGS'].map((word, r) => { let x = 0; return [...word].map((ch, i) => { const L = LETTERS[ch], at = x; x += L.w + 1.75; return <g key={i} transform={`translate(${at} ${r * 8.3})`}>{L.s.map((s, k) => s.slice(1).map((b, j) => { const a = s[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1] * T, u[0] * T], e = T * 0.98, q = (p: P, d: number, side: number) => `${(p[0] + u[0] * d + v[0] * side).toFixed(2)},${(p[1] + u[1] * d + v[1] * side).toFixed(2)}`; const m = n++; return <g key={`${k}${j}`} className="strip" style={{ animationDelay: `${0.25 + m * 0.022}s` }}><polygon points={`${q(a, -e, -1)} ${q(b, e, -1)} ${q(b, e, 1)} ${q(a, -e, 1)}`} fill={TONE[(j + k + i) % 4]} />{j + 2 < s.length && <polygon points={`${q(b, -e, 1)} ${q(b, e, 1)} ${q(b, e, -1)}`} fill="#8e2f33" opacity=".28" />}<polyline points={`${q(a, -e, -1)} ${q(b, e, -1)}`} fill="none" stroke="#ffd9cc" strokeWidth=".07" opacity=".8" /></g>; }))}</g>; }); });
  return <h1 className="fold-title" aria-label="Paper Wings"><svg viewBox="-0.9 -0.9 23.4 16.6" aria-hidden="true">{rows}</svg></h1>;
}
const ICON: Record<string, ReactNode> = {
  dart: <><path d="M4 26 45 15 17 31z" /><path d="M17 31 45 15 21 38z" opacity=".6" /></>,
  crane: <><path d="M4 12 18 27 22 34z" opacity=".7" /><path d="M18 27 24 6 31 28 24 37z" /><path d="M31 28 39 13 46 17 40 18 30 35 24 37z" opacity=".8" /></>,
  butterfly: <><path d="M24 25 8 8 5 21z" /><path d="M24 25 40 8 43 21z" /><path d="M24 26 9 27 14 40z" opacity=".65" /><path d="M24 26 39 27 34 40z" opacity=".65" /></>,
};
export const FormIcon = ({ n }: { n: 'dart' | 'crane' | 'butterfly' }) => <svg viewBox="0 0 48 44" aria-hidden="true">{ICON[n]}</svg>;
/** Folding energy: a pleated ribbon. The bright part is what is left. */
export const Ribbon = () => { const pleats = (c: string) => Array.from({ length: 12 }, (_, i) => <polygon key={i} points={`${i * 12},${i % 2 ? 4 : 0} ${i * 12 + 12},${i % 2 ? 0 : 4} ${i * 12 + 12},${i % 2 ? 16 : 20} ${i * 12},${i % 2 ? 20 : 16}`} className={`${c}${i % 2}`} />); return <svg className="ribbon" viewBox="0 0 144 20" role="img" aria-label="Folding energy"><g>{pleats('e')}</g><g className="full">{pleats('f')}</g></svg>; };
