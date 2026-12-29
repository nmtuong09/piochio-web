import type { Actor } from "@piochio/core";
import { describe, expect, test } from "vitest";
import { membersGate } from "./members-gate";

const ORIGIN = "https://trang.example";
const as = (actor: Actor) => async () => actor;
const guest = as({ kind: "guest" });
const teacher = as({ kind: "teacher", userId: "1" });
const member = as({ kind: "member", email: "an@example.com", name: "An" });

describe("MEMBERS_ONLY: chỉ thành viên xem được trang", () => {
  test("khách và tài khoản ngoài nhóm bị đưa về trang đăng nhập, nhớ chỗ quay lại", async () => {
    for (const who of [guest, teacher]) {
      const response = await membersGate({ path: "/cho/a", search: "?b=1" }, ORIGIN, who);
      expect(response?.status).toBe(303);
      expect(response?.headers.get("location")).toBe(`${ORIGIN}/dang-nhap?quay=%2Fcho%2Fa%3Fb%3D1`);
    }
    const home = await membersGate({ path: "/" }, ORIGIN, guest);
    expect(home?.headers.get("location")).toBe(`${ORIGIN}/dang-nhap`);
  });

  test("API trả 401 chứ không chuyển trang", async () => {
    for (const path of ["/api/needs", "/api/authx", "/api/items/1/download"]) {
      expect((await membersGate({ path }, ORIGIN, guest))?.status).toBe(401);
    }
  });

  test("thành viên vào được mọi nơi; khách chỉ mở được trang đăng nhập và điều khoản", async () => {
    expect(await membersGate({ path: "/cho" }, ORIGIN, member)).toBeUndefined();
    for (const path of [
      "/dang-nhap",
      "/dieu-khoan",
      "/du-lieu-ca-nhan",
      "/api/auth/callback/google",
    ]) {
      expect(await membersGate({ path }, ORIGIN, guest)).toBeUndefined();
    }
    expect(await membersGate({ path: "/dang-nhap/x" }, ORIGIN, guest)).toBeDefined();
  });

  test("không đọc được phiên thì đóng", async () => {
    const broken = () => Promise.reject(new Error("mất database"));
    expect((await membersGate({ path: "/cho" }, ORIGIN, broken))?.status).toBe(303);
  });
});
