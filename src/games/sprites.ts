/** Original pixel art, drawn as bitmaps. '#' is the main colour, 'o' the light colour, '.' is empty. */
const kasa = [['....##....', '..######..', '.########.', '##########', '...oooo...', '...o##o...', '...oooo...', '..o....o..'], ['....##....', '..######..', '.########.', '##########', '...oooo...', '...o##o...', '...oooo...', '...o..o...']];
const moth = [['##......##', '###.oo.###', '####oo####', '.###oo###.', '..##oo##..', '.###oo###.', '.##....##.', '..........'], ['..........', '.##.oo.##.', '####oo####', '####oo####', '.###oo###.', '..##oo##..', '...#..#...', '..........']];
const mask = [['#........#', '##.####.##', '##########', '#oo####oo#', '#o.####.o#', '####oo####', '.#o#oo#o#.', '..######..'], ['.#......#.', '##.####.##', '##########', '#oo####oo#', '##o####o##', '####oo####', '.#oooooo#.', '..######..']];
const lantern = [['...oooo...', '..######..', '.########.', '.##oooo##.', '.##oooo##.', '.########.', '..######..', '...o..o...'], ['...oooo...', '..######..', '.########.', '.########.', '.##oooo##.', '.########.', '..######..', '....oo....']];
const ship = [['.....oo.....', '.....oo.....', '....####....', '....#oo#....', '...##oo##...', '...######...', '#..######..#', '#.########.#', '############', '##.##..##.##', '#...#..#...#']];
const boss = [['......oooooooo......', '....############....', '..################..', '.##################.', '###..####oo####..###', '##.oo.##oooo##.oo.##', '##.oo.##oooo##.oo.##', '###..####oo####..###', '####################', '.####.########.####.', '..##.o.######.o.##..', '..#..oo.####.oo..#..', '.....oo..##..oo.....', '......o..##..o......']];
export const SPRITES = { kasa, moth, mask, lantern, ship, boss } as const;
export type SpriteName = keyof typeof SPRITES;

const cache = new Map<string, HTMLCanvasElement>();
export function sprite(name: SpriteName, frame: number, main: string, light: string): HTMLCanvasElement {
  frame = Math.abs(frame) % SPRITES[name].length;
  const k = `${name}${frame}${main}${light}`;
  let c = cache.get(k);
  if (c) return c;
  const rows: readonly string[] = SPRITES[name][frame];
  c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext('2d')!;
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = ch === '#' ? main : light; g.fillRect(x, y, 1, 1); } }));
  cache.set(k, c);
  return c;
}
export function drawSprite(c: CanvasRenderingContext2D, n: SpriteName, frame: number, x: number, y: number, w: number, main: string, light: string) {
  const s = sprite(n, frame, main, light), h = (w * s.height) / s.width;
  c.imageSmoothingEnabled = false;
  c.drawImage(s, x - w / 2, y - h / 2, w, h);
  c.imageSmoothingEnabled = true;
}
/** Shared look for falling pickups: a letter as well as a colour. */
export function drawPickup(c: CanvasRenderingContext2D, x: number, y: number, letter: string, color: string) {
  c.fillStyle = '#0b0824'; c.fillRect(x - 13, y - 13, 26, 26);
  c.strokeStyle = color; c.lineWidth = 3; c.strokeRect(x - 13, y - 13, 26, 26);
  c.fillStyle = color; c.font = '18px Bungee, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(letter, x, y + 1); c.textBaseline = 'alphabetic';
}
