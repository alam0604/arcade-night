import type { Stage } from '../world/stage';
import type { World } from '../world/world';
import type { Action, BaseGame, GameEnv, GameOptions } from '../engine/base';

export type GameId = 'slice' | 'wings' | 'fury' | 'rush' | 'invaders' | 'carrom' | 'blockverse' | 'serpent' | 'prism';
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
  /** One line for the first-visit film. */
  film: string;
  /** HUD name of the meter, for games that have one. */
  meter?: string;
}

/** Listed in tour order, starting in Tokyo and ending in California. */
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
    postcard: 'Lantern street, after the last train', load: () => import('../games/invaders'), world: () => import('../world/invaders'), face: 'Dela Gothic One', film: 'They come down with the neon.',
  },
  {
    id: 'wings', name: 'Lantern Wings', place: 'Hội An', country: 'Vietnam', year: '2013', lat: 15.9, lon: 108.3, color: '#ffb25c', deep: '#3a2a5c',
    tagline: 'Two worlds, one small bird.',
    modes: [{ id: 'journey', name: 'Journey', blurb: 'Fly as far as you can' }, { id: 'short', name: 'Two-minute flight', blurb: '2:00', seconds: 120 }],
    par: 3200, tourPar: 1700,
    steps: [{ title: 'Tap to flap', text: 'Space, click or tap.' }, { title: 'Switch worlds', text: 'X or the button. Some walls exist only by day, some only by night.' }, { title: 'Read the colour', text: 'Orange walls are day, blue walls are spirit. Faded means safe.' }],
    keys: [['fire', 'Flap'], ['special', 'Switch worlds']],
    touch: [{ a: 'special', label: 'Switch' }], pad: false,
    story: { head: 'Flappy Bird, 2013', body: ['By Dong Nguyen of Hanoi. He took it down at the height of its fame, worried it was too addictive.'], link: 'Made by one person, played by everyone.', sources: [['Guinness World Records', 'https://www.guinnessworldrecords.com/world-records/381576-first-app-to-be-withdrawn-after-topping-the-apple-app-store-chart'], ['Wikipedia: Flappy Bird', 'https://www.wikipedia.org/wiki/Flappy_Bird']] },
    postcard: 'River full of lanterns, none of them ours', load: () => import('../games/wings'), world: () => import('../world/wings'), face: 'Charm', film: 'By day a river town. By night, another one.', meter: 'Spirit',
  },
  {
    id: 'slice', name: 'Tropical Slice', place: 'Queensland', country: 'Australia', year: '2010', lat: -17, lon: 145.6, color: '#ffc02e', deep: '#07494c',
    tagline: 'One blade, four elements.',
    modes: [{ id: 'classic', name: 'Classic', blurb: 'Three misses' }, { id: 'time', name: 'Time attack', blurb: '1:30', seconds: 90 }, { id: 'zen', name: 'Zen', blurb: 'No stones', seconds: 120 }],
    par: 9000, tourPar: 4500,
    steps: [{ title: 'Swipe to cut', text: 'Cut three or more in one swipe for a bonus. Leave the ember stones.' }, { title: 'Catch an element', text: 'Fire bursts, ice slows, lightning jumps, wind sweeps.' }, { title: 'Follow the recipe', text: 'Cut the three fruits shown for a fruit storm.' }],
    keys: [['left', 'Move blade'], ['up', 'Move blade'], ['fire', 'Hold to cut']],
    touch: [], pad: false,
    story: { head: 'Fruit Ninja, 2010', body: ['Made in Brisbane by Halfbrick, sparked by a late-night advert for kitchen knives.'], link: 'A studio saved by fruit.', sources: [['Halfbrick: five years of Fruit Ninja', 'https://halfbrick.com/blog/fruit-ninja-celebrates-5th-anniversary-with-biggest-update-ever'], ['Wikipedia: Halfbrick Studios', 'https://en.wikipedia.org/wiki/Halfbrick_Studios']] },
    postcard: 'Mango season. Bring a towel', load: () => import('../games/slice'), world: () => import('../world/slice'), face: 'Chango', film: 'The forest throws. You catch.', meter: 'Element',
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
    postcard: 'Monsoon evening, lamp lit, board out', load: () => import('../games/carrom'), world: () => import('../world/carrom'), face: 'Rozha One', film: 'One lamp, one board, nine coins each.',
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
    postcard: 'First snow over the computing centre', load: () => import('../games/blockverse'), world: () => import('../world/blockverse'), face: 'Russo One', film: 'The machine never stops dealing.',
  },
  {
    id: 'fury', name: 'Nordic Fury', place: 'Lapland', country: 'Finland', year: '2009', lat: 67.5, lon: 26, color: '#7de0ff', deep: '#0e2450',
    tagline: 'Small guardians, big landings.',
    modes: [{ id: 'journey', name: 'Journey', blurb: 'Twelve scenes' }],
    par: 4800, tourPar: 1500,
    steps: [{ title: 'Pull and let go', text: 'The dots show the exact flight.' }, { title: 'Tap in the air', text: 'Every guardian has one power.' }, { title: 'Look around', text: 'Drag the sky to turn the scene.' }],
    keys: [['up', 'Aim up'], ['down', 'Aim down'], ['right', 'Pull harder'], ['fire', 'Launch, then power'], ['alt', 'Start again']],
    touch: [], pad: false,
    story: { head: 'Angry Birds, 2009', body: ['Made in Espoo by Rovio. It was the studio’s 52nd game.'], link: 'Fifty-one tries, then this.', sources: [['Wikipedia: Rovio Entertainment', 'https://www.wikipedia.com/wiki/Rovio_Stars'], ['TNW: Inside the nest', 'https://thenextweb.com/insider/2012/12/21/inside-the-nest-how-angry-birds-catapulted-rovio-to-the-stars-and-what-happens-next/']] },
    postcard: 'The sky was green all night', load: () => import('../games/fury'), world: () => import('../world/fury'), face: 'Metamorphous', film: 'The imps built it. The guardians disagree.',
  },
  {
    id: 'rush', name: 'Nordic Rush', place: 'Copenhagen', country: 'Denmark', year: '2012', lat: 55.7, lon: 12.6, color: '#ff5a4a', deep: '#173a5e',
    tagline: 'Five districts, no brakes.',
    modes: [{ id: 'run', name: 'City run', blurb: 'Three lives' }, { id: 'dare', name: 'One life', blurb: 'No second chance' }],
    par: 7000, tourPar: 3200,
    steps: [{ title: 'Swipe or arrows', text: 'Change lane, jump, slide.' }, { title: 'Parkour spots', text: 'On a glowing pad, press X or double tap.' }, { title: 'Pick your way', text: 'At a sign, left and right lanes lead to different districts.' }],
    keys: [['left', 'Left lane'], ['right', 'Right lane'], ['up', 'Jump'], ['down', 'Slide'], ['special', 'Parkour']],
    touch: [{ a: 'special', label: 'Parkour' }], pad: false,
    story: { head: 'Subway Surfers, 2012', body: ['Made in Denmark by SYBO of Copenhagen with Kiloo of Aarhus.'], link: 'Two studios, one very long train.', sources: [['Wikipedia: SYBO', 'https://www.Wikipedia.org/wiki/SYBO'], ['Wikipedia: Kiloo', 'https://en.wikipedia.com/wiki/Kiloo']] },
    postcard: 'Missed the train. Ran on top of it', load: () => import('../games/rush'), world: () => import('../world/rush'), face: 'Lilita One', film: 'The whole city is a shortcut.', meter: 'Parkour',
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
    postcard: 'Night swim, somewhere between two shores', load: () => import('../games/serpent'), world: () => import('../world/serpent'), face: 'Berkshire Swash', film: 'Something hungry lives in the grass.',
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
    postcard: 'Coast road, sun going down in stripes', load: () => import('../games/prism'), world: () => import('../world/prism'), face: 'Monoton', film: 'Last light on the coast road.',
  },
];
export const GAME: Record<GameId, GameMeta> = Object.fromEntries(GAMES.map((g) => [g.id, g])) as any;
export const DIFFICULTY = ['Easy', 'Normal', 'Hard'];
/** The worlds shown as live models on the arcade page. */
export const FRESH: GameId[] = ['slice', 'wings', 'fury', 'rush'];
/** Five short stops for an unattended event machine. */
export const BOOTH: GameId[] = ['slice', 'wings', 'rush', 'invaders', 'prism'];
export const ALL: GameId[] = GAMES.map((g) => g.id);
