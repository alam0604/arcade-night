import type { Stage } from '../world/stage';
import type { World } from '../world/world';
import type { Action, BaseGame, GameEnv, GameOptions } from '../engine/base';

export type GameId = 'invaders' | 'carrom' | 'blockverse' | 'serpent' | 'prism';
export interface GameMeta {
  id: GameId; name: string; place: string; country: string; year: string; lat: number; lon: number;
  color: string; deep: string; tagline: string;
  modes: { id: string; name: string; blurb: string; seconds?: number }[];
  /** Score worth 500 of 1000 normalised points, in open play and per 90-second tour leg. */
  par: number; tourPar: number;
  steps: { title: string; text: string }[];
  keys: [Action, string][];
  touch: { a: Action; label: string }[];
  pad: boolean;
  story: { head: string; body: string[]; link: string; sources: [string, string][] };
  postcard: string;
  load: () => Promise<{ default: new (o: GameOptions, e: GameEnv) => BaseGame }>;
  world: () => Promise<{ default: new (s: Stage, reduced: boolean) => World }>;
  /** Display face used inside this world. */
  face: string;
}

/** Listed in tour order: west from Tokyo, following the sun. */
export const GAMES: GameMeta[] = [
  {
    id: 'invaders', name: 'Neon Invaders', place: 'Tokyo', country: 'Japan', year: '1978', lat: 35.7, lon: 139.7, color: '#ff3d9a', deep: '#2a0b57',
    tagline: 'Hold the skyline.',
    modes: [{ id: 'arcade', name: 'Arcade', blurb: 'Endless waves' }, { id: 'rush', name: 'Three-minute rush', blurb: '3:00', seconds: 180 }],
    par: 9000, tourPar: 5000,
    steps: [{ title: 'Steer and fire', text: 'Move and hold fire. On touch, drag.' }, { title: 'Catch the letters', text: 'W weapon, R rapid fire, S shield, N Nova.' }, { title: 'Keep the chain', text: 'Quick kills multiply points.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['fire', 'Fire (hold)'], ['special', 'Nova blast']],
    touch: [{ a: 'special', label: 'Nova' }], pad: false,
    story: { head: 'Space Invaders, 1978', body: ['By Tomohiro Nishikado at Taito. The aliens sped up by accident.'], link: 'Next stop: carrom country.', sources: [['CNN: How Japan changed video games', 'https://www.wral.com/how-japan-changed-video-games-forever/17110030/'], ['Wikipedia: Breakout', 'https://en.wikipedia.org/wiki/Breakout_(video_game)']] },
    postcard: 'Lantern street, after the last train', load: () => import('../games/invaders'), world: () => import('../world/invaders'), face: 'Dela Gothic One',
  },
  {
    id: 'carrom', name: 'Royal Strike', place: 'South Asia', country: 'South Asia', year: 'Traditional', lat: 21, lon: 79, color: '#ffc25c', deep: '#5a2412',
    tagline: 'Flick, rebound, cover the queen.',
    modes: [{ id: 'ai', name: 'Against the house', blurb: 'Versus computer' }, { id: 'two', name: 'Two players', blurb: 'Same device' }],
    par: 900, tourPar: 260,
    steps: [{ title: 'Place the striker', text: 'Slide along your line.' }, { title: 'Shoot', text: 'Pull back, let go. Keys: up and down aim, hold fire.' }, { title: 'Cover the queen', text: 'You are white. Sink red, then one of yours.' }],
    keys: [['left', 'Slide left'], ['right', 'Slide right'], ['up', 'Aim right'], ['down', 'Aim left'], ['fire', 'Hold, then release']],
    touch: [], pad: false,
    story: { head: 'Carrom, traditional', body: ['Played across South Asia. Its exact origin is untraced.'], link: 'No electricity needed.', sources: [['Wikipedia: Carrom', 'https://en.wikipedia.org/wiki/Carrom'], ['ThePrint: Carrom, India’s favourite game', 'https://theprint.in/pageturner/excerpt/carrom-indias-favourite-game/2688634']] },
    postcard: 'Monsoon evening, lamp lit, board out', load: () => import('../games/carrom'), world: () => import('../world/carrom'), face: 'Rozha One',
  },
  {
    id: 'blockverse', name: 'Blockverse', place: 'Moscow', country: 'Soviet Union', year: '1984', lat: 55.75, lon: 37.6, color: '#8fa2ff', deep: '#101a52',
    tagline: 'Fill the rows.',
    modes: [{ id: 'classic', name: 'Classic', blurb: 'Endless' }, { id: 'timed', name: 'Two-minute', blurb: '2:00', seconds: 120 }],
    par: 12000, tourPar: 2600,
    steps: [{ title: 'Fill whole rows', text: 'Four rows at once scores most.' }, { title: 'Hold', text: 'Save a piece for later.' }, { title: 'On touch', text: 'Drag, tap to turn, flick to drop.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['down', 'Soft drop'], ['up', 'Turn'], ['special', 'Turn back'], ['fire', 'Hard drop'], ['alt', 'Hold']],
    touch: [{ a: 'alt', label: 'Hold' }, { a: 'up', label: 'Turn' }, { a: 'fire', label: 'Drop' }], pad: true,
    story: { head: 'Tetris, 1984', body: ['By Alexey Pajitnov in Moscow, on a computer with no graphics.'], link: 'Four squares, endless nights.', sources: [['CNN: Tetris, the Soviet mind game', 'https://amp.cnn.com/cnn/style/article/tetris-video-game-history'], ['The Digital Antiquarian on Pajitnov', 'https://www.filfre.net/tag/pajitnov/page/2/']] },
    postcard: 'First snow over the computing centre', load: () => import('../games/blockverse'), world: () => import('../world/blockverse'), face: 'Russo One',
  },
  {
    id: 'serpent', name: 'Serpent', place: 'The Atlantic', country: 'International', year: '1976', lat: 34, lon: -36, color: '#2be8a0', deep: '#05372f',
    tagline: 'Eat, grow, survive.',
    modes: [{ id: 'classic', name: 'Classic', blurb: 'Three lives' }, { id: 'survival', name: 'Survival', blurb: 'One life' }],
    par: 3500, tourPar: 1200,
    steps: [{ title: 'Eat the light', text: 'Eat fast to multiply.' }, { title: 'Dash', text: 'Hold fire. Orbs count double.' }, { title: 'Edges', text: 'No border: you wrap. Border: solid.' }],
    keys: [['up', 'Up'], ['right', 'Right'], ['down', 'Down'], ['left', 'Left'], ['fire', 'Dash (hold)']],
    touch: [{ a: 'fire', label: 'Dash' }], pad: true,
    story: { head: 'Blockade, 1976, and Snake, 1997', body: ['Born in San Diego. Made famous by Nokia in Finland.'], link: 'San Diego to Finland.', sources: [['Wikipedia: Blockade', 'https://en.wikipedia.org/wiki/Blockade_(video_game)'], ['Nokia: Ten facts about Snake', 'https://blogs.windows.com/devices/2012/02/02/snake-charmed-10-fascinating-facts-about-the-worlds-most-popular-game/']] },
    postcard: 'Night swim, somewhere between two shores', load: () => import('../games/serpent'), world: () => import('../world/serpent'), face: 'Berkshire Swash',
  },
  {
    id: 'prism', name: 'Prism Breaker', place: 'California', country: 'United States', year: '1976', lat: 37.3, lon: -121.9, color: '#ff8a3d', deep: '#4a1259',
    tagline: 'Break every brick.',
    modes: [{ id: 'arcade', name: 'Arcade', blurb: 'Eight levels' }, { id: 'rush', name: 'Two-minute rush', blurb: '2:00', seconds: 120 }],
    par: 5000, tourPar: 1300,
    steps: [{ title: 'Move the paddle', text: 'Mouse, finger or arrow keys.' }, { title: 'Chain bricks', text: 'More breaks, more points.' }, { title: 'Know your bricks', text: 'Dots: hits left. Circle: bomb.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['fire', 'Launch']],
    touch: [], pad: false,
    story: { head: 'Breakout, 1976', body: ['Steve Wozniak built the prototype in about four days.'], link: 'It inspired Space Invaders two years later.', sources: [['The Strong National Museum of Play', 'https://www.museumofplay.org/?p=8804'], ['Den of Geek: The story of Breakout', 'https://www.denofgeek.com/games/the-story-of-breakout']] },
    postcard: 'Coast road, sun going down in stripes', load: () => import('../games/prism'), world: () => import('../world/prism'), face: 'Monoton',
  },
];
export const GAME: Record<GameId, GameMeta> = Object.fromEntries(GAMES.map((g) => [g.id, g])) as any;
export const DIFFICULTY = ['Easy', 'Normal', 'Hard'];
