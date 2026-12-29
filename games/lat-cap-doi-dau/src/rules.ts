// Luật lật cặp hai đội, hàm thuần.

export const PAIRS = 6;

export interface Card {
  readonly pair: number;
  readonly text: string;
}

export interface Play {
  readonly cards: readonly Card[];
  readonly open: readonly number[];
  readonly found: readonly number[];
  readonly turn: 0 | 1;
  readonly scores: readonly [number, number];
}

/** Trộn Fisher–Yates; `random` truyền vào để kiểm được. */
function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function newPlay(
  pairs: readonly [string, string][],
  random: () => number = Math.random,
): Play {
  const chosen = shuffle(
    pairs.map((_, i) => i),
    random,
  ).slice(0, PAIRS);
  const cards = chosen.flatMap((pair) =>
    (pairs[pair] as [string, string]).map((text) => ({ pair, text })),
  );
  return { cards: shuffle(cards, random), open: [], found: [], turn: 0, scores: [0, 0] };
}

export const done = (play: Play) => play.found.length === PAIRS;

/** Hai thẻ đang ngửa mà không cùng cặp: chờ úp lại rồi đổi lượt. */
export const missed = (play: Play) => play.open.length === 2;

export function flip(play: Play, index: number): Play {
  const card = play.cards[index];
  if (!card || missed(play) || play.open.includes(index) || play.found.includes(card.pair)) {
    return play;
  }
  const [first] = play.open;
  if (first === undefined) return { ...play, open: [index] };
  if (play.cards[first]?.pair !== card.pair) return { ...play, open: [first, index] };
  const scores: [number, number] = [...play.scores];
  scores[play.turn] += 1;
  // Đúng cặp thì được lật tiếp.
  return { ...play, open: [], found: [...play.found, card.pair], scores };
}

export const pass = (play: Play): Play =>
  missed(play) ? { ...play, open: [], turn: play.turn === 0 ? 1 : 0 } : play;
