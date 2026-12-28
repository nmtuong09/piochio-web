/**
 * Ai đang xem trang. Chưa có đăng nhập (G3): ngoài bản chạy thật, vai được giả bằng cookie
 * do trang /dev/man-hinh và nút đăng nhập mẫu đặt.
 */
import { SAMPLE_TEACHERS } from "@piochio/adapters";
import type { Actor } from "@piochio/core";
import { cookies } from "next/headers";
import { isProduction } from "@/env";
import type { Viewer } from "@/ui/viewer";

export const DEV_ROLE_COOKIE = "piochio_dev_role";

export function actorFromRole(role: string | undefined): Actor {
  if (isProduction) return { kind: "guest" };
  if (role === "gv") return { kind: "teacher", userId: SAMPLE_TEACHERS[0].id };
  if (role === "nhom") return { kind: "member" };
  return { kind: "guest" };
}

export async function getViewer(): Promise<Viewer> {
  if (isProduction) return { kind: "guest" };
  const actor = actorFromRole((await cookies()).get(DEV_ROLE_COOKIE)?.value);
  if (actor.kind === "teacher") return { kind: "teacher", name: "cô Hạnh", creditsLeft: 4 };
  return actor;
}
