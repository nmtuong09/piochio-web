import { describe, expect, it } from "vitest";
import { findColorProblems } from "./color-rules.ts";

const at = (path: string, text: string) => findColorProblems(path, text).map((p) => p.value);
const component = "apps/web/src/ui/x.tsx";

describe("tìm mã màu lạc", () => {
  it("bắt mã hex, rgb và hsl viết trong thành phần", () => {
    expect(at(component, 'fill="#fff" x="#1261C9"')).toEqual(["#fff", "#1261C9"]);
    expect(at(component, "color: rgb(1 2 3); background: hsl(10, 50%, 50%)")).toHaveLength(2);
  });

  it("cho phép trong tokens.css và art/", () => {
    expect(at("apps/web/src/styles/tokens.css", "--color-ink: #1b2a4a;")).toEqual([]);
    expect(at("apps/web/src/art/logo.tsx", 'fill="#1261C9"')).toEqual([]);
    expect(at("apps\\web\\src\\art\\logo.tsx", 'fill="#1261C9"')).toEqual([]);
  });

  it("không nhầm với link neo và ký tự HTML", () => {
    expect(at(component, 'href="#add-item" href="#noi-dung" &#8217;')).toEqual([]);
  });

  it.each(["#800080", "#7c3aed", "rgb(147, 51, 234)", "hsl(280 60% 50%)", "rebeccapurple"])(
    "bắt màu tím %s kể cả trong art/",
    (value) => {
      expect(at("apps/web/src/art/x.tsx", `fill: ${value};`)).toEqual([value]);
    },
  );

  it("không coi xanh dương đậm của trang là tím", () => {
    expect(at("apps/web/src/art/x.tsx", "#1261c9 #0b3f8a #1b2a4a #ff93a5")).toEqual([]);
  });

  it("chỉ ra đúng dòng", () => {
    expect(findColorProblems(component, "a\nb #000")[0]?.line).toBe(2);
  });
});
