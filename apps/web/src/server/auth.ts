/**
 * Đăng nhập bằng Better Auth: Google, hoặc đăng nhập thử trên máy. Hai đường đi qua cùng các
 * bước kiểm tra ở `databaseHooks`. Chỉ lưu tên và email: không IP, loại trình duyệt, ảnh, token (BR-11).
 */
import { accountUnitOfWork, authTables, type Db, findMember } from "@piochio/adapters";
import { TERMS_VERSION } from "@piochio/contracts";
import { recordConsent } from "@piochio/core";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { nextCookies } from "better-auth/next-js";
import { z } from "zod";

/** Cookie ngắn hạn: ô nào đã đánh dấu trước khi sang Google. */
export const CONSENT_COOKIE = "piochio_consent";

export type AuthEnv = {
  APP_ORIGIN: string;
  AUTH_SECRET: string;
  GOOGLE_CLIENT_ID?: string | undefined;
  GOOGLE_CLIENT_SECRET?: string | undefined;
  DEV_LOGIN: boolean;
  MEMBERS_ONLY?: boolean | undefined;
};

const NOTHING = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};

type Consent = { terms: boolean; teacher: boolean };

export const consentValue = ({ terms, teacher }: Consent) =>
  [terms && "dk", teacher && "gv"].filter(Boolean).join(".");

/** Đường Google đọc cookie; đăng nhập thử đặt và dùng ngay trong một yêu cầu nên đọc thân yêu cầu. */
function consentOf(
  ctx: { getCookie(name: string): string | null | undefined; body?: unknown } | null,
): Consent {
  const marks = (ctx?.getCookie(CONSENT_COOKIE) ?? "").split(".");
  const body = (ctx?.body ?? {}) as { consent?: unknown; teacher?: unknown };
  return {
    terms: marks.includes("dk") || body.consent === true,
    teacher: marks.includes("gv") || body.teacher === true,
  };
}

/** Phải có `code`: thiếu nó thì sau khi về từ Google, thư viện trả JSON thay vì về trang đăng nhập. */
const refuse = (code: "NO_CONSENT" | "NO_TEACHER" | "NOT_MEMBER") =>
  new APIError("FORBIDDEN", { code, message: code });

/** Đăng nhập thử bằng email `@example.com`. Chỉ có khi `DEV_LOGIN` bật. */
const devLogin = {
  id: "dev-login",
  endpoints: {
    devSignIn: createAuthEndpoint(
      "/dev-sign-in",
      {
        method: "POST",
        body: z.object({
          email: z.email(),
          consent: z.boolean(),
          teacher: z.boolean().optional(),
          name: z.string().max(100).optional(),
        }),
      },
      async (ctx) => {
        const email = ctx.body.email.toLowerCase();
        const found = await ctx.context.internalAdapter.findUserByEmail(email);
        const name = ctx.body.name ?? email.split("@")[0] ?? email;
        const user =
          found?.user ??
          (await ctx.context.internalAdapter.createUser({ email, name, emailVerified: true }, ctx));
        const session = await ctx.context.internalAdapter.createSession(user.id);
        await setSessionCookie(ctx, { session, user });
        return ctx.json({ ok: true, created: !found });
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
        teacherConfirmedAt: { type: "date", required: false, input: false },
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
          // FR-TK-01: thiếu ô thì không tạo. Thành viên nhóm chỉ cần đồng ý điều khoản.
          before: async (user, ctx) => {
            const member = await findMember(db, user.email);
            if (env.MEMBERS_ONLY && !member) throw refuse("NOT_MEMBER");
            const consent = consentOf(ctx);
            if (!consent.terms) throw refuse("NO_CONSENT");
            if (!member && !consent.teacher) throw refuse("NO_TEACHER");
            const now = new Date();
            return {
              data: {
                ...user,
                name: member?.name ?? user.name,
                email: user.email.toLowerCase(),
                image: null,
                termsVersion: TERMS_VERSION,
                termsAcceptedAt: now,
                teacherConfirmedAt: consent.teacher ? now : null,
              },
            };
          },
        },
      },
      session: {
        create: {
          before: async (session, ctx) => {
            // Tài khoản có từ trước, hoặc người đã rời nhóm: xét lại ở mỗi lần đăng nhập.
            if (env.MEMBERS_ONLY) {
              const user = await ctx?.context.internalAdapter.findUserById(session.userId);
              if (!user || !(await findMember(db, user.email))) throw refuse("NOT_MEMBER");
            }
            // Tài khoản đã có mà đánh dấu ở trang đăng nhập thì ghi luôn, khỏi hỏi lại.
            const consent = consentOf(ctx);
            if (consent.terms || consent.teacher) {
              await recordConsent({
                uow: accountUnitOfWork(db),
                clock: { now: () => new Date() },
                termsVersion: TERMS_VERSION,
              })({ kind: "teacher", userId: session.userId }, consent);
              ctx?.setCookie(CONSENT_COOKIE, "", { path: "/", maxAge: 0 });
            }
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
