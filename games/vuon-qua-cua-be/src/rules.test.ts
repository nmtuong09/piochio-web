import { describe, expect, it } from "vitest";
import { check, NUMBERS, newPlay, next, ROUNDS, toggle, wanted } from "./rules.ts";

describe("Vườn quả của bé", () => {
  it("mười lượt phủ đủ số 1 đến 10, số nào cũng có chữ đọc", () => {
    expect([...ROUNDS].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const n of ROUNDS) expect(NUMBERS[n]).toBeTruthy();
  });

  it("thiếu thì nhắc hái thêm, thừa thì nhắc bớt, đủ thì sang lượt", () => {
    let play = toggle(newPlay(), 0);
    expect(wanted(play)).toBe(2);
    expect(check(play).answered).toBe("more");
    expect(next(check(play))).toMatchObject({ round: 0 });
    play = toggle(toggle(play, 1), 2);
    expect(check(play).answered).toBe("less");
    play = check(toggle(play, 2));
    expect(play.answered).toBe("right");
    expect(next(play)).toMatchObject({ round: 1, basket: [] });
    expect(toggle(play, 5)).toBe(play);
  });
});
