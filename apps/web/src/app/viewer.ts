/** Ai đang xem trang. */
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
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
  if (actor.kind === "member") return { kind: "member", needsTerms: account.needsTerms };
  return {
    kind: "teacher",
    name: account.name,
    // Chưa gọi AI thật (G8) nên chưa trừ lượt nào.
    creditsLeft: server().env.AI_WEEKLY_CREDITS,
    confirmed: account.confirmed,
    needsTerms: account.needsTerms,
  };
}
