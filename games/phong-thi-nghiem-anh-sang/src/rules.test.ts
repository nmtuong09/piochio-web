import { describe, expect, it } from "vitest";
import { aim, outAngle, tilts, vector } from "./rules.ts";

describe("Phòng thí nghiệm ánh sáng", () => {
  it("gương phẳng: góc phản xạ bằng góc tới", () => {
    expect(outAngle(35)).toBe(35);
    expect([aim(30, 50), aim(50, 50), aim(60, 50)]).toEqual([1, 0, 2]);
  });

  it("mặt nhẵn giữ ba tia song song, mặt nhám thì không", () => {
    expect(new Set(tilts(0).map((t) => outAngle(40, t))).size).toBe(1);
    expect(new Set(tilts(10).map((t) => outAngle(40, t))).size).toBe(3);
    expect(vector(90, 2)[0]).toBeCloseTo(2);
  });
});
