import { findMember } from "@piochio/adapters";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../../../../packages/adapters/src/test/database.ts";
import { createAuth } from "./auth";

const ORIGIN = "http://localhost:3000";
let env: Awaited<ReturnType<typeof testDatabase>>;
let auth: ReturnType<typeof createAuth>;

const rows = async (query: string) => (await env.db.$client.query(query)).rows;
const signIn = (email: string, consent: boolean, teacher = false) =>
  auth.api.devSignIn({
    body: { email, consent, teacher },
    headers: new Headers({
      origin: ORIGIN,
      "user-agent": "Trinh duyet thu",
      "x-forwarded-for": "203.0.113.9",
    }),
    asResponse: true,
  });
const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .join("; ");

beforeAll(async () => {
  env = await testDatabase();
  await env.db.$client.query(
    `insert into members (email, name) values ('an@example.com', '[Mẫu] An')`,
  );
  auth = createAuth(env.db, {
    APP_ORIGIN: ORIGIN,
    AUTH_SECRET: "chi-dung-khi-kiem-thu-".repeat(3),
    DEV_LOGIN: true,
  });
});
afterAll(() => env.close());

describe("đăng nhập", () => {
  test("FR-TK-01: thiếu ô đồng ý, hoặc giáo viên thiếu ô xác nhận, thì không tạo tài khoản", async () => {
    expect((await signIn("an@example.com", false)).status).toBe(403);
    expect((await signIn("la@example.com", false, true)).status).toBe(403);
    const missing = await signIn("la@example.com", true);
    expect(await missing.json()).toMatchObject({ code: "NO_TEACHER" });
    expect(await rows("select 1 from users")).toHaveLength(0);
  });

  test("FR-TK-01 BR-11: chỉ lưu tên và email, không lưu IP, loại trình duyệt, ảnh, token", async () => {
    const response = await signIn("an@example.com", true);
    expect(response.status).toBe(200);
    expect(await rows("select name, email, image, terms_version from users")).toEqual([
      { name: "[Mẫu] An", email: "an@example.com", image: null, terms_version: "nhap-2026-12" },
    ]);
    expect(await rows("select ip_address, user_agent from sessions")).toEqual([
      { ip_address: null, user_agent: null },
    ]);

    // Đường Google ghi thêm dòng accounts kèm token: phải bị bỏ trước khi ghi.
    const [user] = await rows("select id from users");
    const context = await auth.$context;
    await context.internalAdapter.createAccount({
      userId: user?.id as string,
      providerId: "google",
      accountId: "123",
      accessToken: "a",
      refreshToken: "r",
      idToken: "i",
    });
    expect(await rows("select access_token, refresh_token, id_token from accounts")).toEqual([
      { access_token: null, refresh_token: null, id_token: null },
    ]);
  });

  test("tài khoản đã có thì không cần đánh dấu lại; gỡ khỏi members là mất quyền ngay", async () => {
    const response = await signIn("an@example.com", false);
    expect(response.status).toBe(200);
    const headers = new Headers({ cookie: cookieOf(response) });
    const session = await auth.api.getSession({ headers });
    expect(await findMember(env.db, session?.user.email ?? "")).toMatchObject({ name: "[Mẫu] An" });

    await env.db.$client.query(`delete from members where email = 'an@example.com'`);
    expect(await findMember(env.db, session?.user.email ?? "")).toBeUndefined();

    // Người vừa rời nhóm vẫn đăng nhập được, nhưng chưa xác nhận là giáo viên (FR-TK-01).
    expect((await signIn("an@example.com", false)).status).toBe(200);
    expect(await rows("select teacher_confirmed_at from users")).toEqual([
      { teacher_confirmed_at: null },
    ]);
  });

  test("FR-TK-01: giáo viên đánh dấu đủ hai ô thì có tài khoản, không là thành viên", async () => {
    expect((await signIn("gv@example.com", true, true)).status).toBe(200);
    expect(
      await rows(
        `select name, terms_version, teacher_confirmed_at is not null as confirmed, image
         from users where email = 'gv@example.com'`,
      ),
    ).toEqual([{ name: "gv", terms_version: "nhap-2026-12", confirmed: true, image: null }]);
  });

  test("FR-TK-01: điều khoản đổi phiên bản, đánh dấu ở lần đăng nhập sau thì ghi bản mới", async () => {
    await env.db.$client.query(`update users set terms_version = 'cu'`);
    const version = async () =>
      (await rows("select terms_version from users where email = 'gv@example.com'"))[0]
        ?.terms_version;
    await signIn("gv@example.com", false);
    expect(await version()).toBe("cu");
    await signIn("gv@example.com", true);
    expect(await version()).toBe("nhap-2026-12");
  });

  test("phiên dùng đều thì được gia hạn; chỉ API gia hạn, trang đọc phiên thì không", async () => {
    await env.db.$client.query(
      `insert into members (email, name) values ('binh@example.com', '[Mẫu] Bình')`,
    );
    const headers = new Headers({ cookie: cookieOf(await signIn("binh@example.com", true)) });
    // Đăng nhập từ 6 ngày trước: phiên 7 ngày còn 1 ngày.
    await env.db.$client.query(
      `update sessions set expires_at = now() + interval '1 day', updated_at = now() - interval '6 days'`,
    );
    const left = async () =>
      (await rows("select max(expires_at) > now() + interval '6 days' as renewed from sessions"))[0]
        ?.renewed;
    await auth.api.getSession({ headers, query: { disableRefresh: true } });
    expect(await left()).toBe(false);
    const response = await auth.handler(new Request(`${ORIGIN}/api/auth/get-session`, { headers }));
    expect(response.headers.getSetCookie().join()).toContain("session_token");
    expect(await left()).toBe(true);
  });

  test("BR-11: không tự đổi tên, ảnh qua API có sẵn của thư viện", async () => {
    const response = await auth.handler(
      new Request(`${ORIGIN}/api/auth/update-user`, {
        method: "POST",
        headers: { origin: ORIGIN, "content-type": "application/json" },
        body: JSON.stringify({ name: "Tên lạ" }),
      }),
    );
    expect(response.status).toBe(404);
  });

  test("FR-TK-01: về từ nhà cung cấp mà bị từ chối thì về trang đăng nhập kèm lý do", async () => {
    // Google cần chữ ký thật, nên thử bằng GitHub: cùng một đoạn xử lý trong thư viện.
    const real = globalThis.fetch;
    globalThis.fetch = async () => Response.json({ access_token: "x", token_type: "Bearer" });
    try {
      const context = await auth.$context;
      const github = (await import("better-auth/social-providers")).github({
        clientId: "a",
        clientSecret: "b",
        getUserInfo: (async () => ({
          user: { id: "1", name: "Lạ", email: "la@example.com", emailVerified: true },
          data: { id: "1" },
        })) as never,
      });
      context.socialProviders.push(github as never);
      const start = await auth.handler(
        new Request(`${ORIGIN}/api/auth/sign-in/social`, {
          method: "POST",
          headers: { origin: ORIGIN, "content-type": "application/json" },
          body: JSON.stringify({
            provider: "github",
            callbackURL: "/cho",
            errorCallbackURL: "/dang-nhap?loi=1",
          }),
        }),
      );
      const state = new URL((await start.json()).url).searchParams.get("state");
      const back = await auth.handler(
        new Request(`${ORIGIN}/api/auth/callback/github?code=c&state=${state}`, {
          headers: { cookie: cookieOf(start) },
        }),
      );
      expect(back.status).toBe(302);
      expect(back.headers.get("location")).toContain("/dang-nhap?loi=1&error=NO_CONSENT");
    } finally {
      globalThis.fetch = real;
    }
  });
});
