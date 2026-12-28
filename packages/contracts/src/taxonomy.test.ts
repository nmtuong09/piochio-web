import { describe, expect, it } from "vitest";
import { gradeTheme } from "./taxonomy.ts";

describe("gradeTheme", () => {
  it("lấy màu của cấp đầu tiên", () => {
    expect(gradeTheme(["thcs", "thpt"])).toBe("cs");
    expect(gradeTheme(["mam-non"])).toBe("mn");
  });
  it("dùng màu chung khi không gắn cấp", () => {
    expect(gradeTheme([])).toBe("lv");
  });
});
