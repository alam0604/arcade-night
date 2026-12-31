import { useEffect, useState } from 'react';
import { GAME, type GameId } from '../data/games';

/**
 * The way into each world. It covers the scene while it loads, then opens in its own manner:
 * paper screens slide, courtyard doors swing, blocks fall away, leaves part, a tube switches on.
 */
export function Portal({ id, open, error, onRetry }: { id: GameId; open: boolean; error: boolean; onRetry: () => void }) {
  const [gone, setGone] = useState(false), g = GAME[id];
  useEffect(() => { if (!open) { setGone(false); return; } const t = setTimeout(() => setGone(true), 1300); return () => clearTimeout(t); }, [open]);
  if (gone) return null;
  const cells = id === 'blockverse' ? 60 : id === 'serpent' ? 26 : id === 'wings' ? 14 : id === 'fury' ? 24 : 0;
  return <div className={`portal ${open ? 'open' : ''}`} data-world={id} role="status" aria-label={open ? undefined : `Opening ${g.name}`} style={{ '--face': `"${g.face}"` } as any}>
    <div className="pa" /><div className="pb" />{cells > 0 && <div className="pc">{Array.from({ length: cells }, (_, i) => <i key={i} style={{ '--i': i, '--r': (i * 37) % 23 } as any} />)}</div>}
    <div className="pt"><span>{g.place}</span>{error ? <button className="play" onClick={onRetry}>Did not load. Try again</button> : <em aria-hidden="true"><i /><i /><i /><i /><i /></em>}</div></div>;
}
