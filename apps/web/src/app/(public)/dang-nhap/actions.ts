"use server";

import { listMembers, SAMPLE_MEMBERS } from "@piochio/adapters";
import { safeBackPath } from "@piochio/contracts";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { CONSENT_COOKIE, consentValue } from "@/server/auth";
import { server } from "@/server/context";
import { auth } from "@/server/session";
import { PROBLEMS, withNewMark } from "./problems";

export type SignInResult = { ok: true; url: string } | { ok: false; message: string };

const CLOSED =
  "Chưa đăng nhập bằng Google được ở đây. Dùng game và tải học liệu không cần tài khoản.";
const FAILED = "Chưa đăng nhập được. Thầy cô thử lại.";
/** Email của giáo viên thử, tạo mới ở lần đăng nhập thử đầu tiên. */
const DEV_TEACHER = { email: "giao.vien.thu@example.com", name: "[Mẫu] Giáo viên thử" };

const marks = z.object({
  consent: z.boolean().catch(false),
  teacher: z.boolean().catch(false),
  // Không có nơi quay lại thì ô này vắng hẳn.
  quay: z.unknown().optional().transform(safeBackPath),
});

/** Nút "Tiếp tục với Google". Ghi nhận các ô đã đánh dấu, rồi trả địa chỉ của Google. */
export async function googleSignIn(input: unknown): Promise<SignInResult> {
  const { env } = server();
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return { ok: false, message: CLOSED };
  const { consent, teacher, quay } = marks.parse(input);
  const value = consentValue({ terms: consent, teacher });
  const jar = await cookies();
  if (value) {
    jar.set(CONSENT_COOKIE, value, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 600 });
  } else {
    jar.delete(CONSENT_COOKIE);
  }
  const back = quay ?? "/cho";
  const retry = quay ? `&quay=${encodeURIComponent(quay)}` : "";
  const { url } = await auth().api.signInSocial({
    body: {
      provider: "google",
      callbackURL: back,
      newUserCallbackURL: withNewMark(back),
      errorCallbackURL: `/dang-nhap?loi=1${retry}`,
    },
    headers: await headers(),
  });
  return url ? { ok: true, url } : { ok: false, message: CLOSED };
}

/** Đăng nhập thử đi qua đúng các bước kiểm ở `databaseHooks`. Chỉ khi `DEV_LOGIN` bật. */
async function devAs(
  who: { email: string; name?: string },
  input: z.infer<typeof marks>,
  fallback: string,
): Promise<SignInResult> {
  try {
    const { created } = await auth().api.devSignIn({
      body: { ...who, consent: input.consent, teacher: input.teacher },
      headers: await headers(),
    });
    const back = input.quay ?? fallback;
    return { ok: true, url: created ? withNewMark(back) : back };
  } catch (error) {
    // Không dùng instanceof: đối tượng đăng nhập giữ toàn cục có thể mang bản lớp lỗi khác.
    const code = String((error as { body?: { code?: unknown } }).body?.code);
    return { ok: false, message: PROBLEMS[code] ?? FAILED };
  }
}

export async function devSignIn(input: unknown): Promise<SignInResult> {
  const { db, env } = server();
  if (!env.DEV_LOGIN) return { ok: false, message: CLOSED };
  const sample = (await listMembers(db)).find((member) =>
    SAMPLE_MEMBERS.some((one) => one.email === member.email),
  );
  if (!sample) return { ok: false, message: "Chưa có tài khoản mẫu. Chạy pnpm db:seed." };
  return devAs({ email: sample.email }, marks.parse(input), "/nhom");
}

export async function devTeacherSignIn(input: unknown): Promise<SignInResult> {
  if (!server().env.DEV_LOGIN) return { ok: false, message: CLOSED };
  return devAs(DEV_TEACHER, marks.parse(input), "/");
}
