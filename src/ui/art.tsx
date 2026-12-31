import type { ReactNode } from 'react';
import { GAME, type GameId } from '../data/games';
import { Icon, Preview } from './bits';

const INK: Record<GameId, string> = { invaders: '#b01464', carrom: '#a4491a', blockverse: '#2c3cae', serpent: '#0b7a58', prism: '#b3400f', slice: '#6636a8', wings: '#b8433c' };
const scallop = (n: number, r: number, d: number) => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r - d : r; return `${i ? 'L' : 'M'}${100 + Math.cos(a) * q} ${100 + Math.sin(a) * q}`; }).join('');
const FRAME: Record<GameId, ReactNode> = {
  invaders: <><path d="M62 8h76l54 54v76l-54 54H62L8 138V62z" /><path d="M66 18h68l48 48v68l-48 48H66l-48-48V66z" strokeWidth="1.5" /></>,
  carrom: <><path d={scallop(22, 95, 9)} /><circle cx="100" cy="100" r="78" strokeWidth="1.5" /></>,
  blockverse: <><path d="M8 40h30V10h124v30h30v120h-30v30H38v-30H8z" /><path d="M18 50h30V20h104v30h30v100h-30v30H48v-30H18z" strokeWidth="1.5" /></>,
  serpent: <><ellipse cx="100" cy="100" rx="96" ry="74" /><ellipse cx="100" cy="100" rx="87" ry="65" strokeWidth="1.5" /></>,
  slice: <><path d="M62 6h76l56 56v76l-56 56H62L6 138V62z" /><path d="M66 18h68l48 48v68l-48 48H66l-48-48V66zM62 6l4 12M138 6l-4 12M194 62l-12 4M194 138l-12-4M138 194l-4-12M62 194l4-12M6 138l12-4M6 62l12 4" strokeWidth="1.5" /></>,
  wings: <><path d="M8 8h146l38 38v146H46L8 154z" /><path d="M18 18h128v36h36v128H54v-36H18zM154 8v38h38M46 192v-38H8M18 18l22 22M182 182l-22-22" strokeWidth="1.5" /></>,
  prism: <><path d="M100 6l94 170H6z" transform="translate(0 6)" /><path d="M100 26l78 142H22z" transform="translate(0 6)" strokeWidth="1.5" /></>,
};
/** Passport stamps. Each origin has its own outline, so they read without colour. */
export function Stamp({ id, at, size = 170, animate }: { id: GameId; at?: number; size?: number; animate?: boolean }) {
  const g = GAME[id], ink = INK[id], low = id === 'prism', tilt = { invaders: -9, carrom: 7, blockverse: -4, serpent: 5, prism: -6, slice: 6, wings: -5 }[id];
  if (!at) return <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={`${g.place}: not stamped yet`} style={{ maxWidth: '100%' }}><g fill="none" stroke="#9c8fb0" strokeWidth="2.5" strokeDasharray="6 7">{(FRAME[id] as any).props.children[0]}</g><text x="100" y={low ? 142 : 106} textAnchor="middle" fill="#7a6d90" fontSize="14" fontFamily="Sora Variable">{g.place}</text></svg>;
  return <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={`${g.place} stamp, ${new Date(at).toLocaleDateString()}`} style={{ maxWidth: '100%', transform: `rotate(${tilt}deg)`, animation: animate ? 'stamp .55s cubic-bezier(.5,0,.9,.4) both' : undefined, mixBlendMode: 'multiply' }}>
    <style>{`@keyframes stamp{0%{transform:scale(2.6) rotate(${tilt - 14}deg);opacity:0}70%{transform:scale(.94) rotate(${tilt}deg);opacity:1}100%{transform:scale(1) rotate(${tilt}deg)}}`}</style>
    <defs><filter id={`r-${id}`}><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed={id.length} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d" /><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.9" result="m" /><feComposite in="d" in2="m" operator="in" /></filter></defs>
    <g filter={`url(#r-${id})`} color={ink}><g fill="none" stroke={ink} strokeWidth="4.5">{FRAME[id]}</g><g transform={`translate(${100 - 24} ${low ? 58 : 42})`}><Icon id={id} size={48} color={ink} light="transparent" /></g><text x="100" y={low ? 128 : 116} textAnchor="middle" fill={ink} fontFamily="Bungee" fontSize={g.place.length > 9 ? 17 : 23}>{g.place}</text><text x="100" y={low ? 146 : 136} textAnchor="middle" fill={ink} fontFamily="Jersey 10" fontSize="20">{new Date(at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</text>{!low && <text x="100" y="153" textAnchor="middle" fill={ink} fontFamily="Sora Variable" fontWeight="600" fontSize="11">{g.name}</text>}</g>
  </svg>;
}

export const PostcardArt = ({ id }: { id: GameId }) => <div className="postart"><Preview id={id} /><span>{GAME[id].place}</span></div>;
