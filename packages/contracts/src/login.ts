/** Hai ý phải xác nhận ở trang đăng nhập. */
import { z } from "zod";

export const loginSchema = z.object({
  consent: z.literal(true),
  teacher: z.literal(true),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Đổi điều khoản thì đổi số này, lần đăng nhập sau hỏi đồng ý lại. */
export const TERMS_VERSION = "nhap-2026-12";
