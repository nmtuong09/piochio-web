/** Ai đang xem trang. */
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { actorFromHeaders } from "@/server/session";
import type { Viewer } from "@/ui/viewer";

/** Một lần đọc phiên cho cả trang. */
export const getActor = cache(async () => actorFromHeaders(await headers()));

/** Trang của khu nhóm: người không phải thành viên nhận 404. */
export async function requireMember() {
  const actor = await getActor();
  if (actor.kind !== "member") notFound();
  return actor;
}

export async function getViewer(): Promise<Viewer> {
  // Đọc cookie trước để Next biết trang phụ thuộc yêu cầu, không dựng sẵn lúc build.
  await cookies();
  let actor: Awaited<ReturnType<typeof getActor>>;
  try {
    actor = await getActor();
  } catch {
    // Mất database: trang vẫn hiện khung, phần nội dung tự báo lỗi.
    return { kind: "guest" };
  }
  if (actor.kind === "teacher") return { kind: "teacher", name: "cô Hạnh", creditsLeft: 4 };
  if (actor.kind === "member") return { kind: "member" };
  return actor;
}
