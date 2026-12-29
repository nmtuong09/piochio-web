import type { DocumentsUnitOfWork, SavedDocument } from "@piochio/core";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "./client.ts";
import { documents, users } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

/** Chỉ đọc, sửa, xóa được dòng của đúng tài khoản. */
const own = (userId: string, id: string) => and(eq(documents.id, id), eq(documents.userId, userId));

export const documentsUnitOfWork = (db: Db): DocumentsUnitOfWork =>
  unitOfWork(db, (tx) => ({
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
    async lockCount(userId) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`doc:${userId}`}))`);
      const [row] = await tx
        .select({ n: count() })
        .from(documents)
        .where(eq(documents.userId, userId));
      return row?.n ?? 0;
    },
    async list(userId) {
      const rows = await tx
        .select({
          id: documents.id,
          tool: documents.tool,
          title: documents.title,
          updatedAt: documents.updatedAt,
        })
        .from(documents)
        .where(eq(documents.userId, userId))
        .orderBy(desc(documents.updatedAt), desc(documents.id));
      return rows;
    },
    async get(userId, id) {
      const [row] = await tx
        .select({
          id: documents.id,
          tool: documents.tool,
          title: documents.title,
          content: documents.content,
          updatedAt: documents.updatedAt,
        })
        .from(documents)
        .where(own(userId, id));
      return row as SavedDocument | undefined;
    },
    async add(userId, { at, tool, title, content }) {
      const [row] = await tx
        .insert(documents)
        .values({ userId, tool, title, content, createdAt: at, updatedAt: at })
        .returning({ id: documents.id });
      if (!row) throw new Error("Không lưu được bài");
      return row.id;
    },
    async update(userId, id, { at, tool, title, content }) {
      const rows = await tx
        .update(documents)
        .set({ title, content, updatedAt: at })
        .where(and(own(userId, id), eq(documents.tool, tool)))
        .returning({ id: documents.id });
      return rows.length > 0;
    },
    async remove(userId, id) {
      const rows = await tx
        .delete(documents)
        .where(own(userId, id))
        .returning({ id: documents.id });
      return rows.length > 0;
    },
  }));
