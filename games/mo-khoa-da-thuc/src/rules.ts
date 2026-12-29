// Luật mở khoá, hàm thuần: chọn các bước biến đổi theo đúng thứ tự.

/** [biểu thức, ba bước đúng theo thứ tự, gợi ý] */
export type Lock = [expression: string, steps: string[], hint: string];

export interface Play {
  readonly lock: number;
  /** Số bước đã xếp đúng ở khoá hiện tại. */
  readonly step: number;
  readonly mistakes: number;
  readonly wrong: boolean;
  readonly done: boolean;
}

export const newPlay = (): Play => ({ lock: 0, step: 0, mistakes: 0, wrong: false, done: false });

/** Thứ tự bày ba thẻ: không bao giờ trùng thứ tự đúng, và giống nhau mỗi lần chơi. */
export const cardOrder = (lock: number): number[] =>
  [
    [2, 0, 1],
    [1, 2, 0],
    [2, 1, 0],
    [1, 0, 2],
  ][lock % 4] as number[];

export const opened = (play: Play, locks: readonly Lock[]) =>
  play.step === (locks[play.lock]?.[1].length ?? 0);

export function pickStep(play: Play, locks: readonly Lock[], step: number): Play {
  if (play.done || opened(play, locks) || step < play.step) return play;
  if (step === play.step) return { ...play, step: play.step + 1, wrong: false };
  return { ...play, mistakes: play.mistakes + 1, wrong: true };
}

export function nextLock(play: Play, locks: readonly Lock[]): Play {
  if (play.done || !opened(play, locks)) return play;
  if (play.lock + 1 >= locks.length) return { ...play, done: true };
  return { ...play, lock: play.lock + 1, step: 0, wrong: false };
}
