import { findMember } from "@piochio/adapters";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../../../../packages/adapters/src/test/database.ts";
import { createAuth } from "./auth";

const ORIGIN = "http://localhost:3000";
let env: Awaited<ReturnType<typeof testDatabase>>;
let auth: ReturnType<typeof createAuth>;

const rows = async (query: string) => (await env.db.$client.query(query)).rows;
const signIn = (email: string, consent: boolean) =>
  auth.api.devSignIn({
    body: { email, consent },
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
  test("FR-TK-01: thiếu đồng ý điều khoản hoặc không phải thành viên thì không tạo tài khoản", async () => {
    expect((await signIn("an@example.com", false)).status).toBe(403);
    expect((await signIn("la@example.com", true)).status).toBe(403);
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
  });
});
