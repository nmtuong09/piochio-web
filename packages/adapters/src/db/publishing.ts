/** Ghi khi nhóm lưu, đăng, ẩn mục, và truy vấn cho khu của nhóm. */
import type { ItemFormValues, PostDoc } from "@piochio/contracts";
import { SUBJECTS, titleSlug } from "@piochio/contracts";
import { type PublishingTx, type PublishingUnitOfWork, searchText } from "@piochio/core";
import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { enqueue, type Queue } from "../jobs/queue.ts";
import { postForm, postItemIds } from "./blog.ts";
import type { Db, Tx } from "./client.ts";
import {
  experiments,
  files,
  itemImages,
  items,
  members,
  postFiles,
  postItems,
  posts,
  publications,
  reviewTokens,
} from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

const imageCount = sql<number>`(select count(*)::int from item_images ii where ii.item_id = ${items}.id)`;

type ItemRow = typeof items.$inferSelect;

/** Dòng trong database viết lại thành giá trị biểu mẫu. */
function formOf(row: ItemRow, labs: (typeof experiments.$inferSelect)[]): ItemFormValues {
  return {
    type: row.type,
    group: row.appGroup === "lab" ? "1" : row.appGroup === "ai_tool" ? "2" : "0",
    experiments: labs
      .map((e) => `${e.name} | ${SUBJECTS[e.subject as keyof typeof SUBJECTS]} | ${e.question}`)
      .join("\n"),
    title: row.title,
    summary: row.summary,
    description: row.description,
    grades: row.grades as ItemFormValues["grades"],
    subjects: row.subjects as ItemFormValues["subjects"],
    areas: row.areas as ItemFormValues["areas"],
    purposes: row.purposes as ItemFormValues["purposes"],
    link: row.launchUrl ?? "",
    guide: row.guideUrl ?? "",
    ai: row.hasAiContent ? "1" : "0",
    callsAi: row.callsAi ? "1" : "0",
    author: row.authorName,
    source: row.sourceLicense ?? "",
    rights: row.status === "published",
    reviewer: "",
  };
}

const labsOf = (db: Db | Tx, itemId: string) =>
  db
    .select()
    .from(experiments)
    .where(eq(experiments.itemId, itemId))
    .orderBy(asc(experiments.position));

const postRepo = (tx: Tx): PublishingTx["posts"] => ({
  async lock(id) {
    const [row] = await tx.select().from(posts).where(eq(posts.id, id)).for("update");
    return row ? { ...row, body: row.body as PostDoc } : null;
  },
  async slugs(id) {
    const rows = await tx
      .select({ slug: posts.slug })
      .from(posts)
      .where(id ? ne(posts.id, id) : undefined);
    return rows.map((row) => row.slug);
  },
  async insert(post) {
    const [row] = await tx.insert(posts).values(post).returning({ id: posts.id });
    if (!row) throw new Error("Không thêm được bài");
    return row.id;
  },
  async update(id, patch) {
    await tx
      .update(posts)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(posts.id, id));
  },
  async itemIds(ids) {
    if (ids.length === 0) return [];
    const rows = await tx.select({ id: items.id }).from(items).where(inArray(items.id, ids));
    const known = new Set(rows.map((row) => row.id));
    return [...new Set(ids)].filter((id) => known.has(id));
  },
  async setItems(id, itemIds) {
    await tx.delete(postItems).where(eq(postItems.postId, id));
    if (itemIds.length === 0) return;
    await tx
      .insert(postItems)
      .values(itemIds.map((itemId, index) => ({ postId: id, itemId, position: index + 1 })));
  },
  async setFiles(id, fileIds) {
    await tx.delete(postFiles).where(eq(postFiles.postId, id));
    if (fileIds.length === 0) return;
    await tx.insert(postFiles).values(fileIds.map((fileId) => ({ postId: id, fileId })));
  },
  async formValues(id) {
    const [row] = await tx.select().from(posts).where(eq(posts.id, id));
    if (!row) throw new Error("Không thấy bài");
    return postForm(row, await postItemIds(tx, id));
  },
});

const repos = (tx: Tx, queue: () => Promise<Queue>): PublishingTx => ({
  posts: postRepo(tx),
  items: {
    async lock(id) {
      const [row] = await tx.select().from(items).where(eq(items.id, id)).for("update");
      if (!row) return null;
      const [counted] = await tx.select({ imageCount }).from(items).where(eq(items.id, id));
      return { ...row, toolKey: row.aiToolKey, imageCount: counted?.imageCount ?? 0 };
    },
    others: (id) =>
      tx
        .select({ title: items.title, slug: items.slug })
        .from(items)
        .where(id ? ne(items.id, id) : undefined),
    async insert({ toolKey, slug, ...draft }) {
      const [row] = await tx
        .insert(items)
        .values({
          ...draft,
          slug,
          aiToolKey: toolKey as ItemRow["aiToolKey"],
          searchText: searchText(draft.title, draft.summary),
        })
        .returning({ id: items.id });
      if (!row) throw new Error("Không thêm được mục");
      return row.id;
    },
    async update(id, { toolKey, ...patch }) {
      const [current] = await tx
        .select({ title: items.title, summary: items.summary })
        .from(items)
        .where(eq(items.id, id));
      await tx
        .update(items)
        .set({
          ...patch,
          ...(toolKey === undefined ? {} : { aiToolKey: toolKey as ItemRow["aiToolKey"] }),
          searchText: searchText(
            patch.title ?? current?.title ?? "",
            patch.summary ?? current?.summary ?? "",
          ),
          updatedAt: new Date(),
        })
        .where(eq(items.id, id));
    },
    async setImages(id, fileIds) {
      await tx.delete(itemImages).where(eq(itemImages.itemId, id));
      if (fileIds.length === 0) return;
      await tx
        .insert(itemImages)
        .values(fileIds.map((fileId, index) => ({ itemId: id, fileId, position: index + 1 })));
    },
    async setExperiments(id, lines) {
      const before = await labsOf(tx, id);
      await tx.delete(experiments).where(eq(experiments.itemId, id));
      if (lines.length === 0) return;
      const used = new Set<string>();
      await tx.insert(experiments).values(
        lines.map((line, index) => {
          let slug = titleSlug(line.name);
          for (let n = 2; used.has(slug); n += 1) slug = `${titleSlug(line.name)}-${n}`;
          used.add(slug);
          // Giữ mã, ảnh và phần "đổi được" của thí nghiệm cũ cùng đường dẫn.
          const old = before.find((e) => e.slug === slug);
          return {
            ...(old ? { id: old.id, imageFileId: old.imageFileId } : {}),
            itemId: id,
            slug,
            ...line,
            adjustable: old?.adjustable ?? "",
            position: index + 1,
          };
        }),
      );
    },
    async formValues(id) {
      const [row] = await tx.select().from(items).where(eq(items.id, id));
      if (!row) throw new Error("Không thấy mục");
      return formOf(row, await labsOf(tx, id));
    },
  },
  files: {
    async kinds(ids) {
      if (ids.length === 0) return new Map();
      const rows = await tx
        .select({ id: files.id, kind: files.kind })
        .from(files)
        .where(inArray(files.id, ids));
      return new Map(rows.map((row) => [row.id, row.kind]));
    },
  },
  members: {
    async names() {
      return (await tx.select({ name: members.name }).from(members)).map((row) => row.name);
    },
  },
  publications: {
    async add({ publisher, reviewer, at, ...target }) {
      const [row] = await tx
        .insert(publications)
        .values({
          ...target,
          publishedByName: publisher,
          reviewerName: reviewer,
          rightsConfirmedByName: publisher,
          rightsConfirmedAt: at,
          publishedAt: at,
        })
        .returning({ id: publications.id });
      if (!row) throw new Error("Không ghi được lần đăng");
      return row.id;
    },
    async addToken({ hash, publicationId, expiresAt }) {
      await tx.insert(reviewTokens).values({ tokenHash: hash, publicationId, expiresAt });
    },
    async lockToken(hash) {
      const [token] = await tx
        .select()
        .from(reviewTokens)
        .where(eq(reviewTokens.tokenHash, hash))
        .for("update");
      if (!token) return null;
      const [publication] = await tx
        .select({
          publicationId: publications.id,
          itemId: publications.itemId,
          postId: publications.postId,
        })
        .from(publications)
        .where(eq(publications.id, token.publicationId));
      if (!publication) return null;
      return { ...publication, expiresAt: token.expiresAt, usedAt: token.usedAt };
    },
    async isLatest(publicationId) {
      const { rows } = await tx.execute<{ latest: boolean }>(sql`
        select not exists (
          select 1 from publications newer
          where (newer.item_id = pub.item_id or newer.post_id = pub.post_id)
            and (newer.published_at, newer.id) > (pub.published_at, pub.id)
        ) as latest
        from publications pub where pub.id = ${publicationId}`);
      return rows[0]?.latest ?? false;
    },
    async useToken(hash, at) {
      await tx.update(reviewTokens).set({ usedAt: at }).where(eq(reviewTokens.tokenHash, hash));
    },
  },
  jobs: {
    async reviewNotice(publicationId, token) {
      await enqueue(await queue(), "email.review-notice", { publicationId, token }, tx);
    },
  },
});

/** `queue` mở trước khi vào giao dịch thì tốt hơn, nhưng chỉ lúc đăng mới cần tới. */
export const publishingUnitOfWork = (db: Db, queue: () => Promise<Queue>): PublishingUnitOfWork =>
  unitOfWork(db, (tx) => repos(tx, queue));

/** Danh sách mục của nhóm, mọi trạng thái, mới sửa đứng trước. */
export const listTeamItems = (db: Db) =>
  db
    .select({
      slug: items.slug,
      title: items.title,
      summary: items.summary,
      type: items.type,
      appGroup: items.appGroup,
      toolKey: items.aiToolKey,
      grades: items.grades,
      subjects: items.subjects,
      areas: items.areas,
      status: items.status,
      updatedAt: items.updatedAt,
      publisher: sql<
        string | null
      >`(select p.published_by_name from publications p where p.item_id = ${items}.id order by p.published_at desc limit 1)`,
    })
    .from(items)
    .orderBy(desc(items.updatedAt), asc(items.slug));

/** Một mục để sửa: giá trị biểu mẫu kèm ảnh và file đang gắn. */
export async function findTeamItem(db: Db, slug: string) {
  const [row] = await db.select().from(items).where(eq(items.slug, slug));
  if (!row) return null;
  const images = await db
    .select({ id: itemImages.fileId })
    .from(itemImages)
    .where(eq(itemImages.itemId, row.id))
    .orderBy(asc(itemImages.position));
  const [file] = row.fileId
    ? await db
        .select({ id: files.id, name: files.originalName })
        .from(files)
        .where(eq(files.id, row.fileId))
    : [];
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    version: row.version,
    builtin: row.launchKind === "builtin",
    imageIds: images.map((image) => image.id),
    file: file ?? null,
    values: formOf(row, await labsOf(db, row.id)),
  };
}

/** Mục đã đăng nhắc bổ sung hướng dẫn (học liệu không cần). */
export const listItemsWithoutGuide = (db: Db) =>
  db
    .select({ slug: items.slug, title: items.title })
    .from(items)
    .where(
      and(
        eq(items.status, "published"),
        ne(items.type, "material"),
        isNull(items.guideUrl),
        isNull(items.guidePostId),
        sql`not exists (select 1 from post_items pi join posts p on p.id = pi.post_id
          where pi.item_id = ${items}.id and p.status = 'published' and p.category = 'huong-dan')`,
      ),
    )
    .orderBy(desc(items.publishedAt))
    .limit(4);

/** Link "Tôi chưa xem" này là của mục hay của bài, để trang gọi đúng tên. */
export async function findReviewKind(db: Db, tokenHash: string) {
  const [row] = await db
    .select({ postId: publications.postId })
    .from(reviewTokens)
    .innerJoin(publications, eq(publications.id, reviewTokens.publicationId))
    .where(eq(reviewTokens.tokenHash, tokenHash));
  return row?.postId ? ("bài" as const) : ("mục" as const);
}

/** Ảnh đã tải lên. `published` là có mục hoặc bài Đã đăng đang dùng. */
export async function findImage(db: Db, fileId: string) {
  const [row] = await db
    .select({
      storageKey: files.storageKey,
      mime: files.mime,
      published: sql<boolean>`exists (
        select 1 from item_images ii join items i on i.id = ii.item_id
        where ii.file_id = ${files}.id and i.status = 'published')
        or exists (
        select 1 from posts p where p.status = 'published' and (p.cover_file_id = ${files}.id
          or exists (select 1 from post_files pf where pf.post_id = p.id and pf.file_id = ${files}.id)))`,
    })
    .from(files)
    .where(and(eq(files.id, fileId), eq(files.kind, "image")));
  return row;
}
