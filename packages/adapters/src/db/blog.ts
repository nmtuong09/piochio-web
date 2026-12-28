/** Truy vấn cho blog, khu của nhóm và sơ đồ trang. */
import type { PostFormValues } from "@piochio/contracts";
import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { items, needs, postItems, posts } from "./schema/index.ts";

/** Slug các mục gắn với bài, theo thứ tự đã chọn. */
export async function postItemSlugs(db: Db | Tx, postId: string) {
  const rows = await db
    .select({ slug: items.slug })
    .from(postItems)
    .innerJoin(items, eq(items.id, postItems.itemId))
    .where(eq(postItems.postId, postId))
    .orderBy(asc(postItems.position));
  return rows.map((row) => row.slug);
}

const cardColumns = {
  slug: posts.slug,
  title: posts.title,
  summary: posts.summary,
  category: posts.category,
  coverFileId: posts.coverFileId,
  publishedAt: posts.publishedAt,
};

/** Bài đã đăng, mới nhất đứng trước. */
export const listBlogPosts = (db: Db, { category, limit }: { category?: string; limit?: number }) =>
  db
    .select(cardColumns)
    .from(posts)
    .where(
      and(
        eq(posts.status, "published"),
        category ? sql`${posts.category} = ${category}` : undefined,
      ),
    )
    .orderBy(desc(posts.publishedAt), asc(posts.slug))
    .limit(limit ?? 500);

/** Một bài ở mọi trạng thái. Người gọi quyết định ai được xem. */
export async function findPost(db: Db, slug: string) {
  const [row] = await db
    .select({
      ...cardColumns,
      id: posts.id,
      status: posts.status,
      body: posts.body,
      author: posts.authorName,
      hasAiContent: posts.hasAiContent,
      version: posts.version,
    })
    .from(posts)
    .where(eq(posts.slug, slug));
  return row ? { ...row, items: await postItemSlugs(db, row.id) } : null;
}

export async function findPostStatus(db: Db, slug: string) {
  const [row] = await db.select({ status: posts.status }).from(posts).where(eq(posts.slug, slug));
  return row?.status;
}

/** Bài của nhóm, mọi trạng thái, mới sửa đứng trước. */
export const listTeamPosts = (db: Db) =>
  db
    .select({
      slug: posts.slug,
      title: posts.title,
      category: posts.category,
      status: posts.status,
      updatedAt: posts.updatedAt,
      publisher: sql<
        string | null
      >`(select p.published_by_name from publications p where p.post_id = ${posts}.id order by p.published_at desc limit 1)`,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt), asc(posts.slug));

/** Dòng trong database viết lại thành giá trị biểu mẫu. */
export function postForm(row: typeof posts.$inferSelect, slugs: string[]): PostFormValues {
  return {
    title: row.title,
    summary: row.summary,
    category: row.category ?? "huong-dan",
    items: slugs,
    body: row.body as Record<string, unknown>,
    ai: row.hasAiContent ? "1" : "0",
    rights: row.status === "published",
    reviewer: "",
  };
}

export async function findTeamPost(db: Db, slug: string) {
  const [row] = await db.select().from(posts).where(eq(posts.slug, slug));
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    version: row.version,
    coverId: row.coverFileId,
    values: postForm(row, await postItemSlugs(db, row.id)),
  };
}

/** Mục chọn được để gắn vào bài: mọi trạng thái trừ Đã ẩn. */
export const listAttachableItems = (db: Db) =>
  db
    .select({ slug: items.slug, title: items.title, status: items.status })
    .from(items)
    .where(inArray(items.status, ["draft", "published"]))
    .orderBy(desc(items.updatedAt), asc(items.slug));

export const listNeeds = (db: Db) =>
  db
    .select({
      id: needs.id,
      grade: needs.grade,
      subject: needs.subject,
      area: needs.area,
      content: needs.content,
      email: needs.email,
      createdAt: needs.createdAt,
      seenAt: needs.seenAt,
    })
    .from(needs)
    .orderBy(desc(needs.createdAt))
    .limit(200);

export async function countUnseenNeeds(db: Db) {
  const [row] = await db.select({ total: count() }).from(needs).where(isNull(needs.seenAt));
  return row?.total ?? 0;
}

/** Đường dẫn cho `sitemap.xml`: mục và bài đã đăng. */
export async function listPublicPaths(db: Db) {
  const [itemRows, postRows] = await Promise.all([
    db
      .select({ slug: items.slug, updatedAt: items.updatedAt })
      .from(items)
      .where(eq(items.status, "published")),
    db
      .select({ slug: posts.slug, updatedAt: posts.updatedAt })
      .from(posts)
      .where(eq(posts.status, "published")),
  ]);
  return [
    ...itemRows.map((row) => ({ path: `/cho/${row.slug}`, updatedAt: row.updatedAt })),
    ...postRows.map((row) => ({ path: `/blog/${row.slug}`, updatedAt: row.updatedAt })),
  ];
}
