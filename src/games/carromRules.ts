/** Carrom turn rules as pure functions. House rules follow the federation game, simplified where noted. */
export type Pocketed = 'W' | 'B' | 'Q' | 'S';
export type QueenState = 'board' | 'pending' | 0 | 1;
export interface MatchState { turn: 0 | 1; left: [number, number]; queen: QueenState }
export interface StrikeResult { state: MatchState; back: Pocketed[]; again: boolean; foul: string | null; covered: boolean; own: number; winner: 0 | 1 | null; msg: string }

export const newMatch = (): MatchState => ({ turn: 0, left: [9, 9], queen: 'board' });

export function resolveStrike(s: MatchState, got: Pocketed[]): StrikeResult {
  const me = s.turn, op = (1 - me) as 0 | 1, mine: Pocketed = me === 0 ? 'W' : 'B', theirs: Pocketed = me === 0 ? 'B' : 'W';
  const count = (p: Pocketed) => got.filter((g) => g === p).length;
  const n = count(mine), m = count(theirs), q = count('Q') > 0, scratch = count('S') > 0;
  const left: [number, number] = [...s.left];
  left[me] -= n; left[op] -= m;
  let queen: QueenState = s.queen, again = n > 0, foul: string | null = null, covered = false, msg = '';
  const back: Pocketed[] = [];
  const returnQueen = () => { queen = 'board'; back.push('Q'); };

  if (scratch) {
    foul = 'Striker pocketed'; again = false;
    for (let i = 0; i < n; i++) back.push(mine);
    left[me] += n;
    if (left[me] < 9) { left[me]++; back.push(mine); } // one coin penalty
    if (q || s.queen === 'pending') returnQueen();
  } else if (q) {
    if (n > 0) { queen = me; covered = true; msg = 'Queen covered'; }
    else if (s.left[me] === 9) { returnQueen(); again = false; msg = 'Pocket one of your coins before the queen'; }
    else { queen = 'pending'; again = true; msg = 'Queen down. Now cover her'; }
  } else if (s.queen === 'pending') {
    if (n > 0) { queen = me; covered = true; msg = 'Queen covered'; }
    else { returnQueen(); again = false; msg = 'No cover, the queen returns'; }
  }
  const settled = () => queen === 0 || queen === 1;
  // Clearing your last coin before the queen is settled is not allowed: the coin comes back.
  if (left[me] === 0 && !settled()) { left[me] = 1; back.push(mine); foul ??= 'Last coin before the queen'; again = false; if ((queen as QueenState) === 'pending') returnQueen(); }
  if (left[op] === 0 && !settled()) { left[op] = 1; back.push(theirs); }
  const winner = left[me] === 0 ? me : left[op] === 0 ? op : null;
  if (!msg && m > 0 && n === 0) msg = "That was the other player's coin";
  return { state: { turn: again ? me : op, left, queen }, back, again, foul, covered, own: scratch ? 0 : n, winner, msg };
}
