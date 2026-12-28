/** Tài khoản người dùng: đồng ý điều khoản, xác nhận giáo viên, xóa (FR-TK-01, 03). */
import type { AccountUnitOfWork } from "@piochio/core";
import { eq, inArray, sql } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { files, users, videoJobs } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

const repos = (tx: Tx) => ({
  accounts: {
    async idByEmail(email: string) {
      const [row] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.toLowerCase()));
      return row?.id;
    },
    async acceptTerms(userId: string, version: string, at: Date) {
      await tx
        .update(users)
        .set({ termsVersion: version, termsAcceptedAt: at, updatedAt: at })
        .where(eq(users.id, userId));
    },
    async confirmTeacher(userId: string, at: Date) {
      await tx
        .update(users)
        .set({
          teacherConfirmedAt: sql`coalesce(${users.teacherConfirmedAt}, ${at.toISOString()})`,
          updatedAt: at,
        })
        .where(eq(users.id, userId));
    },
    async delete(userId: string) {
      const jobs = await tx
        .delete(videoJobs)
        .where(eq(videoJobs.userId, userId))
        .returning({ output: videoJobs.outputFileId, subtitle: videoJobs.subtitleFileId });
      const ids = jobs.flatMap((job) => [job.output, job.subtitle]).filter((id) => id !== null);
      const films = ids.length
        ? await tx
            .select({ id: files.id, key: files.storageKey })
            .from(files)
            .where(inArray(files.id, ids))
        : [];
      // Khóa ngoại lo phần còn lại: xóa phiên, `item_users`; để trống `user_id` ở bình luận, v.v.
      await tx.delete(users).where(eq(users.id, userId));
      return films;
    },
    async forgetFile(id: string) {
      await tx.delete(files).where(eq(files.id, id));
    },
  },
});

export const accountUnitOfWork = (db: Db): AccountUnitOfWork => unitOfWork(db, repos);
