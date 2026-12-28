/** Bình luận, báo cáo, chấm sao (FR-BL-05, FR-DG-01, 02, FR-QT-01). */
import { REPORT_LABELS, type ReportCode } from "@piochio/contracts";
import type { CommunityTx, CommunityUnitOfWork, Target } from "@piochio/core";
import { and, asc, count, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { enqueue, type Queue } from "../jobs/queue.ts";
import type { Db, Tx } from "./client.ts";
import {
  comments,
  dutyWeeks,
  items,
  itemUsers,
  members,
  posts,
  ratings,
  reports,
  users,
} from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

const targetWhere = (target: Target) =>
  "itemId" in target ? eq(reports.itemId, target.itemId) : eq(reports.commentId, target.commentId);

/** Lời gọi tên nội dung bị báo cáo, kèm đường dẫn để mở. */
const described = sql<string>`case when ${reports.itemId} is not null
  then 'Mục "' || ${items.title} || '"'
  else 'Bình luận ở bài "' || ${posts.title} || '": "' ||
    coalesce(${reports.reportedText}, ${comments.content}) || '"' ||
    case when ${reports.reportedText} <> ${comments.content}
      then ' (người viết đã sửa thành: "' || ${comments.content} || '")' else '' end end`;
const path = sql<string>`case when ${reports.itemId} is not null
  then '/cho/' || ${items.slug} else '/blog/' || ${posts.slug} end`;

const reportRows = (db: Db | Tx) =>
  db
    .select({
      id: reports.id,
      label: described,
      path,
      reason: reports.reason,
      note: reports.note,
      createdAt: reports.createdAt,
      decision: reports.decision,
      decisionNote: reports.decisionNote,
      decidedByName: reports.decidedByName,
    })
    .from(reports)
    .leftJoin(items, eq(items.id, reports.itemId))
    .leftJoin(comments, eq(comments.id, reports.commentId))
    .leftJoin(posts, eq(posts.id, comments.postId));

const repos = (tx: Tx, queue: () => Promise<Queue>): CommunityTx => ({
  async userId(actor) {
    const [row] = await tx
      .select({ id: users.id })
      .from(users)
      .where(
        actor.kind === "teacher"
          ? eq(users.id, actor.userId)
          : eq(users.email, actor.email.toLowerCase()),
      );
    return row?.id;
  },
  async lockUser(userId) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`report:${userId}`}))`);
  },
  comments: {
    async postPublished(postId) {
      const [row] = await tx
        .select({ id: posts.id })
        .from(posts)
        .where(and(eq(posts.id, postId), eq(posts.status, "published")));
      return Boolean(row);
    },
    async add({ at, ...row }) {
      const [added] = await tx
        .insert(comments)
        .values({ ...row, createdAt: at, updatedAt: at })
        .returning({ id: comments.id });
      if (!added) throw new Error("Không thêm được bình luận");
      return added.id;
    },
    async lock(id) {
      const [row] = await tx.select().from(comments).where(eq(comments.id, id)).for("update");
      return row;
    },
    async save(id, patch) {
      await tx.update(comments).set(patch).where(eq(comments.id, id));
    },
  },
  reports: {
    async target(target) {
      if ("itemId" in target) {
        const [item] = await tx
          .select({ title: items.title, slug: items.slug })
          .from(items)
          .where(and(eq(items.id, target.itemId), eq(items.status, "published")));
        return item && { label: `Mục "${item.title}"`, path: `/cho/${item.slug}` };
      }
      const [comment] = await tx
        .select({ content: comments.content, title: posts.title, slug: posts.slug })
        .from(comments)
        .innerJoin(posts, eq(posts.id, comments.postId))
        .where(
          and(
            eq(comments.id, target.commentId),
            eq(comments.status, "visible"),
            eq(posts.status, "published"),
          ),
        );
      return (
        comment && {
          label: `Bình luận ở bài "${comment.title}": "${comment.content}"`,
          path: `/blog/${comment.slug}`,
          text: comment.content,
        }
      );
    },
    async earlier(userId, target) {
      const [row] = await tx
        .select()
        .from(reports)
        .where(and(eq(reports.userId, userId), targetWhere(target)))
        .for("update");
      return row && { ...row, decided: row.decision !== null };
    },
    async sentSince(userId, since) {
      const [row] = await tx
        .select({ sent: count() })
        .from(reports)
        .where(and(eq(reports.userId, userId), gte(reports.createdAt, since)));
      return row?.sent ?? 0;
    },
    async add({ at, text, ...row }) {
      await tx.insert(reports).values({ ...row, reportedText: text ?? null, createdAt: at });
    },
    async reopen(id, { at, text, reason, note }) {
      await tx
        .update(reports)
        .set({
          reason,
          note,
          reportedText: text ?? null,
          createdAt: at,
          remindedAt: null,
          decision: null,
          decisionNote: null,
          decidedByName: null,
          decidedAt: null,
        })
        .where(eq(reports.id, id));
    },
    async lock(id) {
      const [row] = await tx.select().from(reports).where(eq(reports.id, id)).for("update");
      return row && { ...row, decided: row.decision !== null };
    },
    async decide(id, { decision, note, by, at }) {
      await tx
        .update(reports)
        .set({ decision, decisionNote: note, decidedByName: by, decidedAt: at })
        .where(eq(reports.id, id));
    },
    async hideTarget(target) {
      if ("itemId" in target) {
        await tx
          .update(items)
          .set({ status: "hidden", version: sql`${items.version} + 1` })
          .where(and(eq(items.id, target.itemId), eq(items.status, "published")));
      } else {
        await tx
          .update(comments)
          .set({ status: "hidden", updatedAt: new Date() })
          .where(and(eq(comments.id, target.commentId), eq(comments.status, "visible")));
      }
    },
    async takeLate(before, at) {
      const taken = await tx
        .update(reports)
        .set({ remindedAt: at })
        .where(
          and(isNull(reports.decision), isNull(reports.remindedAt), lt(reports.createdAt, before)),
        )
        .returning({ id: reports.id });
      const ids = new Set(taken.map((row) => row.id));
      return (await reportRows(tx).where(isNull(reports.decision))).filter((row) =>
        ids.has(row.id),
      );
    },
  },
  ratings: {
    async published(itemId) {
      const [row] = await tx
        .select({ id: items.id })
        .from(items)
        .where(and(eq(items.id, itemId), eq(items.status, "published")));
      return Boolean(row);
    },
    async used(itemId, userId) {
      return hasUsed(tx, itemId, userId);
    },
    async save({ at, ...row }) {
      await tx
        .insert(ratings)
        .values({ ...row, updatedAt: at })
        .onConflictDoUpdate({
          target: [ratings.itemId, ratings.userId],
          set: { stars: row.stars, content: row.content, updatedAt: at },
        });
    },
  },
  duty: {
    async email(weekStart) {
      const [row] = await tx
        .select({ email: dutyWeeks.memberEmail })
        .from(dutyWeeks)
        .where(eq(dutyWeeks.weekStart, weekStart));
      return row?.email;
    },
  },
  async mail(email) {
    await enqueue(await queue(), "email.send", email, tx);
  },
});

export const communityUnitOfWork = (db: Db, queue: () => Promise<Queue>): CommunityUnitOfWork =>
  unitOfWork(db, (tx) => repos(tx, queue));

export async function hasUsed(db: Db | Tx, itemId: string, userId: string) {
  const [row] = await db
    .select({ itemId: itemUsers.itemId })
    .from(itemUsers)
    .where(and(eq(itemUsers.itemId, itemId), eq(itemUsers.userId, userId)));
  return Boolean(row);
}

/** Bình luận chưa xóa của một bài, mới nhất trước. Tên trống là người viết đã xóa tài khoản. */
export const listComments = (db: Db, postId: string) =>
  db
    .select({
      id: comments.id,
      userId: comments.userId,
      name: sql<string | null>`coalesce(${members.name}, ${users.name})`,
      content: comments.content,
      status: comments.status,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .leftJoin(users, eq(users.id, comments.userId))
    .leftJoin(members, eq(members.email, users.email))
    .where(and(eq(comments.postId, postId), sql`${comments.status} <> 'deleted'`))
    .orderBy(desc(comments.createdAt), desc(comments.id));

export const listRatings = (db: Db, itemId: string) =>
  db
    .select({
      id: ratings.id,
      userId: ratings.userId,
      name: users.name,
      stars: ratings.stars,
      content: ratings.content,
    })
    .from(ratings)
    .leftJoin(users, eq(users.id, ratings.userId))
    .leftJoin(members, eq(members.email, users.email))
    // BR-04: người chấm sau đó vào nhóm thì điểm của họ thôi tính.
    .where(and(eq(ratings.itemId, itemId), isNull(members.email)))
    .orderBy(desc(ratings.updatedAt), asc(ratings.id));

/** Chưa quyết định lên trước, chờ lâu nhất trên cùng; đã quyết định thì mới nhất trước. */
export async function listReports(db: Db) {
  const rows = await reportRows(db).orderBy(
    sql`${reports.decision} is not null`,
    sql`case when ${reports.decision} is null then ${reports.createdAt} end`,
    desc(reports.createdAt),
  );
  return rows
    .slice(0, 200)
    .map((row) => ({ ...row, reasonLabel: REPORT_LABELS[row.reason as ReportCode] }));
}

export async function countOpenReports(db: Db) {
  const [row] = await db.select({ open: count() }).from(reports).where(isNull(reports.decision));
  return row?.open ?? 0;
}

export async function onCallName(db: Db, weekStart: string) {
  const [row] = await db
    .select({ name: members.name })
    .from(dutyWeeks)
    .innerJoin(members, eq(members.email, dutyWeeks.memberEmail))
    .where(eq(dutyWeeks.weekStart, weekStart));
  return row?.name;
}

/** `pnpm duty:set`: phân công người trực một tuần. */
export async function setDutyWeek(db: Db, weekStart: string, email: string) {
  const memberEmail = email.trim().toLowerCase();
  const [member] = await db
    .select({ name: members.name })
    .from(members)
    .where(eq(members.email, memberEmail));
  if (!member) return undefined;
  await db
    .insert(dutyWeeks)
    .values({ weekStart, memberEmail })
    .onConflictDoUpdate({ target: dutyWeeks.weekStart, set: { memberEmail } });
  return member.name;
}
