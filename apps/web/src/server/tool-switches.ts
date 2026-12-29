/** Công tắc công cụ AI (kế hoạch 9): tắt thì mục đã đăng của công cụ đó coi như không có. */
import "server-only";
import { findItemAccess, findItemTitle } from "@piochio/adapters";
import { server } from "./context";

export function offTools() {
  const { env } = server();
  return [
    !env.LESSON_PLANNER && "lesson",
    !env.EXAM_BUILDER && "exam",
    !env.GAME_WORKSHOP && "game-workshop",
    !env.VIDEO_MAKER && "video",
  ].filter((key) => key !== false);
}

export const isOff = (item: { toolKey: string | null; status: string }) =>
  item.status === "published" && offTools().includes(item.toolKey ?? "");

/** Như `isOff`, cho API chỉ có mã mục. */
export async function isOffItemId(id: string) {
  if (offTools().length === 0) return false;
  try {
    const { db } = server();
    const item = await findItemTitle(db, id);
    const access = item && (await findItemAccess(db, item.slug));
    return Boolean(access && isOff(access));
  } catch {
    // Mã sai dạng hay mất database: để API tự trả lỗi.
    return false;
  }
}
