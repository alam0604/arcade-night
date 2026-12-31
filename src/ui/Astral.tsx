import type { CSSProperties } from 'react';
import { GLOW, REACTIONS, type FruitKind } from '../games/slice';

/** A portrait taken from the real model, or a plain bead of the same colour where there is no 3D. */
export const Gem = ({ k, icons }: { k: FruitKind; icons?: Record<string, string> }) => <i className="bead" style={{ '--c': GLOW[k], backgroundImage: icons?.[k] ? `url(${icons[k]})` : undefined } as CSSProperties} aria-hidden="true" />;
/** The alchemy meter: seven moons that wax one after another. In an Awakening they wane again as time runs out. */
export const Moons = ({ set }: { set: (i: number) => (el: SVGGElement | null) => void }) => <svg className="moons" viewBox="0 0 308 44" role="img" aria-label="Alchemy meter">
  <defs><clipPath id="disc"><circle r="15" /></clipPath></defs><path d="M22 22H286" stroke="#d9a95a" strokeOpacity=".55" />
  {Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${22 + i * 44} 22)`}><g ref={set(i)}><circle r="19" className="rim" /><g clipPath="url(#disc)"><circle r="15" className="lit" /><circle r="15.6" className="shade" /></g></g></g>)}</svg>;
/** The five reactions, always in view. A fruit lights up while its partner would still react. */
export const Pairs = ({ icons, set, names }: { icons?: Record<string, string>; set?: (i: number) => (el: HTMLLIElement | null) => void; names?: boolean }) => <ul className={`pairs5 ${names ? 'named' : ''}`} aria-label="Reactions">{REACTIONS.map((r, i) => <li key={r.id} ref={set?.(i)}><Gem k={r.fruit[0]} icons={icons} /><Gem k={r.fruit[1]} icons={icons} /><span>{r.name}{names && <small>{r.hint}</small>}</span></li>)}</ul>;
