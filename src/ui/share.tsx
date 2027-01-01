import { useEffect, useState } from 'react';
import { GAMES, type GameId } from '../data/games';
import { MASK_W, isLand } from '../data/land';
import { mapXY } from './WorldMap';
import { Dialog, ICONS, fmt } from './bits';
import { useStore } from '../state/store';

/** Set for builds that run inside a sandboxed frame, where downloads and outside links to a route do not work. */
const EMBED = import.meta.env.VITE_EMBED === '1';

export interface CardData { title: string; big: string; unit: string; line: string; bars?: { id: GameId; norm: number }[]; icon?: GameId; color?: string; link?: string; text: string }
/** 1200 x 630 image, drawn locally. Nothing is uploaded. */
export async function drawCard(d: CardData, name: string): Promise<string> {
  await document.fonts.ready; const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630; const c = cv.getContext('2d')!, col = d.color ?? '#ff3d9a';
  const g = c.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, '#0b0824'); g.addColorStop(1, '#2f1266'); c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
  for (let y = 0; y < 54; y++) for (let x = 0; x < MASK_W; x++) if (isLand(x, y + 5)) { c.fillStyle = 'rgba(150,125,255,.24)'; c.fillRect(x * 8.33 + 1, 60 + y * 8.33 + 1, 6.3, 6.3); }
  if (d.bars) { c.lineWidth = 4; const R = d.bars.map((b) => GAMES.find((q) => q.id === b.id)!); for (let i = 0; i < R.length - 1; i++) { const [a, b] = mapXY(R[i].lat, R[i].lon), [e, f] = mapXY(R[i + 1].lat, R[i + 1].lon); c.strokeStyle = R[i + 1].color; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(a * 8.33, 60 + b * 8.33); c.quadraticCurveTo(((a + e) / 2) * 8.33, 60 + (Math.min(b, f) - 9) * 8.33, e * 8.33, 60 + f * 8.33); c.stroke(); } c.globalAlpha = 1; }
  c.fillStyle = '#ffe9b8'; for (let x = 20; x < 1200; x += 29) for (const y of [18, 612]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.font = '34px Bungee'; c.fillText('ARCADIA', 64, 92); c.font = '600 30px "Sora Variable"'; c.fillStyle = '#d6ccff'; c.fillText(d.title, 64, 170);
  c.font = '150px Bungee'; c.fillStyle = col; c.fillText(d.big, 58, 322); const w = c.measureText(d.big).width; c.font = '30px "Sora Variable"'; c.fillStyle = '#d6ccff'; if (w < 760) c.fillText(d.unit, 74 + w, 318); else c.fillText(d.unit, 64, 366);
  c.font = '44px Bungee'; c.fillStyle = '#fff'; c.fillText(name, 64, 430); c.font = '28px "Sora Variable"'; c.fillStyle = '#d6ccff'; c.fillText(d.line, 64, 474);
  if (d.bars) d.bars.forEach((b, i) => { const m = GAMES.find((q) => q.id === b.id)!, n = d.bars!.length, w = (1072 - (n - 1) * 12) / n, x = 64 + i * (w + 12); c.fillStyle = 'rgba(11,8,36,.85)'; c.fillRect(x, 508, w, 82); c.fillStyle = m.color; c.fillRect(x, 582, (w * b.norm) / 1000, 8); c.font = `${n > 6 ? 14 : 18}px "Sora Variable"`; c.fillText(m.place, x + 10, 534, w - 14); c.font = '44px "Jersey 10"'; c.fillStyle = '#fff'; c.fillText(String(b.norm), x + 10, 568); });
  else ICONS[d.icon ?? 'star'].forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = ch === '#' ? col : '#fff'; c.fillRect(880 + x * 24, 330 + y * 24, 24.5, 24.5); } }));
  return cv.toDataURL('image/png');
}
export function ShareDialog({ data, onClose }: { data: CardData; onClose: () => void }) {
  const name = useStore((s) => s.player.name), toast = useStore((s) => s.toast), [src, set] = useState(''), text = data.link ? `${data.text} ${data.link}` : data.text;
  useEffect(() => { let on = true; void drawCard(data, name).then((u) => on && set(u)); return () => { on = false; }; }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast({ kind: 'info', title: 'Copied', text: 'Paste it anywhere' }); } catch { toast({ kind: 'info', title: 'Copying is blocked here', text: 'Select the text below the card and copy it' }); } };
  const share = async () => { try { const f = new File([await (await fetch(src)).blob()], 'arcadia.png', { type: 'image/png' }); await navigator.share(navigator.canShare?.({ files: [f] }) ? { files: [f], text } : { text }); } catch { /* closed by the player */ } };
  return <Dialog label="Share card" onClose={onClose} wide><h2 className="text-2xl mb-4 pr-12">Your card</h2>{src ? <img src={src} alt={`${data.title}: ${data.big} ${data.unit}, ${name}. ${data.line}`} style={{ width: '100%' }} /> : <p className="muted">Drawing your card.</p>}<p className="muted my-4 text-sm" style={{ userSelect: 'all', overflowWrap: 'anywhere' }}>{text}</p>{EMBED && <p className="mb-4 text-sm">To keep the picture, right-click it or press and hold.</p>}<div className="flex flex-wrap gap-3">{src && !EMBED && <a className="btn go" style={{ fontSize: 16 }} href={src} download="arcadia-card.png">Save image</a>}<button className="btn" onClick={copy}>{data.link ? 'Copy challenge' : 'Copy text'}</button>{'share' in navigator && <button className="btn" onClick={share}>Share</button>}</div></Dialog>;
}
export const challengeLink = (g: GameId, score: number, name: string, mode = '') => { if (EMBED) return ''; try { return `${location.origin}${location.pathname}#/play/${g}?beat=${Math.floor(score)}&by=${encodeURIComponent(name)}${mode ? `&mode=${mode}` : ''}`; } catch { return ''; } };
export const scoreText = (n: number) => fmt(n);
