import { describe, expect, it } from "vitest";
import { z } from "zod";
import { BROWSER_COOKIE, createRoute, type RouteDeps } from "./define-route";

const ORIGIN = "http://localhost:3000";
let allowed = true;
const deps: RouteDeps = {
  appOrigin: ORIGIN,
  actorOf: (headers) =>
    headers.get("cookie") === "vai=nhom"
      ? { kind: "member", email: "a@example.com", name: "[Mẫu] An" }
      : { kind: "guest" },
  hit: async () => (allowed ? { allowed: true } : { allowed: false, retryAt: new Date(0) }),
  log: () => {},
};
const route = createRoute(() => deps)({
  path: "/thu",
  params: z.object({ id: z.uuid() }),
  body: z.object({ name: z.string().min(1) }),
  rateLimit: { key: "thu", max: 1, total: 1, windowSeconds: 60 },
  handler: async () => ({ ok: true, value: { done: true } }),
});

const id = "01a2bb5d-5b1f-7687-8afc-5d2b2787b85b";
const call = (
  { origin = ORIGIN, body = { name: "a" } as unknown, cookie = "", param = id } = {},
  handler = route,
) =>
  handler(
    new Request(`${ORIGIN}/thu`, {
      method: "POST",
      headers: { origin, cookie },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: param }) },
  );

describe("khung API", () => {
  it("sai Origin thì 403", async () => {
    expect((await call({ origin: "http://ke-gian.example" })).status).toBe(403);
  });
  it("sai dữ liệu thì 422 kèm trường, sai mã trên đường dẫn thì 404", async () => {
    const response = await call({ body: { name: "" } });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ code: "INVALID", fields: ["name"] });
    expect((await call({ param: "abc" })).status).toBe(404);
  });
  it("đặt mã trình duyệt một lần cho khách, không đặt cho thành viên", async () => {
    const first = await call();
    expect(first.headers.get("set-cookie")).toContain(`${BROWSER_COOKIE}=`);
    expect(first.headers.get("set-cookie")).toContain("HttpOnly");
    expect(
      (await call({ cookie: `${BROWSER_COOKIE}=${id}` })).headers.get("set-cookie"),
    ).toBeNull();
    expect((await call({ cookie: "vai=nhom" })).headers.get("set-cookie")).toBeNull();
  });
  it("quá tần suất thì 429", async () => {
    allowed = false;
    expect((await call()).status).toBe(429);
    allowed = true;
  });
  it("API bắt đăng nhập chặn khách trước khi đếm; giáo viên đếm theo tài khoản", async () => {
    const counted: string[] = [];
    const handler = createRoute(() => ({
      ...deps,
      actorOf: (headers: Headers) =>
        headers.get("cookie") === "vai=gv"
          ? { kind: "teacher" as const, userId: "gv-1" }
          : { kind: "guest" as const },
      hit: async (key: string) => {
        counted.push(key);
        return { allowed: true as const };
      },
    }))({
      path: "/can-dang-nhap",
      actor: "user",
      rateLimit: { key: "thu", max: 1, total: 1, windowSeconds: 60 },
      handler: async () => ({ ok: true, value: {} }),
    });
    expect((await call({}, handler)).status).toBe(401);
    expect(counted).toEqual([]);
    expect((await call({ cookie: "vai=gv" }, handler)).status).toBe(200);
    expect(counted).toEqual(["thu:gv-1", "thu:*"]);
  });
  it("API của nhóm trả 404 cho người ngoài", async () => {
    const team = createRoute(() => deps)({
      path: "/nhom",
      actor: "member",
      handler: async () => ({ ok: true, value: {} }),
    });
    expect((await call({}, team)).status).toBe(404);
    expect((await call({ cookie: "vai=nhom" }, team)).status).toBe(200);
  });
  it("lỗi không lường trước thì 500, không lộ chi tiết", async () => {
    const broken = createRoute(() => deps)({
      path: "/hong",
      handler: async () => {
        throw new Error("mật khẩu database");
      },
    });
    const response = await call({}, broken);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("mật khẩu");
  });
});
