/** Giữ lượt và quyết toán (thiết kế database mục 4.1). */
import type { AiUnitOfWork } from "@piochio/core";
import { and, count, eq, gte, inArray, lt, or, sql } from "drizzle-orm";
import type { Db, Tx } from "./client.ts";
import { aiRequests, users } from "./schema/index.ts";
import { unitOfWork } from "./unit-of-work.ts";

/** Dòng tính vào lượt của tuần. Trang Quản trị đếm cùng cách. */
export const takesCredit = and(
  eq(aiRequests.usesCredit, true),
  or(
    inArray(aiRequests.status, ["reserved", "succeeded"]),
    eq(aiRequests.errorCode, "cancelled_charged"),
  ),
);
/** Tiền đã tiêu cộng phần đang giữ. */
export const spentVnd = sql<string>`coalesce(sum(coalesce(${aiRequests.actualVnd}, ${aiRequests.reservedVnd})), 0)`;

export const aiRepos = (tx: Tx) => ({
  ai: {
    async lock() {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ai-budget'))`);
    },
    async user(actor: { kind: "teacher"; userId: string } | { kind: "member"; email: string }) {
      const [row] = await tx
        .select({
          id: users.id,
          confirmedAt: users.teacherConfirmedAt,
          termsVersion: users.termsVersion,
        })
        .from(users)
        .where(
          actor.kind === "teacher"
            ? eq(users.id, actor.userId)
            : eq(users.email, actor.email.toLowerCase()),
        );
      return (
        row && {
          id: row.id,
          teacherConfirmed: row.confirmedAt !== null,
          termsVersion: row.termsVersion ?? "",
        }
      );
    },
    async hasKey(userId: string, idempotencyKey: string) {
      const [row] = await tx
        .select({ status: aiRequests.status })
        .from(aiRequests)
        .where(and(eq(aiRequests.userId, userId), eq(aiRequests.idempotencyKey, idempotencyKey)));
      return row?.status;
    },
    async creditsUsed(userId: string, weekStart: string) {
      const [row] = await tx
        .select({ used: count() })
        .from(aiRequests)
        .where(
          and(eq(aiRequests.userId, userId), eq(aiRequests.weekStart, weekStart), takesCredit),
        );
      return row?.used ?? 0;
    },
    async cancels(userId: string, day: string) {
      const [row] = await tx
        .select({ made: count() })
        .from(aiRequests)
        .where(
          and(
            eq(aiRequests.userId, userId),
            eq(aiRequests.day, day),
            inArray(aiRequests.errorCode, ["cancelled", "cancelled_charged"]),
          ),
        );
      return row?.made ?? 0;
    },
    async spent(from: string, to: string) {
      const [row] = await tx
        .select({ total: spentVnd })
        .from(aiRequests)
        .where(and(gte(aiRequests.day, from), lt(aiRequests.day, to)));
      return Number(row?.total ?? 0);
    },
    async reserve({ at, ...row }: Parameters<ReserveFn>[0]) {
      const [added] = await tx
        .insert(aiRequests)
        .values({ ...row, status: "reserved", createdAt: at })
        .returning({ id: aiRequests.id });
      if (!added) throw new Error("Không giữ được lượt");
      return added.id;
    },
    async settle(id: string, result: Parameters<SettleFn>[1]) {
      const changed = await tx
        .update(aiRequests)
        .set({
          status: result.status,
          actualVnd: result.actualVnd,
          providerModel: result.model ?? null,
          errorCode: result.errorCode ?? null,
          settledAt: result.at,
        })
        .where(and(eq(aiRequests.id, id), eq(aiRequests.status, "reserved")))
        .returning({ id: aiRequests.id });
      return changed.length > 0;
    },
  },
});

type AiRepo = Parameters<Parameters<AiUnitOfWork["run"]>[0]>[0]["ai"];
type ReserveFn = AiRepo["reserve"];
type SettleFn = AiRepo["settle"];

export const aiUnitOfWork = (db: Db): AiUnitOfWork => unitOfWork(db, aiRepos);
