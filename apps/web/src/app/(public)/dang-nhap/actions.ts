"use server";

import { listMembers, SAMPLE_MEMBERS } from "@piochio/adapters";
import { loginSchema } from "@piochio/contracts";
import { cookies, headers } from "next/headers";
import { CONSENT_COOKIE } from "@/server/auth";
import { server } from "@/server/context";
import { auth } from "@/server/session";

export type SignInResult = { ok: true; url?: string } | { ok: false; message: string };

const CLOSED =
  "Trang chưa mở đăng nhập cho thầy cô. Mọi ứng dụng và học liệu hiện dùng được không cần tài khoản.";

/** Nút "Tiếp tục với Google". Ghi nhận đã đồng ý, rồi trả địa chỉ của Google. */
export async function googleSignIn(input: unknown): Promise<SignInResult> {
  const { env } = server();
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return { ok: false, message: CLOSED };
  const jar = await cookies();
  if (loginSchema.pick({ consent: true }).safeParse(input).success) {
    jar.set(CONSENT_COOKIE, "1", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 600 });
  } else {
    jar.delete(CONSENT_COOKIE);
  }
  const { url } = await auth().api.signInSocial({
    body: { provider: "google", callbackURL: "/cho", errorCallbackURL: "/dang-nhap?loi=1" },
    headers: await headers(),
  });
  return url ? { ok: true, url } : { ok: false, message: CLOSED };
}

/** Đăng nhập thử bằng thành viên mẫu đầu tiên. Chỉ khi `DEV_LOGIN` bật. */
export async function devSignIn(input: unknown): Promise<SignInResult> {
  const { db, env } = server();
  if (!env.DEV_LOGIN) return { ok: false, message: CLOSED };
  const sample = (await listMembers(db)).find((member) =>
    SAMPLE_MEMBERS.some((one) => one.email === member.email),
  );
  if (!sample) return { ok: false, message: "Chưa có tài khoản mẫu. Chạy pnpm db:seed." };
  try {
    await auth().api.devSignIn({
      body: {
        email: sample.email,
        consent: loginSchema.pick({ consent: true }).safeParse(input).success,
      },
      headers: await headers(),
    });
  } catch {
    return { ok: false, message: "Lần đầu đăng nhập, thầy cô đánh dấu ô đồng ý điều khoản." };
  }
  return { ok: true };
}
