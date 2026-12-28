/**
 * Đăng nhập bằng Better Auth: Google, hoặc đăng nhập thử trên máy. Hai đường đi qua cùng các
 * bước kiểm tra ở `databaseHooks`. Chỉ lưu tên và email: không IP, loại trình duyệt, ảnh, token (BR-11).
 */
import { authTables, type Db, findMember, isMemberUser } from "@piochio/adapters";
import { TERMS_VERSION } from "@piochio/contracts";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { nextCookies } from "better-auth/next-js";
import { z } from "zod";

/** Cookie ngắn hạn: người đăng nhập đã đánh dấu đồng ý điều khoản trước khi sang Google. */
export const CONSENT_COOKIE = "piochio_consent";

export type AuthEnv = {
  APP_ORIGIN: string;
  AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string | undefined;
  GOOGLE_CLIENT_SECRET?: string | undefined;
  DEV_LOGIN: boolean;
};

const NOTHING = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

/** Phải có `code`: thiếu nó thì sau khi về từ Google, thư viện trả JSON thay vì về trang đăng nhập. */
const refuse = (code: "NOT_MEMBER" | "NO_CONSENT") =>
  new APIError("FORBIDDEN", { code, message: code });

/** Đăng nhập thử bằng email của một tài khoản mẫu. Chỉ có khi `DEV_LOGIN` bật. */
const devLogin = {
  id: "dev-login",
  endpoints: {
    devSignIn: createAuthEndpoint(
      "/dev-sign-in",
      { method: "POST", body: z.object({ email: z.email(), consent: z.boolean() }) },
      async (ctx) => {
        const email = ctx.body.email.toLowerCase();
        const found = await ctx.context.internalAdapter.findUserByEmail(email);
        if (!found && !ctx.body.consent) throw refuse("NO_CONSENT");
        if (ctx.body.consent) ctx.setCookie(CONSENT_COOKIE, "1", { path: "/", maxAge: 60 });
        const user =
          found?.user ??
          (await ctx.context.internalAdapter.createUser(
            { email, name: email.split("@")[0] ?? email, emailVerified: true },
            ctx,
          ));
        const session = await ctx.context.internalAdapter.createSession(user.id);
        await setSessionCookie(ctx, { session, user });
        return ctx.json({ ok: true });
      },
    ),
  },
};

export function createAuth(db: Db, env: AuthEnv) {
  const google = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET;
  return betterAuth({
    baseURL: env.APP_ORIGIN,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema: authTables }),
    socialProviders: google
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID as string,
            clientSecret: env.GOOGLE_CLIENT_SECRET as string,
          },
        }
      : {},
    user: {
      additionalFields: {
        termsVersion: { type: "string", required: false, input: false },
        termsAcceptedAt: { type: "date", required: false, input: false },
      },
    },
    account: { updateAccountOnSignIn: false },
    // Tên lấy từ `members`, không lưu ảnh (BR-11): không cho tự đổi qua API có sẵn của thư viện.
    disabledPaths: ["/update-user"],
    advanced: {
      database: { generateId: false },
      ipAddress: { disableIpTracking: true },
      cookiePrefix: "piochio",
    },
    databaseHooks: {
      user: {
        create: {
          // Tài khoản giáo viên mở ở G7: hiện chỉ email trong `members` mới tạo được tài khoản.
          before: async (user, ctx) => {
            const member = await findMember(db, user.email);
            if (!member) throw refuse("NOT_MEMBER");
            // Đăng nhập thử đặt cookie ngay trong yêu cầu này, nên đọc cả thân yêu cầu.
            const consented = ctx?.getCookie(CONSENT_COOKIE) === "1" || ctx?.body?.consent === true;
            if (!consented) throw refuse("NO_CONSENT");
            return {
              data: {
                ...user,
                name: member.name,
                email: member.email,
                image: null,
                termsVersion: TERMS_VERSION,
                termsAcceptedAt: new Date(),
              },
            };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            // Người đã bị gỡ khỏi nhóm còn tài khoản cũ: báo rõ thay vì đăng nhập mà không có quyền.
            if (!(await isMemberUser(db, session.userId))) throw refuse("NOT_MEMBER");
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
        },
      },
      account: {
        create: { before: async (account) => ({ data: { ...account, ...NOTHING } }) },
        update: { before: async (account) => ({ data: { ...account, ...NOTHING } }) },
      },
    },
    plugins: [...(env.DEV_LOGIN ? [devLogin] : []), nextCookies()],
  });
}
