/** Hai ý phải xác nhận ở trang đăng nhập. */
import { z } from "zod";

export const loginSchema = z.object({
  consent: z.literal(true),
  teacher: z.literal(true),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Đồng ý lại điều khoản, hoặc xác nhận từ 18 tuổi và là giáo viên. */
export const consentSchema = z
  .object({ terms: z.literal(true).optional(), teacher: z.literal(true).optional() })
  .refine((value) => value.terms || value.teacher, "cần ít nhất một ý");
export type ConsentInput = z.infer<typeof consentSchema>;

/** Nơi quay lại sau đăng nhập: chỉ nhận đường dẫn trong trang, không phải trang đăng nhập, API. */
export function safeBackPath(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 500) return undefined;
  if (!/^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(value)) return undefined;
  return /^\/(dang-nhap|api|dev)([/?#]|$)/.test(value) ? undefined : value;
}

/** Trình duyệt nằm trong ứng dụng khác: Google không cho đăng nhập ở đó. */
export const isInAppBrowser = (userAgent: string) =>
  /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Zalo/i.test(userAgent);

/** Đổi điều khoản thì đổi số này, lần đăng nhập sau hỏi đồng ý lại. */
export const TERMS_VERSION = "nhap-2026-12";
