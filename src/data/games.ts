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
}

/** Listed in tour order: west from Tokyo, following the sun. */
export const GAMES: GameMeta[] = [
  {
    id: 'invaders', name: 'Neon Invaders', place: 'Tokyo', country: 'Japan', year: '1978', lat: 35.7, lon: 139.7, color: '#ff3d9a', deep: '#2a0b57',
    tagline: 'Hold the skyline against five formations and the Lantern King.',
    modes: [{ id: 'arcade', name: 'Arcade', blurb: 'Endless waves, a boss every third' }, { id: 'rush', name: 'Three-minute rush', blurb: 'Score all you can in 3:00', seconds: 180 }],
    par: 9000, tourPar: 5000,
    steps: [{ title: 'Steer and fire', text: 'Move left and right, hold fire. On touch, drag anywhere: the ship follows and fires by itself.' }, { title: 'Catch the letters', text: 'W upgrades your weapon, R fires faster, S adds a shield and N adds a Nova charge.' }, { title: 'Keep the chain', text: 'Kills in quick succession raise a multiplier up to x8. Diving enemies are worth double.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['fire', 'Fire (hold)'], ['special', 'Nova blast']],
    touch: [{ a: 'special', label: 'Nova' }], pad: false,
    story: { head: 'The invasion that filled Japan with arcades', body: ['Tomohiro Nishikado designed Space Invaders for Taito in 1978, building much of the hardware himself. One of his inspirations was Breakout, the American brick game that is the last stop on this tour.', 'The famous speed-up was an accident. With fewer aliens left to draw, the processor ran faster, and Nishikado kept it because it made the game tense. Neon Invaders does the same on purpose.', 'You may have heard that the game caused a shortage of 100-yen coins. It is a wonderful story, but it is a rumour.'], link: 'Breakout inspired Space Invaders, so Tokyo connects straight to California.', sources: [['CNN: How Japan changed video games', 'https://www.wral.com/how-japan-changed-video-games-forever/17110030/'], ['Wikipedia: Breakout', 'https://en.wikipedia.org/wiki/Breakout_(video_game)']] },
    postcard: 'Lantern street, after the last train', load: () => import('../games/invaders'),
  },
  {
    id: 'carrom', name: 'Royal Strike', place: 'South Asia', country: 'South Asia', year: 'Traditional', lat: 21, lon: 79, color: '#ffc25c', deep: '#5a2412',
    tagline: 'Flick, rebound, cover the queen. The family game, on a proper board.',
    modes: [{ id: 'ai', name: 'Against the house', blurb: 'One board versus the computer' }, { id: 'two', name: 'Two players', blurb: 'Pass and play on this device' }],
    par: 900, tourPar: 260,
    steps: [{ title: 'Place the striker', text: 'Slide it along your baseline, using the strip below the board or the left and right keys.' }, { title: 'Pull back and let go', text: 'Drag away from your target and release. On keys, up and down turn the aim, hold fire to charge, release to strike.' }, { title: 'Cover the queen', text: 'You play white. The red queen counts only if you pocket one of your own coins with her or on the next strike.' }],
    keys: [['left', 'Slide left'], ['right', 'Slide right'], ['up', 'Aim clockwise'], ['down', 'Aim counter-clockwise'], ['fire', 'Hold to charge, release to strike']],
    touch: [], pad: false,
    story: { head: 'A board on every verandah', body: ['Carrom is played in homes, clubs and cafes across India, Pakistan, Bangladesh, Sri Lanka and Nepal, and wherever families from the region have settled. It is widely described as Indian in origin, though nobody has traced its beginnings with certainty.', 'The International Carrom Federation was formed in Chennai, then Madras, in October 1988. It set shared rules, including a square playing surface of 73.5 to 74 cm.', 'The word means to strike and rebound. Players dust the board with fine powder so the coins glide.'], link: 'This is the only game on the tour that needs no electricity.', sources: [['Wikipedia: Carrom', 'https://en.wikipedia.org/wiki/Carrom'], ['ThePrint: Carrom, India’s favourite game', 'https://theprint.in/pageturner/excerpt/carrom-indias-favourite-game/2688634']] },
    postcard: 'Monsoon evening, lamp lit, board out', load: () => import('../games/carrom'),
  },
  {
    id: 'blockverse', name: 'Blockverse', place: 'Moscow', country: 'Soviet Union', year: '1984', lat: 55.75, lon: 37.6, color: '#8fa2ff', deep: '#101a52',
    tagline: 'Crystals fall. Order is temporary. Clear four at once.',
    modes: [{ id: 'classic', name: 'Classic', blurb: 'Speed rises every eight lines' }, { id: 'timed', name: 'Two-minute', blurb: 'Best score in 2:00', seconds: 120 }],
    par: 12000, tourPar: 2600,
    steps: [{ title: 'Fill whole rows', text: 'Move and turn each falling crystal. Complete rows vanish. Four rows at once pays best.' }, { title: 'Use the outline and hold', text: 'The outline shows where a piece will land. Hold saves one for later.' }, { title: 'Touch controls', text: 'Drag sideways to move, tap to turn, flick down to drop, flick up to hold.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['down', 'Soft drop'], ['up', 'Turn'], ['special', 'Turn back'], ['fire', 'Hard drop'], ['alt', 'Hold']],
    touch: [{ a: 'alt', label: 'Hold' }, { a: 'up', label: 'Turn' }, { a: 'fire', label: 'Drop' }], pad: true,
    story: { head: 'Four squares and a computer that could not draw', body: ['Alexey Pajitnov wrote Tetris in June 1984 while working at the Computing Centre of the Soviet Academy of Sciences in Moscow. He adapted a childhood pentomino puzzle, cutting the pieces from five squares to four.', 'His machine, an Elektronika 60, had no graphics, so the first blocks were made of text characters. The name joins the Greek for four with tennis, his favourite sport.', 'It spread on copied disks long before it was sold. Pajitnov earned little from it until 1996, when he and Henk Rogers founded a company to manage the rights.'], link: 'Pentominoes began as a mathematician’s puzzle. Play crossed borders that people could not.', sources: [['CNN: Tetris, the Soviet mind game', 'https://amp.cnn.com/cnn/style/article/tetris-video-game-history'], ['The Digital Antiquarian on Pajitnov', 'https://www.filfre.net/tag/pajitnov/page/2/']] },
    postcard: 'First snow over the computing centre', load: () => import('../games/blockverse'),
  },
  {
    id: 'serpent', name: 'Serpent', place: 'The Atlantic', country: 'International', year: '1976', lat: 34, lon: -36, color: '#2be8a0', deep: '#05372f',
    tagline: 'Grow longer in water that keeps getting smaller.',
    modes: [{ id: 'classic', name: 'Classic', blurb: 'Three lives, four arenas' }, { id: 'survival', name: 'Survival', blurb: 'One life, jellyfish keep coming' }],
    par: 3500, tourPar: 1200,
    steps: [{ title: 'Eat the light', text: 'Every orb makes you longer. Eat again within four seconds to build a multiplier.' }, { title: 'Dash for double', text: 'Hold fire to dash. Orbs eaten while dashing count twice, but energy runs out.' }, { title: 'Read the edges', text: 'In open water you wrap around. When the arena has a border, the edge is solid. G, S and M help for six seconds.' }],
    keys: [['up', 'Up'], ['right', 'Right'], ['down', 'Down'], ['left', 'Left'], ['fire', 'Dash (hold)']],
    touch: [{ a: 'fire', label: 'Dash' }], pad: true,
    story: { head: 'A game with two shores', body: ['It began in 1976 with Blockade, a two-player arcade game that Lane Hauck developed for Gremlin in San Diego. Each player left a trail and tried not to hit one.', 'In 1997 Taneli Armanto, a design engineer at Nokia in Finland, put a single-player version on the Nokia 6110. For many people it was the first game they ever carried in a pocket.', 'No one country owns it, so our stamp is issued in the middle of the Atlantic, between the two.'], link: 'San Diego to Finland, by way of everyone’s first phone.', sources: [['Wikipedia: Blockade', 'https://en.wikipedia.org/wiki/Blockade_(video_game)'], ['Nokia: Ten facts about Snake', 'https://blogs.windows.com/devices/2012/02/02/snake-charmed-10-fascinating-facts-about-the-worlds-most-popular-game/']] },
    postcard: 'Night swim, somewhere between two shores', load: () => import('../games/serpent'),
  },
  {
    id: 'prism', name: 'Prism Breaker', place: 'California', country: 'United States', year: '1976', lat: 37.3, lon: -121.9, color: '#ff8a3d', deep: '#4a1259',
    tagline: 'Eight glass walls, one ball, every colour on the way down.',
    modes: [{ id: 'arcade', name: 'Arcade', blurb: 'Eight handmade levels, then faster' }, { id: 'rush', name: 'Two-minute rush', blurb: 'Best score in 2:00', seconds: 120 }],
    par: 5000, tourPar: 1300,
    steps: [{ title: 'Keep it in the air', text: 'Move the paddle with the mouse, a finger or the arrow keys. Where the ball lands on the paddle sets its angle.' }, { title: 'Chain the glass', text: 'Every brick broken before the ball returns to you adds to the multiplier.' }, { title: 'Know your bricks', text: 'Dots show hits left. A circle explodes, a question mark drops a power-up, bolted steel never breaks.' }],
    keys: [['left', 'Move left'], ['right', 'Move right'], ['fire', 'Launch']],
    touch: [], pad: false,
    story: { head: 'The wall that helped shape a computer', body: ['Atari released Breakout in 1976, from a concept by Nolan Bushnell and Steve Bristow. Steve Jobs was given the prototype to build and brought in his friend Steve Wozniak, who worked through it in about four days.', 'It had no processor and no program, only logic chips. Atari found Wozniak’s design too compact to manufacture and built its own version.', 'Wozniak has said that those four days shaped the Apple II, including its colour graphics, sound and paddles.'], link: 'Two years later, in Tokyo, it inspired Space Invaders. The tour ends where it began.', sources: [['The Strong National Museum of Play', 'https://www.museumofplay.org/?p=8804'], ['Den of Geek: The story of Breakout', 'https://www.denofgeek.com/games/the-story-of-breakout']] },
    postcard: 'Coast road, sun going down in stripes', load: () => import('../games/prism'),
  },
];
export const GAME: Record<GameId, GameMeta> = Object.fromEntries(GAMES.map((g) => [g.id, g])) as any;
export const DIFFICULTY = ['Easy', 'Normal', 'Hard'];
