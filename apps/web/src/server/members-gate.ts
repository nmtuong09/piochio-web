/**
 * Lúc chạy thử (`MEMBERS_ONLY`), chỉ thành viên nhóm xem được trang. Xét ở `proxy.ts`, trước mọi
 * trang và API. Khách vẫn cần trang đăng nhập và hai trang mà ô đồng ý dẫn tới.
 */
import type { Actor } from "@piochio/core";

const OPEN = new Set([
  "/dang-nhap",
  "/dieu-khoan",
  "/du-lieu-ca-nhan",
  "/robots.txt",
  // Đăng nhập thử; bản production tự trả 404.
  "/dev/vao",
]);

const isOpen = (path: string) => OPEN.has(path) || path.startsWith("/api/auth/");

/** Trả lời thay cho trang khi người gọi không được vào; `undefined` là cho qua. */
export async function membersGate(
  { path, search = "", method = "GET" }: { path: string; search?: string; method?: string },
  origin: string,
  readActor: () => Promise<Actor>,
): Promise<Response | undefined> {
  if (isOpen(path)) return undefined;
  // Không đọc được phiên (ví dụ mất database) thì coi như khách: đóng chứ không mở.
  const actor = await readActor().catch((): Actor => ({ kind: "guest" }));
  if (actor.kind === "member") return undefined;
  if (path.startsWith("/api/")) return Response.json({ code: "UNAUTHENTICATED" }, { status: 401 });
  const to = new URL("/dang-nhap", origin);
  if (method === "GET" && path !== "/") to.searchParams.set("quay", path + search);
  return new Response(null, {
    status: 303,
    headers: { Location: to.href, "Cache-Control": "no-store" },
  });
}
