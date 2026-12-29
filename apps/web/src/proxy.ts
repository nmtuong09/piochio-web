import { findItemAccess, findPostStatus, listExperiments, listToolItems } from "@piochio/adapters";
import { canOpenItem, canSeeItem, canSeePost } from "@piochio/core";
import { type NextRequest, NextResponse } from "next/server";
import { HIDDEN_SLUG_HEADER } from "@/lib/hidden-slug";
import { aiToolCards } from "@/mock/ai-tools";
import { server } from "@/server/context";
import { membersGate } from "@/server/members-gate";
import { actorFromHeaders } from "@/server/session";
import { isOff, isOffItemId, offTools } from "@/server/tool-switches";

/** Đường dẫn API chỉ thuộc một công cụ. `/api/ai/generate` dùng chung nên use case tự xét. */
const TOOL_APIS = {
  "lesson-plan": "lesson",
  exam: "exam",
  "video-jobs": "video",
  "video-files": "video",
} as const;

const apiMissing = () => Response.json({ code: "NOT_FOUND" }, { status: 404 });

/**
 * Lúc chạy thử thì chặn người ngoài nhóm trước (`members-gate.ts`).
 *
 * Trả mã 404 cho mục không có, còn nháp hoặc đã ẩn, và cho trang Công cụ AI khi đã tắt hết
 * (FR-CC-01). Next gửi mã 200 trước khi trang kịp đọc
 * database, nên phải xét ở đây rồi chuyển sang một địa chỉ không có trang (app/not-found.tsx).
 * Đây chỉ là mã trả về; quyền xem vẫn do từng trang tự kiểm.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const { env } = server();
  if (env.MEMBERS_ONLY) {
    const stopped = await membersGate(
      { path: pathname, search, method: request.method },
      env.APP_ORIGIN,
      () => actorFromHeaders(request.headers),
    );
    if (stopped) return stopped;
  }

  const [, area, rawSlug = "", open] = pathname.split("/");
  // Công cụ tắt thì API trả 404 cho mọi người gọi, trước cả bước kiểm đăng nhập và dữ liệu.
  if (area === "api") {
    if (rawSlug === "items")
      return (await isOffItemId(open ?? "")) ? apiMissing() : NextResponse.next();
    const tool = TOOL_APIS[rawSlug as keyof typeof TOOL_APIS];
    return tool && offTools().includes(tool) ? apiMissing() : NextResponse.next();
  }

  const headers = new Headers(request.headers);
  headers.delete(HIDDEN_SLUG_HEADER);
  const pass = () => NextResponse.next({ request: { headers } });
  const missing = () =>
    NextResponse.rewrite(new URL("/khong-co-trang-nay", request.url), { request: { headers } });

  const checked = area === "cong-cu" ? !rawSlug : ["cho", "blog"].includes(area ?? "") && rawSlug;
  if (!checked) return pass();

  // Chuyển trang trong ứng dụng không cần mã trả về, bỏ qua để khỏi đọc database hai lần.
  if (request.headers.get("sec-fetch-dest") === "empty") return pass();

  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return missing();
  }
  try {
    if (area === "cong-cu") {
      const { db } = server();
      const [experiments, tools] = await Promise.all([
        listExperiments(db),
        listToolItems(db, offTools()),
      ]);
      const any = tools.some((tool) => aiToolCards.some((card) => card.toolKey === tool.toolKey));
      return any || experiments.length > 0 ? pass() : missing();
    }
    if (area === "blog") {
      const status = await findPostStatus(server().db, slug);
      const actor = await actorFromHeaders(request.headers);
      return status && canSeePost(status, actor) ? pass() : missing();
    }
    const item = await findItemAccess(server().db, slug);
    const actor = await actorFromHeaders(request.headers);
    if (!item || isOff(item)) return missing();
    if (open) return canOpenItem(item, actor) ? pass() : missing();
    if (item.status === "hidden") {
      headers.set(HIDDEN_SLUG_HEADER, slug);
      return missing();
    }
    return canSeeItem(item.status, actor) ? pass() : missing();
  } catch {
    // Mất database: để trang tự hiện màn báo lỗi.
    return pass();
  }
}

// Mọi đường dẫn trừ file tĩnh của Next, để `MEMBERS_ONLY` không sót trang nào. API tải file của
// nhóm đi thẳng: Next cắt thân yêu cầu qua proxy ở 10 MB, và API đó tự đòi thành viên.
export const config = { matcher: ["/((?!_next/|api/team/files).*)"] };
