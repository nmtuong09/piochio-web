import { describe, expect, it } from "vitest";
import { beam, bounceAt, bounceSeconds, drop, G, incline } from "./rules.ts";

describe("FR-CC-02: số đo khớp công thức", () => {
  it("mặt nghiêng: α = 30°, μ = 0,2 cho a ≈ 3,20 m/s²", () => {
    const result = incline(30, 0.2, 2);
    expect(result.slides).toBe(true);
    expect(result.acceleration).toBeCloseTo(3.2, 2);
    // Khối lượng không đổi gia tốc.
    expect(incline(30, 0.2, 9).acceleration).toBeCloseTo(result.acceleration, 10);
  });

  it("mặt nghiêng: dốc nhỏ hơn mức ma sát thì đứng yên, ma sát bằng thành phần dọc", () => {
    const result = incline(10, 0.3, 2);
    expect(result).toMatchObject({ slides: false, acceleration: 0 });
    expect(result.friction).toBeCloseTo(result.along, 10);
    expect(incline(45, 1, 1).slides).toBe(false);
  });

  it("tấm ván: P = 500N, ván 100N, L = 4m, x = 1m cho 425N và 175N", () => {
    expect(beam(500, 100, 1, 4)).toEqual({ left: 425, right: 175 });
    expect(beam(500, 100, 2, 4)).toEqual({ left: 300, right: 300 });
  });

  it("thả rơi: h = 2m, e = 0,8", () => {
    const result = drop(2, 0.8);
    expect(result.time).toBeCloseTo(0.64, 2);
    expect(result.speed).toBeCloseTo(6.26, 2);
    expect(result.next).toBeCloseTo(1.28, 10);
  });

  it("đường đi của bóng: xuất phát ở h, chạm đất đúng lúc t, nảy lên đúng e²h", () => {
    const { time } = drop(2, 0.8);
    expect(bounceAt(2, 0.8, 0).height).toBe(2);
    expect(bounceAt(2, 0.8, time).height).toBeCloseTo(0, 6);
    const peak = time + Math.sqrt((2 * 1.28) / G);
    expect(bounceAt(2, 0.8, peak).height).toBeCloseTo(1.28, 6);
    expect(bounceAt(2, 0.8, bounceSeconds(2, 0.8) + 0.01)).toEqual({ height: 0, done: true });
    expect(bounceAt(2, 0, time + 0.1)).toEqual({ height: 0, done: true });
  });
});
