/**
 * Ai đang xem trang. Chưa có đăng nhập (G3): ngoài bản chạy thật, vai được giả bằng cookie
 * do trang /dev/man-hinh và nút đăng nhập mẫu đặt.
 */
import { cookies } from "next/headers";
import { isProduction } from "@/env";
import type { Viewer } from "@/ui/viewer";

export const DEV_ROLE_COOKIE = "piochio_dev_role";

export async function getViewer(): Promise<Viewer> {
  if (isProduction) return { kind: "guest" };
  const role = (await cookies()).get(DEV_ROLE_COOKIE)?.value;
  if (role === "gv") return { kind: "teacher", name: "cô Hạnh", creditsLeft: 4 };
  if (role === "nhom") return { kind: "member" };
  return { kind: "guest" };
}
