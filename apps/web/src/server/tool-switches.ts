/** Công tắc công cụ AI (kế hoạch 9): tắt thì mục đã đăng của công cụ đó coi như không có. */
import "server-only";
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
