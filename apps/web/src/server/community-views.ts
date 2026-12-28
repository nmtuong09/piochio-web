/** Bình luận, đánh giá, báo cáo đổi sang dạng màn hình cần. */
import "server-only";
import { hasUsed, listComments, listRatings } from "@piochio/adapters";
import { type Actor, vnDay } from "@piochio/core";
import { formatDate } from "@/mock";
import { community } from "./community";
import { server } from "./context";

const GONE = "Người dùng đã xóa tài khoản";

export async function commentViews(postId: string, actor: Actor) {
  const { db } = server();
  const [rows, userId] = await Promise.all([listComments(db, postId), community().userId(actor)]);
  return rows
    .filter((row) => row.status === "visible" || actor.kind === "member")
    .map((row) => ({
      id: row.id,
      name: row.name ?? GONE,
      text: row.status === "visible" ? row.content : "",
      date: formatDate(vnDay(row.createdAt)),
      mine: userId !== undefined && row.userId === userId,
      hidden: row.status !== "visible",
    }));
}

export async function reviewViews(itemId: string, actor: Actor) {
  const { db } = server();
  const userId = await community().userId(actor);
  const [rows, used] = await Promise.all([
    listRatings(db, itemId),
    userId ? hasUsed(db, itemId, userId) : false,
  ]);
  return {
    used,
    ratings: rows.map((row) => ({
      id: row.id,
      name: row.name ?? GONE,
      stars: row.stars,
      text: row.content,
      mine: userId !== undefined && row.userId === userId,
    })),
  };
}
