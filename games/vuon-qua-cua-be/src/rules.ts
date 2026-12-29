// Luật đếm quả, hàm thuần: không có thua, đếm sai thì làm lại cùng số.

/** Mười lượt: đủ các số từ 1 đến 10, số nhỏ trước. */
export const ROUNDS = [2, 3, 1, 4, 5, 6, 8, 7, 9, 10];
export const APPLES = 10;

export const NUMBERS = ["", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

export interface Play {
  readonly round: number;
  /** Các quả đang nằm trong giỏ. */
  readonly basket: readonly number[];
  readonly answered: "right" | "more" | "less" | null;
  readonly done: boolean;
}

export const newPlay = (): Play => ({ round: 0, basket: [], answered: null, done: false });

export const wanted = (play: Play) => ROUNDS[play.round] as number;

/** Chạm quả trên cây thì vào giỏ, chạm lại thì về cây. */
export function toggle(play: Play, apple: number): Play {
  if (play.done || play.answered === "right" || apple < 0 || apple >= APPLES) return play;
  const basket = play.basket.includes(apple)
    ? play.basket.filter((other) => other !== apple)
    : [...play.basket, apple];
  return { ...play, basket, answered: null };
}

export function check(play: Play): Play {
  if (play.done || play.answered === "right") return play;
  const count = play.basket.length;
  const answered = count === wanted(play) ? "right" : count < wanted(play) ? "more" : "less";
  return { ...play, answered };
}

export function next(play: Play): Play {
  if (play.done || play.answered !== "right") return play;
  if (play.round + 1 >= ROUNDS.length) return { ...play, done: true };
  return { round: play.round + 1, basket: [], answered: null, done: false };
}
