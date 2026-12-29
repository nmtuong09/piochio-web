// Luật kéo co, hàm thuần. Vị trí dây âm là nghiêng về đội 1, dương là về đội 2.

export const WIN = 4;

export interface Play {
  readonly question: number;
  readonly total: number;
  readonly rope: number;
  readonly scores: readonly [number, number];
  /** Đội đã trả lời sai câu này thì chờ câu sau. */
  readonly locked: readonly [boolean, boolean];
  /** Đội giành được câu này; "none" là cả hai đội sai. */
  readonly taken: 0 | 1 | "none" | null;
  readonly done: boolean;
}

export const newPlay = (total: number): Play => ({
  question: 0,
  total,
  rope: 0,
  scores: [0, 0],
  locked: [false, false],
  taken: null,
  done: false,
});

export function answer(play: Play, team: 0 | 1, right: boolean): Play {
  if (play.done || play.taken !== null || play.locked[team]) return play;
  if (!right) {
    const locked: [boolean, boolean] = [...play.locked];
    locked[team] = true;
    return { ...play, locked, taken: locked[0] && locked[1] ? "none" : null };
  }
  const scores: [number, number] = [...play.scores];
  scores[team] += 1;
  return { ...play, scores, rope: play.rope + (team === 0 ? -1 : 1), taken: team };
}

/** Kéo đủ nấc hoặc hết câu thì xong. */
export function next(play: Play): Play {
  if (play.done || play.taken === null) return play;
  if (Math.abs(play.rope) >= WIN || play.question + 1 >= play.total) return { ...play, done: true };
  return { ...play, question: play.question + 1, locked: [false, false], taken: null };
}
