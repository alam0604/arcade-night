# ARCADIA: One World. Infinite Play.

Six arcade games from six places, rebuilt from scratch and joined into one trip around the world.

| Game | Home | Inspired by |
| --- | --- | --- |
| Neon Invaders | Tokyo | Space Invaders, 1978 |
| Blockverse | Moscow | Tetris, 1984 |
| Serpent | Chengdu | Blockade, 1976, and Nokia's Snake, 1997, retold with a jade dragon |
| Prism Breaker | California | Breakout, 1976 |
| Astral Alchemy | Queensland | Fruit Ninja, 2010 (Brisbane) |
| Paper Wings | Kyoto | The oldest known book of recreational origami, 1797, and Flappy Bird, 2013 |

Each game is played inside its own 3D world, built in code with Three.js:

- **Neon Invaders**: a rainy voxel Tokyo on dark water, with a pagoda, a cherry tree and Mount Fuji behind.
- **Blockverse**: a puzzle machine with working dials and gears, among constructivist towers and space-age monuments.
- **Serpent**: a miniature kingdom on a floating island. It becomes forest, autumn, twilight, winter and heaven while you play, and a small jade dragon grows through four ages.
- **Prism Breaker**: glass bricks in a 1980s arcade hall that opens onto a striped sunset.
- **Astral Alchemy**: a candlelit observatory adrift among galaxies, whose walls dissolve into a palace above the clouds.
- **Paper Wings**: a world of cut and folded paper seen straight on. Sakura Valley, the Paper Village, the Floating Kingdom and the Moonlit Garden, each sheet dropping a shadow on the one behind it.

All artwork, music and code here is original. ARCADIA is not affiliated with the makers of the games it celebrates.


## Two sites from one codebase

- **ARCADIA**: https://alam0604.github.io/arcade-night/
- **ARCADIA Endless**: https://alam0604.github.io/arcade-night/endless/

The endless site has no levels, waves, modes, difficulty choice or tour. Every game is one run on one shared curve (`heat` in `src/engine/base.ts`): gentle at first, difficult at two minutes, very difficult at four and a half, and still rising after that. It keeps its own save. `npm run build` builds both, and `npm run dev:endless` runs it locally.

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

- **Six complete games** with modes, three difficulties, touch and remappable keys, pause, full screen, music and effects.
- **World tour.** Six timed stops. One score out of 1,000 per stop, a stamp per stop and a card to share.
- **Arcade passport.** A pixel world map, six stamps, six postcards, and a sourced history of each game.
- **Progression.** XP, titles, 27 badges, three daily challenges and one weekly, five themes (one is secret).
- **Unlockables.** Blades and birds, earned by playing.
- **A short film** on a first visit to each world.
- **Rankings** saved on the device, and labelled that way. No invented players.
- **Booth mode** at `#/booth`: attract screen, three-letter initials, five 45-second legs, a high-score board, and a reset when someone walks away.

## How the games work

**Neon Invaders.** Five formations, each a pure function of enemy index and time. Every third wave is a boss with three phases. Kills in a chain raise a multiplier to x8. The fewer enemies remain, the faster they move, as in 1978.

**Blockverse.** Seven-piece bag, wall kicks, ghost, hold, five-piece queue, lock delay, combos and back-to-back bonuses. Classic and two-minute modes.

**Serpent.** Grid logic with interpolated drawing. Four arenas, drifting jellyfish, dash for double points, three temporary powers. Classic and survival modes.

**Prism Breaker.** Eight handmade levels stored as text, six brick types, multiball, wide paddle, laser, slow, piercing. The ball is substepped so it cannot pass through a brick.

**Astral Alchemy.** A swipe is tested as a line between the last two pointer positions, not as a point, so a fast cut cannot skip over a fruit. Ten gemstone fruits carry elements. Cut two that react within 1.1 seconds and one of five reactions fires: Supernova, Life Bloom, Golden Transmutation, Cosmic Storm or Frozen Time. Combos and reactions fill seven moons, and the seventh starts an Astral Awakening, twelve seconds of double points with no curses. Curses are dark crystals and black holes, which bend the paths of nearby fruit. Modes are Classic, Survival and Zen.

The observatory and the palace are full 3D models in `src/world/halls.ts`, drawn once when the world opens and kept as textures, so detail and shadows there cost nothing during play. Only what moves is drawn live: rings, books, bottles, crystals, fruit and light. Every fruit half exists from the start and is reused. All gems share one material in `src/world/gems.ts`, which fakes refraction and paints each interior in the shader.

**Serpent, Rise of the Jade Dragon.** The rules live on a grid of whole numbers and know nothing about drawing (`src/games/serpent.ts`, `src/games/jade/`). The body is a ring buffer, each cell counts how many parts lie on it, and a list of free cells is kept up to date, so a turn costs the same at any length and food never needs random retries. Turning solid again after a ghost power waits until there is room. Portals, rebirth and the bonus worlds always leave a legal next step. `tests/jade.test.ts` compares the fast bookkeeping with a slow recount while bots play all modes.

The dragon on screen is one mesh. Each cell of the body is a copy of a short straight pipe that the graphics card bends along the path, so neighbours meet exactly and no geometry is rebuilt (`src/world/jade/tube.ts`). Five kingdoms share one island; only colours, light and the things around the board change. On medium quality it takes about 75 draw calls and 95,000 triangles, or 125,000 with a dragon of 210 cells, shadows included.

**Paper Wings.** One button to flap, and three forms to fold into. The dart is small and holds its line for a moment, then dives. The butterfly is light and drifts. Folding costs energy that comes back in crane form. The course depends only on a seed and the difficulty, so the daily flight is the same for everyone. A test searches the generated courses with the game's own physics, outlines, wind and moving gaps, and fails if a plain crane has no way through. Collisions use the drawn outline of each obstacle, not a box around it.

Eight power-ups, two at a time and one in the pocket. Five pairs of them fuse. Good flying fills a ribbon that wakes the phoenix for eight seconds. Seven events change the sky, and portals lead to three bonus worlds. Shields, slow time and the rest make a flight easier, but every gap can be passed by a plain crane: `tests/flight.test.ts` searches for a path through each mode to prove it. All rules run on the fixed step from one seed, so nothing depends on the frame rate. The code is in `src/games/wings.ts` and `src/games/flight/`.

Seven modes each keep their own record and ranking: Adventure, Classic, Chaos, Zen (never ranked), Hardcore, Daily and Treasure. Scores from before the power-ups are divided by ten and listed as older flights.

**Origami Sanctuary** (`#/sanctuary`). Every star caught in Paper Wings can be folded into a garden of ten kinds of pieces under three skies. Pieces can be dragged, or moved with the arrow keys, and give their stars back when put away. It is saved on the device. See `src/data/garden.ts` and `src/world/garden.ts`.

The bird is one square sheet. `src/world/crane.ts` holds its crease pattern once, and the crane, the dart, the butterfly and the page that shows the final score are the same 36 facets moved to other places. In `src/world/paper.ts` a builder finds the folds between facets and stores them as an attribute, so creases, pulp fibres and cut edges are drawn by one small material without line meshes. Scenery folds up from flat as it enters, in the vertex shader.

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

Cultural notes: signs use real words (遊 play, 夜市 night market, 桜 cherry, ИГРА game). The Soviet world draws on constructivist posters, Shukhov's lattice towers and early satellites, and uses no party or state symbols. The jade dragon is a new character, not a depiction of any deity. Its kingdoms borrow from Chinese painting, pagodas and moon gates.

## Structure

```
src/
  engine/      loop, phase machine, base class, collision, particles, audio
  games/       six game classes, sprites, bots
  state/       pure progression rules, saved store
  world/       3D stage, building kit and the six worlds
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
| Own physics, not Matter.js | Circles, boxes and swipes are all these games need |
| Zustand with localStorage | Saves progress. Falls back to memory if storage is blocked |
| Web Audio synthesis | Every sound and tune is generated, so there are no audio files |
| Hash router | Works on any static host and from a single file |

### Performance

- Simulation runs at a fixed 120 Hz in an accumulator and draws once per animation frame.
- Per-frame state stays out of React. The score panel is written to the page about ten times a second.
- Bullets, enemies, pickups and particles are pooled. Glows, tiles, boards and backdrops are drawn once and reused.
- First load is about 195 KB of script, gzipped. Three.js (about 150 KB) and each world (6 to 8 KB) load when a game is opened.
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
