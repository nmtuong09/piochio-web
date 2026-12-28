"use server";

import { loginSchema } from "@piochio/contracts";
import { cookies } from "next/headers";
import { DEV_ROLE_COOKIE } from "@/app/viewer";
import { isProduction } from "@/env";

/** Đăng nhập mẫu tới khi có Google (G3): đặt vai giáo viên. Bản chạy thật không đặt gì. */
export async function sampleSignIn(input: unknown): Promise<boolean> {
  if (isProduction || !loginSchema.safeParse(input).success) return false;
  (await cookies()).set(DEV_ROLE_COOKIE, "gv", { path: "/", httpOnly: true, sameSite: "lax" });
  return true;
}
