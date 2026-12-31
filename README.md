# ARCADIA: One World. Infinite Play.

Five arcade games from five places, rebuilt from scratch and joined into one trip around the world.

| Game | Home | Inspired by |
| --- | --- | --- |
| Neon Invaders | Tokyo | Space Invaders, 1978 |
| Royal Strike | South Asia | Carrom, traditional |
| Blockverse | Moscow | Tetris, 1984 |
| Serpent | The Atlantic (San Diego to Finland) | Blockade, 1976, and Nokia's Snake, 1997 |
| Prism Breaker | California | Breakout, 1976 |

All artwork, music and code here is original. ARCADIA is not affiliated with the makers of the games it celebrates.

## Run it

Node 20 or newer.

```bash
npm install
npm run dev           # http://localhost:5173
npm test              # unit tests, plus bots that play full games
npm run build         # static site in dist/
npm run build:single  # one self-contained HTML file in dist-single/
```

## What is in it

- **Five complete games** with modes, three difficulties, touch and remappable keys, pause, full screen, music and effects.
- **Around the World in Five Games.** Five timed legs, one score out of 5,000, a stamp per stop and a card to share.
- **Arcade passport.** A pixel world map, five stamps, five postcards, and a sourced history of each game.
- **Progression.** XP, titles, 18 badges, three daily challenges and one weekly, five themes (one is secret).
- **Rankings** saved on the device, and labelled that way. No invented players.
- **Booth mode** at `#/booth`: attract screen, three-letter initials, five 45-second legs, a high-score board, and a reset when someone walks away.

## How the games work

**Neon Invaders.** Five formations, each a pure function of enemy index and time. Every third wave is a boss with three phases. Kills in a chain raise a multiplier to x8. The fewer enemies remain, the faster they move, as in 1978.

**Royal Strike.** Disc physics with friction, cushions, impulse collisions and pockets, three substeps per 120 Hz step. Rules are one pure function, `resolveStrike`: turns, the queen and her cover, striker fouls with a penalty coin, and no finishing before the queen is settled. The computer picks shots by ghost-coin aiming and is given more or less error by difficulty. Simplifications from federation rules: a striker foul always ends the turn, and thumbing restrictions are not modelled.

**Blockverse.** Seven-piece bag, wall kicks, ghost, hold, five-piece queue, lock delay, combos and back-to-back bonuses. Classic and two-minute modes.

**Serpent.** Grid logic with interpolated drawing. Four arenas, drifting jellyfish, dash for double points, three temporary powers. Classic and survival modes.

**Prism Breaker.** Eight handmade levels stored as text, six brick types, multiball, wide paddle, laser, slow, piercing. The ball is substepped so it cannot pass through a brick.

## Scoring across games

```
rating = 1000 × (1 − 2^(−score / par))
```

Par scores 500 and each further par halves the distance to 1,000, so one runaway game cannot decide a tour. Pars live in `src/data/games.ts`. They were set from bot runs and judgement, so expect to adjust them once real people have played.

## Structure

```
src/
  engine/      loop, phase machine, base class, collision, particles, audio
  games/       five game classes, carrom rules, sprites, bots
  state/       pure progression rules, saved store
  data/        game list, stories, land mask
  ui/          cabinet, globe, map, stamps, share cards, dialogs
  pages/       home, tour, passport, rankings, profile, about, booth
tests/         collision, games, progression, persistence
```

A game is one class with `update(dt)` and `paint(ctx)`. To add one, extend `BaseGame` and add an entry to `src/data/games.ts`.

### Choices

| Choice | Why |
| --- | --- |
| React, TypeScript, Vite, Tailwind | Fast to build, small output, typed game state |
| Canvas 2D | Enough for these games, works everywhere |
| Own physics, not Matter.js | Carrom needs discs and four walls, which is about 60 lines |
| Zustand with localStorage | Saves progress. Falls back to memory if storage is blocked |
| Web Audio synthesis | Every sound and tune is generated, so there are no audio files |
| Hash router | Works on any static host and from a single file |

### Performance

- Simulation runs at a fixed 120 Hz in an accumulator and draws once per animation frame.
- Per-frame state stays out of React. The score panel is written to the page about ten times a second.
- Bullets, enemies, pickups and particles are pooled. Glows, tiles, boards and backdrops are drawn once and reused.
- Each game is its own chunk of 4 to 6 KB gzipped. First load is about 175 KB of script, gzipped.
- Particle count drops when frames run long, and starts lower on devices with four cores or fewer.
- Games pause when the tab is hidden or loses focus. Loops, listeners and audio are released on exit.

### Accessibility

Keyboard access and visible focus throughout, native dialogs, remappable keys, volume sliders, reduced motion (system or manual), and shapes or letters wherever colour carries meaning. The games themselves are not playable with a screen reader.

## Known limits

- Rankings are local. There is no server. Fair online boards would need one that replays a run from its seed and inputs before accepting a score.
- Challenge links carry the score in the address, so they are a friendly dare and not proof.
- Clearing browser data clears progress.

## Deploy

`dist/` is a plain static site with relative paths. Drop it on Vercel, Netlify, Cloudflare Pages or any web server. For GitHub Pages, set Settings > Pages > Source to GitHub Actions and run the **Deploy to GitHub Pages** workflow.

For an event with no internet, run `npm run build:single` and open the HTML file at `#/booth`.

## Credits

Coastlines: Natural Earth, public domain. Typefaces: Bungee, Sora and Jersey 10, SIL Open Font License. Sources for the history are linked in the passport. Built with Claude.

MIT licence, see [LICENSE](LICENSE). Hackathon notes are in [docs/SUBMISSION.md](docs/SUBMISSION.md).
