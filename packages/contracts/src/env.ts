import { z } from "zod";

/** Biến môi trường. Chỉ `apps/<app>/src/env.ts` đọc `process.env` rồi đưa vào đây. */

const flag = (fallback: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(fallback)
    .transform((value) => value === "true");
const count = (fallback: number) => z.coerce.number().int().nonnegative().default(fallback);
const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ });
const origin = z
  .url({ protocol: /^https?$/ })
  .refine((value) => URL.parse(value)?.origin === value, "chỉ ghi giao thức, tên máy và cổng");
const secret = z
  .string()
  .min(32, "cần ít nhất 32 ký tự")
  .refine((value) => !value.includes("__"), "còn là chuỗi mẫu, chạy pnpm env:setup");

const contactEmail = z.email().default("lienhe@example.com");
/** Mã đo của Google Analytics. Ghi vào đoạn script nên chỉ nhận đúng dạng. */
const analyticsId = z
  .string()
  .regex(/^G-[A-Z0-9]+$/, "có dạng G-XXXXXXXXXX")
  .optional();

/** Biến được ghi vào trang lúc build. */
export const publicEnvSchema = z.object({
  CONTACT_EMAIL: contactEmail,
  ANALYTICS_ID: analyticsId,
});

const shared = {
  DATABASE_URL: databaseUrl,
  /** Thư mục file và email trên máy, tính từ gốc repo. */
  DATA_DIR: z.string().default(".data"),
  APP_ORIGIN: origin,
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  EMAIL_DRIVER: z.enum(["outbox", "smtp"]).default("outbox"),
  /** Chỉ cần khi `EMAIL_DRIVER=smtp`. */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: count(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  CONTACT_EMAIL: contactEmail,
  TEAM_EMAIL: z.email().default("nhom@example.com"),
  AI_PROVIDER: z.enum(["mock"]).default("mock"),
  AI_WEEKLY_CREDITS: count(5),
  VIDEO_WEEKLY_LIMIT: count(1),
  AI_MONTHLY_BUDGET_VND: count(1_000_000),
  LESSON_PLANNER: flag("false"),
  EXAM_BUILDER: flag("false"),
  GAME_WORKSHOP: flag("false"),
  VIDEO_MAKER: flag("false"),
};

export const workerEnvSchema = z.object(shared);

export const webEnvSchema = z
  .object({
    ...shared,
    APPS_ORIGIN: origin,
    AUTH_SECRET: secret,
    PREVIEW_SECRET: secret,
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    DEV_LOGIN: flag("false"),
    /** Chỉ email trong `members` đăng nhập và xem được trang. Bật khi trang mới cho nhóm xem thử. */
    MEMBERS_ONLY: flag("false"),
    ANALYTICS_ID: analyticsId,
  })
  // NFR-06: file HTML của người khác phải chạy ở tên máy khác, vì cookie không phân biệt cổng.
  .refine((env) => new URL(env.APPS_ORIGIN).hostname !== new URL(env.APP_ORIGIN).hostname, {
    path: ["APPS_ORIGIN"],
    message: "phải khác tên máy với APP_ORIGIN",
  });

export type WebEnv = z.infer<typeof webEnvSchema>;
export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export function parseEnv<T extends object>(
  schema: z.ZodType<T>,
  source: Record<string, string | undefined>,
  production: boolean,
): T {
  const filled = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(filled);
  const problems = result.success
    ? production && "DEV_LOGIN" in result.data && result.data.DEV_LOGIN === true
      ? ["DEV_LOGIN: không được bật khi chạy bản production"]
      : []
    : result.error.issues.map((issue) => {
        const name = String(issue.path[0]);
        return `${name}: ${filled[name] === undefined ? "thiếu" : issue.message}`;
      });
  if (!result.success || problems.length > 0) {
    throw new Error(
      `Không khởi động được. Sửa các biến sau trong .env:\n  ${problems.join("\n  ")}`,
    );
  }
  return result.data;
}
