/** Hai ý phải xác nhận ở trang đăng nhập. */
import { z } from "zod";

export const loginSchema = z.object({
  consent: z.literal(true),
  teacher: z.literal(true),
});

export type LoginInput = z.infer<typeof loginSchema>;
