import { describe, expect, it } from "vitest";
import { type ModelInfo, missingRows, modelProblems } from "./rules.ts";

const good: ModelInfo = {
  bytes: 20 * 1024,
  triangles: 2_000,
  names: ["apple", "apple_body"],
  animations: ["idle"],
  colors: [[0.95, 0.29, 0.29]],
  textures: [],
};

describe("kiểm model", () => {
  it("model đạt thì không có lỗi", () => {
    expect(modelProblems(good, "small")).toEqual([]);
  });

  it("báo đủ từng ngưỡng bị vượt", () => {
    const bad: ModelInfo = {
      bytes: 41 * 1024,
      triangles: 3_001,
      names: ["AppleBody", "Cube.001"],
      animations: ["dance"],
      colors: Array.from({ length: 7 }, () => [0.5, 0.2, 0.9]),
      textures: [1024, 256],
    };
    expect(modelProblems(bad, "small")).toHaveLength(9);
  });

  it("file không có dòng trong sổ thì báo", () => {
    const register = "| File | Nguồn |\n|---|---|\n| `build/apple.glb` | Tự dựng |\n";
    expect(missingRows(register, ["build/apple.glb", "build/boat.glb"])).toEqual([
      "build/boat.glb",
    ]);
  });
});
