# ARCADIA: One World. Infinite Play.

Nine arcade games from nine places, rebuilt from scratch and joined into one trip around the world.

| Game | Home | Inspired by |
| --- | --- | --- |
| Neon Invaders | Tokyo | Space Invaders, 1978 |
| Royal Strike | South Asia | Carrom, traditional |
| Blockverse | Moscow | Tetris, 1984 |
| Serpent | The Atlantic (San Diego to Finland) | Blockade, 1976, and Nokia's Snake, 1997 |
| Prism Breaker | California | Breakout, 1976 |
| Tropical Slice | Queensland | Fruit Ninja, 2010 (Brisbane) |
| Lantern Wings | Hội An | Flappy Bird, 2013 (Hanoi) |
| Nordic Fury | Lapland | Angry Birds, 2009 (Espoo) |
| Nordic Rush | Copenhagen | Subway Surfers, 2012 (Copenhagen and Aarhus) |

Each game is played inside its own 3D world, built in code with Three.js:

- **Neon Invaders**: a rainy voxel Tokyo on dark water, with a pagoda, a cherry tree and Mount Fuji behind.
- **Royal Strike**: an engraved carrom board in a haveli courtyard at lamp-lighting time.
- **Blockverse**: a puzzle machine with working dials and gears, among constructivist towers and space-age monuments.
- **Serpent**: a floating forest island with a running stream, day and night, and a serpent with a face.
- **Prism Breaker**: glass bricks in a 1980s arcade hall that opens onto a striped sunset.
- **Tropical Slice**: a rainforest clearing with waterfalls and floating islands, passing from day to sunset, moonlight and dawn.
- **Lantern Wings**: a river town, rice terraces, bamboo and limestone islands, each in a day and a spirit version.
- **Nordic Fury**: a snowy valley under the northern lights, with twelve structures to knock down.
- **Nordic Rush**: a stylised Copenhagen in five connected districts.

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

- **Nine complete games** with modes, three difficulties, touch and remappable keys, pause, full screen, music and effects.
- **World tour.** Nine timed stops, or a four-stop route through the newest worlds. One score out of 1,000 per stop, a stamp per stop and a card to share.
- **Arcade passport.** A pixel world map, nine stamps, nine postcards, and a sourced history of each game.
- **Progression.** XP, titles, 26 badges, three daily challenges and one weekly, five themes (one is secret).
- **Unlockables.** Blades, birds, runners, outfits, hoverboards and scenes, earned by playing.
- **Live models** of the four newest worlds on the arcade page, and a short film on a first visit.
- **Rankings** saved on the device, and labelled that way. No invented players.
- **Booth mode** at `#/booth`: attract screen, three-letter initials, five 45-second legs, a high-score board, and a reset when someone walks away.

## How the games work

**Neon Invaders.** Five formations, each a pure function of enemy index and time. Every third wave is a boss with three phases. Kills in a chain raise a multiplier to x8. The fewer enemies remain, the faster they move, as in 1978.

**Royal Strike.** Disc physics with friction, cushions, impulse collisions and pockets, three substeps per 120 Hz step. Rules are one pure function, `resolveStrike`: turns, the queen and her cover, striker fouls with a penalty coin, and no finishing before the queen is settled. The computer picks shots by ghost-coin aiming and is given more or less error by difficulty. Simplifications from federation rules: a striker foul always ends the turn, and thumbing restrictions are not modelled.

**Blockverse.** Seven-piece bag, wall kicks, ghost, hold, five-piece queue, lock delay, combos and back-to-back bonuses. Classic and two-minute modes.

**Serpent.** Grid logic with interpolated drawing. Four arenas, drifting jellyfish, dash for double points, three temporary powers. Classic and survival modes.

**Prism Breaker.** Eight handmade levels stored as text, six brick types, multiball, wide paddle, laser, slow, piercing. The ball is substepped so it cannot pass through a brick.

**Tropical Slice.** Cutting measures the distance from each fruit to the whole path of the blade, so a fast swipe cannot skip over one. Four timed elements, five recipes, golden fruit, and Classic, Time attack and Zen modes.

**Lantern Wings.** Two worlds share one course. Some walls are solid in only one of them, and switching costs energy that recharges. The generator never places two such walls closer than the meter can refill, and a test checks it.

**Nordic Fury.** Rigid bodies by Planck (a Box2D port). Wood, ice and stone differ in weight, grip and strength. The aiming dots use the same integration step as the engine, so they show the real flight. Five guardians with one power each, twelve scenes, one to three stars for accuracy, destruction and guardians left. Tests check that every scene stands still until hit and that every scene can be cleared.

**Nordic Rush.** Three lanes, generated in chunks around one lane that is always passable. Ramps and roofs, oncoming trains, four power-ups, forks that choose the next district, and wall runs, vaults and leaps that cost energy.

## Scoring across games

```
rating = 1000 × (1 − 2^(−score / par))
```

Par scores 500 and each further par halves the distance to 1,000, so one runaway game cannot decide a tour. Pars live in `src/data/games.ts`. They were set from bot runs and judgement, so expect to adjust them once real people have played.

## The 3D worlds

The game class stays the only source of truth. A `World` reads it once per frame and never writes to it, so the rules, scores and tests are the same as before the 3D version.

- `world/stage.ts` owns WebGL, bloom, shadows and resolution.
- `world/world.ts` has the camera shots (entry, menu, play), the mapping between game pixels and 3D space in both directions, debris and clean-up.
- `world/kit.ts` has the building tools: boxes baked into one draw call, instanced swarms, voxel models made from the pixel sprites, and particles that move on the graphics card.
- One file per world. If WebGL is missing, the original flat drawing takes over.

Graphics can be set to Low, Medium, High or Auto. Auto starts from the device and then adjusts: it lowers resolution first, then bloom, then shadows, and climbs back when there is room.

Cultural notes: signs use real words (遊 play, 夜市 night market, 桜 cherry, ИГРА game). The courtyard borrows cusped arches, marigold garlands and rangoli. The Soviet world draws on constructivist posters, Shukhov's lattice towers and early satellites, and uses no party or state symbols. The serpent is a friendly creature of its own, not a depiction of any deity.

## Structure

```
src/
  engine/      loop, phase machine, base class, collision, particles, audio
  games/       nine game classes, carrom rules, scenes, sprites, bots
  state/       pure progression rules, saved store
  world/       3D stage, building kit and the nine worlds, plus the arcade models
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
| Three.js, used directly | Per-frame control and instancing without a React layer in the loop |
| Own physics for most games | Carrom needs discs and four walls, which is about 60 lines |
| Planck for Nordic Fury | Stable stacks, joints and fast bodies need a real solver. It loads only with that game |
| Zustand with localStorage | Saves progress. Falls back to memory if storage is blocked |
| Web Audio synthesis | Every sound and tune is generated, so there are no audio files |
| Hash router | Works on any static host and from a single file |

### Performance

- Simulation runs at a fixed 120 Hz in an accumulator and draws once per animation frame.
- Per-frame state stays out of React. The score panel is written to the page about ten times a second.
- Bullets, enemies, pickups and particles are pooled. Glows, tiles, boards and backdrops are drawn once and reused.
- First load is about 195 KB of script, gzipped. Three.js (about 150 KB) and each world (6 to 11 KB) load when a game is opened. Nordic Fury also loads its physics engine (about 50 KB).
- A full scene is 40 to 80 draw calls.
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

Coastlines: Natural Earth, public domain. Typefaces: Bungee, Sora, Jersey 10 and one display face per world, SIL Open Font License. Sources for the history are linked in the passport. Built with Claude.

MIT licence, see [LICENSE](LICENSE). Hackathon notes are in [docs/SUBMISSION.md](docs/SUBMISSION.md).
