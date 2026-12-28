/** Đọc blog từ database rồi đổi sang dạng màn hình cần. */
import "server-only";
import { findPost, listBlogPosts } from "@piochio/adapters";
import { POST_CATEGORIES, type PostCategory, type PostDoc } from "@piochio/contracts";
import { cleanBody, vnDay } from "@piochio/core";
import { connection } from "next/server";
import { cache } from "react";
import { findPost as findSample, formatDate } from "@/mock";
import type { PostCardData } from "@/ui/cards";
import { server } from "./context";

async function database() {
  await connection();
  return server().db;
}

/** Ảnh tải lên; bài mẫu chưa có thì dùng tranh trong code; còn lại ảnh mặc định. */
export const postArt = (slug: string, coverFileId: string | null) =>
  coverFileId ? `/api/files/${coverFileId}` : (findSample(slug)?.art ?? "/mau/mac-dinh.svg");

export async function getPostCards(options: { category?: string; limit?: number } = {}) {
  const rows = await listBlogPosts(await database(), options);
  return rows.map(
    (row): PostCardData => ({
      href: `/blog/${row.slug}`,
      art: postArt(row.slug, row.coverFileId),
      category: POST_CATEGORIES[row.category as PostCategory],
      title: row.title,
      summary: row.summary,
      date: row.publishedAt ? formatDate(vnDay(row.publishedAt)) : "",
    }),
  );
}

/** Một bài ở mọi trạng thái; nơi gọi kiểm quyền xem. */
export const getPost = cache(async (slug: string) => {
  const row = await findPost(await database(), slug);
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: (row.category ?? "huong-dan") as PostCategory,
    status: row.status,
    author: row.author,
    hasAiContent: row.hasAiContent,
    date: row.publishedAt ? formatDate(vnDay(row.publishedAt)) : "",
    cover: row.coverFileId,
    art: postArt(row.slug, row.coverFileId),
    // Lọc lại lúc đọc, phòng dữ liệu ghi ngoài API.
    body: cleanBody(row.body).body as PostDoc,
    items: row.items,
  };
});

export type BlogPost = NonNullable<Awaited<ReturnType<typeof getPost>>>;
