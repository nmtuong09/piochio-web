import { findItemAccess } from "@piochio/adapters";
import { canOpenItem, canSeeItem } from "@piochio/core";
import { type NextRequest, NextResponse } from "next/server";
import { actorFromRole, DEV_ROLE_COOKIE } from "@/app/viewer";
import { HIDDEN_SLUG_HEADER } from "@/lib/hidden-slug";
import { server } from "@/server/context";

/**
 * Trả mã 404 cho mục không có, còn nháp hoặc đã ẩn. Next gửi mã 200 trước khi trang kịp đọc
 * database, nên phải xét ở đây rồi chuyển sang một địa chỉ không có trang (app/not-found.tsx).
 * Đây chỉ là mã trả về; quyền xem vẫn do từng trang tự kiểm.
 */
export async function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete(HIDDEN_SLUG_HEADER);
  const pass = () => NextResponse.next({ request: { headers } });
  const missing = () =>
    NextResponse.rewrite(new URL("/khong-co-trang-nay", request.url), { request: { headers } });

  // Chuyển trang trong ứng dụng không cần mã trả về, bỏ qua để khỏi đọc database hai lần.
  if (request.headers.get("sec-fetch-dest") === "empty") return pass();

  const [, , rawSlug = "", open] = request.nextUrl.pathname.split("/");
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return missing();
  }
  try {
    const item = await findItemAccess(server().db, slug);
    const actor = actorFromRole(request.cookies.get(DEV_ROLE_COOKIE)?.value);
    if (!item) return missing();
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

export const config = { matcher: ["/cho/:slug", "/cho/:slug/mo"] };
