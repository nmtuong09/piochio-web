import { describe, expect, it } from "vitest";
import { newWheel, pool, SEGMENTS, SIZE, segments, setSize, spin, type Wheel } from "./rules.ts";

/** Số giả ngẫu nhiên lặp lại được. */
function seeded(seed = 7) {
  let value = seed;
  return () => {
    value = (value * 48271) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

describe("vòng quay gọi số", () => {
  it("không gọi lại: gọi đủ cả lớp, không trùng, rồi dừng", () => {
    const random = seeded();
    let wheel: Wheel = newWheel(8);
    for (let i = 0; i < 8; i++) wheel = spin(wheel, random);
    expect([...wheel.called].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(pool(wheel)).toEqual([]);
    expect(spin(wheel, random)).toBe(wheel);
  });

  it("cho gọi lại thì số nào cũng còn trong lượt quay", () => {
    let wheel = newWheel(3, false);
    for (let i = 0; i < 5; i++) wheel = spin(wheel, () => 0);
    expect(wheel.last).toBe(1);
    expect(pool(wheel)).toEqual([1, 2, 3]);
    expect(wheel.called).toEqual([1]);
  });

  it("sĩ số nằm trong khoảng cho phép, đổi thì gọi lại từ đầu", () => {
    const wheel = spin(newWheel(), () => 0.5);
    expect(setSize(wheel, 1000).size).toBe(SIZE.max);
    expect(setSize(wheel, 0).size).toBe(SIZE.min);
    expect(setSize(wheel, 30)).toMatchObject({ called: [], last: null });
    expect(setSize(wheel, Number.NaN)).toBe(wheel);
    expect(setSize(wheel, wheel.size)).toBe(wheel);
  });

  it("vòng quay luôn có số trúng đúng ô, lớp đông thì 12 số khác nhau", () => {
    const shown = segments(40, 17, 5, seeded());
    expect(shown).toHaveLength(SEGMENTS);
    expect(shown[5]).toBe(17);
    expect(new Set(shown).size).toBe(SEGMENTS);
    const small = segments(4, 2, 0, seeded());
    expect(small.filter((n) => n < 1 || n > 4)).toEqual([]);
    expect(small[0]).toBe(2);
  });
});
