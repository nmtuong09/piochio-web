// Luật "nghe tên khối rồi chạm", hàm thuần. Không đếm ngược, không báo thua: chạm sai thì thử lại.

export interface Play {
  readonly round: number;
  /** "wrong" là vừa chạm sai, vẫn chạm tiếp được. */
  readonly result: "asking" | "wrong" | "right";
  readonly done: boolean;
}

export const newPlay = (): Play => ({ round: 0, result: "asking", done: false });

/** Chạm khối số `pick` khi đang tìm `rounds[round]`. */
export function pickShape(play: Play, rounds: readonly number[], pick: number): Play {
  if (play.done || play.result === "right") return play;
  return { ...play, result: pick === rounds[play.round] ? "right" : "wrong" };
}

/** Sang lượt sau khi đã chạm đúng. */
export function nextRound(play: Play, rounds: readonly number[]): Play {
  if (play.done || play.result !== "right") return play;
  if (play.round + 1 >= rounds.length) return { ...play, done: true };
  return { round: play.round + 1, result: "asking", done: false };
}
