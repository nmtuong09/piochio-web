import { describe, expect, it } from "vitest";
import data from "./levels.json";
import { advice, clamp, fits, kindOf } from "./rules.ts";

describe("Kiến trúc sư đo góc", () => {
  it("gọi đúng tên loại góc", () => {
    expect([30, 90, 120, 180].map(kindOf)).toEqual(["góc nhọn", "góc vuông", "góc tù", "góc bẹt"]);
  });

  it("chấm theo sai số hoặc theo loại góc", () => {
    const right = { name: "", item: "", min: 90, max: 90 };
    const sharp = { name: "", item: "", min: 1, max: 89 };
    expect([87, 90, 93].every((a) => fits(right, a))).toBe(true);
    expect([86, 94].some((a) => fits(right, a))).toBe(false);
    expect(fits(sharp, 1) && fits(sharp, 89)).toBe(true);
    expect(fits(sharp, 0) || fits(sharp, 90)).toBe(false);
    expect(advice(right, 40)).toContain("mở rộng");
  });

  it("ít nhất sáu màn, màn nào cũng giải được", () => {
    expect(data.levels.length).toBeGreaterThanOrEqual(6);
    for (const level of data.levels) expect(fits(level, level.min)).toBe(true);
    expect([clamp(-5), clamp(200)]).toEqual([0, 180]);
  });
});
