/** Truy vấn cho các màn hình của chợ. Chỉ trả trường màn hình cần. */
import type { AiToolKey } from "@piochio/contracts";
import { queryWords } from "@piochio/core";
import {
  and,
  arrayOverlaps,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  like,
  ne,
  notInArray,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { Db } from "./client.ts";
import { experiments, files, items, posts } from "./schema/index.ts";

export type MarketKind = "tro-choi" | "cong-cu" | "hoc-lieu";

export type MarketFilter = {
  q?: string;
  cap?: string[];
  /** Môn và lĩnh vực mầm non tính chung một bộ lọc. */
  mon?: string[];
  loai?: MarketKind | "";
  mucDich?: string[];
  sap?: "" | "moi";
};

const cardColumns = {
  id: items.id,
  slug: items.slug,
  title: items.title,
  type: items.type,
  appGroup: items.appGroup,
  toolKey: items.aiToolKey,
  summary: items.summary,
  grades: items.grades,
  subjects: items.subjects,
  areas: items.areas,
  purposes: items.purposes,
  useCount: items.useCount,
  publishedAt: items.publishedAt,
  status: items.status,
  hasAiContent: items.hasAiContent,
  callsAi: items.callsAi,
  betaSubject: items.betaSubject,
  author: items.authorName,
  imageIds: sql<
    string[]
  >`array(select ii.file_id::text from item_images ii where ii.item_id = ${items}.id order by ii.position)`,
};

const published = eq(items.status, "published");
/** Bỏ mục của công cụ AI đang tắt (FR-CC-01, FR-CHO-05). `off` là mã các công cụ tắt. */
export const switchedOn = (off: string[]) =>
  off.length
    ? or(isNull(items.aiToolKey), notInArray(items.aiToolKey, off as AiToolKey[]))
    : undefined;
/** Danh sách chợ, bộ lọc, trang chủ và gợi ý không bao giờ chứa livestream. */
const inMarket = and(published, ne(items.type, "livestream"));

const byKind: Record<MarketKind, SQL> = {
  "tro-choi": sql`${items.type} <> 'material' and coalesce(${items.appGroup}, 'game') = 'game'`,
  "cong-cu": sql`${items.appGroup} in ('lab', 'ai_tool')`,
  "hoc-lieu": sql`${items.type} = 'material'`,
};

const popular = [desc(items.useCount), desc(items.publishedAt), asc(items.id)];
const newest = [desc(items.publishedAt), desc(items.useCount), asc(items.id)];

/** `%`, `_` và `\` trong từ khóa là chữ thường. */
const contains = (word: string) => like(items.searchText, `%${word.replace(/[\\%_]/g, "\\$&")}%`);

function marketWhere({ q = "", cap, mon, loai, mucDich }: MarketFilter) {
  return and(
    inMarket,
    ...queryWords(q).map(contains),
    cap?.length ? arrayOverlaps(items.grades, cap) : undefined,
    mon?.length
      ? or(arrayOverlaps(items.subjects, mon), arrayOverlaps(items.areas, mon))
      : undefined,
    loai ? byKind[loai] : undefined,
    mucDich?.length ? arrayOverlaps(items.purposes, mucDich) : undefined,
  );
}

export async function listMarketItems(
  db: Db,
  filter: MarketFilter,
  page: { current: number; size: number },
  off: string[] = [],
) {
  const where = and(marketWhere(filter), switchedOn(off));
  const [counted] = await db.select({ total: count() }).from(items).where(where);
  const total = counted?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / page.size));
  const current = Math.min(Math.max(page.current, 1), pages);
  const rows = await db
    .select(cardColumns)
    .from(items)
    .where(where)
    .orderBy(...(filter.sap === "moi" ? newest : popular))
    .limit(page.size)
    .offset((current - 1) * page.size);
  return { rows, total, pages, current };
}

/** Để đếm số mục ở từng lựa chọn lọc và ở từng cấp học. */
export const listMarketFacets = (db: Db, off: string[] = []) =>
  db
    .select({
      type: items.type,
      appGroup: items.appGroup,
      grades: items.grades,
      subjects: items.subjects,
      areas: items.areas,
      purposes: items.purposes,
    })
    .from(items)
    .where(and(inMarket, switchedOn(off)));

/** Ba mục cùng cấp và cùng môn hoặc lĩnh vực, dùng nhiều đứng trước. */
export function listRelatedItems(
  db: Db,
  item: { id: string; grades: string[]; subjects: string[]; areas: string[] },
  off: string[] = [],
) {
  const topics = [...item.subjects, ...item.areas];
  if (item.grades.length === 0 || topics.length === 0) return Promise.resolve([]);
  return db
    .select(cardColumns)
    .from(items)
    .where(
      and(
        inMarket,
        switchedOn(off),
        ne(items.id, item.id),
        arrayOverlaps(items.grades, item.grades),
        or(arrayOverlaps(items.subjects, topics), arrayOverlaps(items.areas, topics)),
      ),
    )
    .orderBy(...popular)
    .limit(3);
}

export const listLivestreamItems = (db: Db) =>
  db
    .select(cardColumns)
    .from(items)
    .where(and(published, eq(items.type, "livestream")))
    .orderBy(...popular);

export const listPublishedBySlugs = (db: Db, slugs: string[], off: string[] = []) =>
  db
    .select(cardColumns)
    .from(items)
    .where(and(published, switchedOn(off), inArray(items.slug, slugs)));

/** Mục thí nghiệm và công cụ AI đã đăng: để tô sáng mục menu và dựng dải trang chủ. */
export const listToolItems = (db: Db, off: string[] = []) =>
  db
    .select(cardColumns)
    .from(items)
    .where(and(published, switchedOn(off), inArray(items.appGroup, ["lab", "ai_tool"])))
    .orderBy(...popular);

/** Một mục theo đường dẫn, ở mọi trạng thái. Người gọi quyết định ai được xem. */
export async function findItemBySlug(db: Db, slug: string) {
  const [row] = await db
    .select({
      ...cardColumns,
      description: items.description,
      launchKind: items.launchKind,
      launchUrl: items.launchUrl,
      guideUrl: items.guideUrl,
      source: items.sourceLicense,
      fileId: items.fileId,
      fileMime: files.mime,
      fileSize: files.sizeBytes,
      guideSlug: posts.slug,
      guideTitle: posts.title,
      guideStatus: posts.status,
    })
    .from(items)
    .leftJoin(files, eq(files.id, items.fileId))
    // Hướng dẫn: bài ghi ở mục, không có thì bài Hướng dẫn đã đăng mới nhất gắn mục này.
    .leftJoin(
      posts,
      eq(
        posts.id,
        sql`coalesce(${items}.guide_post_id, (select p.id from post_items pi
          join posts p on p.id = pi.post_id
          where pi.item_id = ${items}.id and p.status = 'published' and p.category = 'huong-dan'
          order by p.published_at desc limit 1))`,
      ),
    )
    .where(eq(items.slug, slug));
  return row;
}

const experimentRows = (db: Db, where: SQL) =>
  db
    .select({
      id: experiments.id,
      slug: experiments.slug,
      name: experiments.name,
      subject: experiments.subject,
      question: experiments.question,
      adjustable: experiments.adjustable,
      itemSlug: items.slug,
      itemId: items.id,
      grades: items.grades,
      betaSubject: items.betaSubject,
    })
    .from(experiments)
    .innerJoin(items, eq(items.id, experiments.itemId))
    .where(where)
    .orderBy(asc(items.publishedAt), asc(items.slug), asc(experiments.position));

/** Thí nghiệm của các mục đã đăng. */
export const listExperiments = (db: Db) => experimentRows(db, published);

/** Thí nghiệm của một mục ở mọi trạng thái, để nhóm xem trước bản nháp. */
export const listItemExperiments = (db: Db, itemId: string) =>
  experimentRows(db, eq(items.id, itemId));

/** Loại và trạng thái, để quyết định mã trả về trước khi dựng trang. */
export async function findItemAccess(db: Db, slug: string) {
  const [row] = await db
    .select({ type: items.type, status: items.status, toolKey: items.aiToolKey })
    .from(items)
    .where(eq(items.slug, slug));
  return row;
}

/** Học liệu để tải. Trạng thái trả kèm để người gọi kiểm quyền. */
export async function findDownload(db: Db, itemId: string) {
  const [row] = await db
    .select({
      slug: items.slug,
      status: items.status,
      fileId: files.id,
      storageKey: files.storageKey,
      mime: files.mime,
      originalName: files.originalName,
    })
    .from(items)
    .innerJoin(files, eq(files.id, items.fileId))
    .where(and(eq(items.id, itemId), eq(items.type, "material")));
  return row;
}

/** Học liệu có tệp, để chọn làm tài liệu nguồn. Thành viên nhóm thấy cả mục chưa đăng. */
export const listSourceMaterials = (db: Db, withDrafts: boolean) =>
  db
    .select({ id: items.id, title: items.title, mime: files.mime })
    .from(items)
    .innerJoin(files, eq(files.id, items.fileId))
    .where(and(eq(items.type, "material"), withDrafts ? undefined : published))
    .orderBy(asc(items.title), asc(items.id));

export async function findItemTitle(db: Db, itemId: string) {
  const [row] = await db
    .select({ title: items.title, slug: items.slug, status: items.status })
    .from(items)
    .where(eq(items.id, itemId));
  return row;
}
