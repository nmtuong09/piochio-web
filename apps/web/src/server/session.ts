/** Người đang gọi, từ cookie phiên. Gỡ email khỏi `members` thì yêu cầu kế tiếp mất quyền. */
import "server-only";
import { findMember, SAMPLE_TEACHERS } from "@piochio/adapters";
import type { Actor } from "@piochio/core";
import { isProduction } from "@/env";
import { createAuth } from "./auth";
import { server } from "./context";

const holder = globalThis as typeof globalThis & { piochioAuth?: ReturnType<typeof createAuth> };

export function auth() {
  const { db, env } = server();
  holder.piochioAuth ??= createAuth(db, env);
  return holder.piochioAuth;
}

/** Vai giáo viên giả cho tới khi mở đăng nhập giáo viên (G7). Bản chạy thật không đọc. */
export const DEV_ROLE_COOKIE = "piochio_dev_role";

export async function actorFromHeaders(headers: Headers): Promise<Actor> {
  const { db } = server();
  // Không gia hạn ở đây: trang không ghi được cookie. `TeamNav` lo việc gia hạn.
  const session = await auth().api.getSession({ headers, query: { disableRefresh: true } });
  if (session) {
    const member = await findMember(db, session.user.email);
    // Chưa mở tài khoản giáo viên (G7), nên người đã bị gỡ khỏi nhóm là khách.
    return member ? { kind: "member", ...member } : { kind: "guest" };
  }
  const fake = headers.get("cookie")?.includes(`${DEV_ROLE_COOKIE}=gv`);
  if (fake && !isProduction) return { kind: "teacher", userId: SAMPLE_TEACHERS[0].id };
  return { kind: "guest" };
}
