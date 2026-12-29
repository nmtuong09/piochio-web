import { describe, expect, it } from "vitest";
import data from "./locks.json";
import { cardOrder, type Lock, newPlay, nextLock, opened, pickStep } from "./rules.ts";

const locks = data.locks as Lock[];

/** Tính giá trị một biểu thức viết kiểu sách tại x, y. */
function value(text: string, x: number, y: number): number {
  const js = text
    .replaceAll("−", "-")
    .replaceAll("·", "*")
    .replaceAll("²", "**2")
    .replaceAll("³", "**3")
    .replaceAll("⁴", "**4")
    .replace(/([0-9xy)])(?=[xy(])/g, "$1*");
  return new Function("x", "y", `return ${js}`)(x, y) as number;
}

describe("Mở khóa đa thức", () => {
  it("mọi bước đều bằng biểu thức ban đầu", () => {
    for (const [expression, steps] of locks) {
      for (const [x, y] of [
        [2, 3],
        [-1.5, 4],
        [7, -2],
      ] as const) {
        for (const step of steps) {
          expect(value(step, x, y), `${expression} → ${step}`).toBeCloseTo(value(expression, x, y));
        }
      }
    }
  });

  it("ba bước khác nhau, thẻ không bày sẵn đúng thứ tự", () => {
    locks.forEach(([, steps], i) => {
      expect(new Set(steps).size).toBe(3);
      expect(cardOrder(i)).not.toEqual([0, 1, 2]);
    });
  });

  it("chọn sai thì đếm lỗi, chọn đủ thì sang khóa sau", () => {
    let play = pickStep(newPlay(), locks, 2);
    expect(play).toMatchObject({ step: 0, mistakes: 1, wrong: true });
    expect(nextLock(play, locks)).toBe(play);
    for (const step of [0, 1, 2]) play = pickStep(play, locks, step);
    expect(opened(play, locks)).toBe(true);
    expect(nextLock(play, locks)).toMatchObject({ lock: 1, step: 0 });
  });
});
