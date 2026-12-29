/** Ai đang xem trang. */
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ai } from "@/server/ai";
import { server } from "@/server/context";
import { sessionFromHeaders } from "@/server/session";
import type { Viewer } from "@/ui/viewer";

/** Một lần đọc phiên cho cả trang. */
export const getSession = cache(async () => sessionFromHeaders(await headers()));
export const getActor = async () => (await getSession()).actor;

/** Trang của khu nhóm: người không phải thành viên nhận 404. */
export async function requireMember() {
  const actor = await getActor();
  if (actor.kind !== "member") notFound();
  return actor;
}

/** Khu Quản trị: thành viên không có quyền này cũng nhận 404. */
export async function requireAdmin() {
  const actor = await requireMember();
  if (!actor.isAdmin) notFound();
  return actor;
}

export async function getViewer(): Promise<Viewer> {
  // Đọc cookie trước để Next biết trang phụ thuộc yêu cầu, không dựng sẵn lúc build.
  await cookies();
  let session: Awaited<ReturnType<typeof getSession>>;
  try {
    session = await getSession();
  } catch {
    // Mất database: trang vẫn hiện khung, phần nội dung tự báo lỗi.
    return { kind: "guest" };
  }
  const { actor, account } = session;
  if (actor.kind === "guest" || !account) return { kind: "guest" };
  if (actor.kind === "member") {
    return { kind: "member", userId: account.id, needsTerms: account.needsTerms };
  }
  // Đếm lỗi thì trang vẫn hiện; máy chủ kiểm lại lượt ở mỗi lần gọi.
  const credits = await ai()
    .credits(actor)
    .catch(() => undefined);
  return {
    kind: "teacher",
    userId: account.id,
    name: account.name,
    creditsLeft: credits?.ok ? credits.value.left : server().env.AI_WEEKLY_CREDITS,
    confirmed: account.confirmed,
    needsTerms: account.needsTerms,
  };
}
