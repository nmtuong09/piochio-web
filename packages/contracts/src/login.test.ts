import { describe, expect, test } from "vitest";
import { isInAppBrowser, safeBackPath } from "./login.ts";

describe("đăng nhập", () => {
  test("FR-TK-01: link quay lại chỉ nhận đường dẫn trong trang", () => {
    for (const path of ["/cho", "/blog/choi-dua-thuyen", "/cong-cu?phan=tn", "/"]) {
      expect(safeBackPath(path)).toBe(path);
    }
    for (const path of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "cho",
      "/dang-nhap",
      "/api/account",
      "/dev/vao?vai=nhom",
      "",
      undefined,
      ["/cho"],
    ]) {
      expect(safeBackPath(path), String(path)).toBeUndefined();
    }
  });

  test("FR-TK-01: nhận ra trình duyệt trong Facebook, Zalo", () => {
    const chrome =
      "Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
    expect(isInAppBrowser(`${chrome} [FB_IAB/FB4A;FBAV/490.0]`)).toBe(true);
    expect(isInAppBrowser(`${chrome} Zalo android/12100`)).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 [FBAN/FBIOS]")).toBe(true);
    expect(isInAppBrowser(chrome)).toBe(false);
  });
});
