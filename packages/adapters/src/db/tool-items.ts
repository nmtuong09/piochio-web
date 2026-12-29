/** Bốn mục công cụ AI có sẵn trong code. Biểu mẫu của nhóm không tạo được vì không đặt khóa công cụ. */
import { searchText } from "@piochio/core";
import { isNotNull } from "drizzle-orm";
import type { Db } from "./client.ts";
import { items } from "./schema/index.ts";

export type ToolItem = Pick<
  typeof items.$inferInsert,
  | "slug"
  | "title"
  | "summary"
  | "description"
  | "grades"
  | "subjects"
  | "areas"
  | "purposes"
  | "betaSubject"
> & { aiToolKey: "lesson" | "exam" | "game-workshop" | "video" };

/**
 * Thêm ở trạng thái Nháp; thành viên nhóm vẫn phải thêm ảnh, chọn người xem lại rồi đăng.
 * Công cụ đã có mục thì bỏ qua. Trả về slug của các mục vừa thêm.
 */
export async function addToolItems(db: Db, tools: ToolItem[]) {
  const existing = await db
    .select({ key: items.aiToolKey })
    .from(items)
    .where(isNotNull(items.aiToolKey));
  const missing = tools.filter((tool) => !existing.some((row) => row.key === tool.aiToolKey));
  if (missing.length === 0) return [];
  const added = await db
    .insert(items)
    .values(
      missing.map((tool) => ({
        ...tool,
        type: "app" as const,
        appGroup: "ai_tool" as const,
        searchText: searchText(tool.title ?? "", tool.summary ?? ""),
        launchKind: "builtin" as const,
        callsAi: true,
        // Công cụ trong code gọi AI qua máy chủ của trang.
        aiGatewayConfirmed: true,
        hasAiContent: true,
      })),
    )
    .onConflictDoNothing()
    .returning({ slug: items.slug });
  return added.map((row) => row.slug);
}
