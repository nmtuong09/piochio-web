import { describe, expect, it } from "vitest";
import { difference, square } from "./rules.ts";

describe("Phòng thí nghiệm đa thức", () => {
  it("diện tích trước và sau khi ghép bằng nhau", () => {
    for (let a = 3; a <= 6; a += 0.5) {
      for (let b = 1; b <= 2.5; b += 0.5) {
        const { left, width, height } = difference(a, b);
        expect(width * height).toBeCloseTo(left);
      }
    }
  });

  it("bình phương của tổng gồm bốn mảnh", () => {
    const { whole, a2, b2, ab } = square(3, 1);
    expect(a2 + 2 * ab + b2).toBe(whole);
    expect(whole).toBe(16);
  });
});
