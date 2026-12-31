import { ENDLESS } from '../data/edition';
import type { ReactNode } from 'react';
import { link } from '../ui/router';
const Part = ({ h, children }: { h: string; children: ReactNode }) => <section className="grid lg:grid-cols-[1fr_1.7fr] gap-x-12 gap-y-4 mt-8"><h2 className="text-xl">{h}</h2><div className="grid gap-4 max-w-[68ch]">{children}</div></section>;
export function About() {
  return <div className="wrap py-14"><h1 className="text-[clamp(26px,4.2vw,50px)]">About</h1><p className="text-xl mt-6">{ENDLESS ? 'Seven games. No levels, no finish line. Each run starts gently and never stops getting harder.' : 'Seven games from seven places, joined into one trip.'}</p>
    <Part h="Inspiration"><p>One more go, in every language.</p></Part>
    <Part h="Culture"><p>Games shared across countries and generations.</p></Part>
    <Part h="What is new"><p>{ENDLESS ? 'One fair score and a passport.' : <>One fair score, a passport, and <a {...link('/booth')}>booth mode</a>.</>}</p></Part>
    <Part h="Built with"><p>React, TypeScript and Three.js. Every model and sound is made in code.</p></Part>
    <Part h="Performance"><p>120 Hz simulation. Worlds load on demand. Graphics adapt to your device.</p></Part>
    <Part h="Accessibility"><p>Remappable keys, reduced motion, touch. No screen reader play yet.</p></Part>
    <Part h="Next"><p>More games, online rankings.</p></Part>
    <Part h="Credits"><p>Natural Earth, Bungee, Jersey 10, Sora. Not affiliated with the original makers.</p></Part></div>;
}
