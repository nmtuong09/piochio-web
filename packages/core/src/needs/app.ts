/** Gửi nhu cầu và đánh dấu đã xem (FR-DG-03, FR-QT-01). */
import { AREAS, type NeedInput } from "@piochio/contracts";
import type { Actor } from "../shared/actor.ts";
import { type Clock, vnDay } from "../shared/clock.ts";
import { err, ok, type Result } from "../shared/result.ts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type NewNeed = {
  grade: string;
  subject: string | null;
  area: string | null;
  content: string;
  email: string | null;
  browserId: string;
  createdAt: Date;
};

export type NeedsUnitOfWork = UnitOfWork<{
  /** Khóa theo trình duyệt tới hết giao dịch, rồi trả thời điểm các lần gửi từ `since`. */
  lockSent(browserId: string, since: Date): Promise<Date[]>;
  add(need: NewNeed): Promise<void>;
  markSeen(id: string, by: string, at: Date): Promise<boolean>;
}>;

export const NEEDS_PER_DAY = 3;

export const sendNeed =
  (deps: { uow: NeedsUnitOfWork; clock: Clock }) => (input: NeedInput, browserId: string) =>
    deps.uow.run<object, { code: "RATE_LIMITED" }>(async (tx) => {
      const now = deps.clock.now();
      const sent = await tx.lockSent(browserId, new Date(now.getTime() - 2 * 86_400_000));
      if (sent.filter((at) => vnDay(at) === vnDay(now)).length >= NEEDS_PER_DAY) {
        return err({ code: "RATE_LIMITED" });
      }
      const area = Object.hasOwn(AREAS, input.topic);
      await tx.add({
        grade: input.grade,
        subject: area ? null : input.topic,
        area: area ? input.topic : null,
        content: input.description,
        email: input.email || null,
        browserId,
        createdAt: now,
      });
      return ok({});
    });

export const seeNeed =
  (deps: { uow: NeedsUnitOfWork; clock: Clock }) =>
  async (
    actor: Actor,
    id: string,
  ): Promise<Result<object, { code: "FORBIDDEN" | "NOT_FOUND" }>> => {
    if (actor.kind !== "member") return err({ code: "FORBIDDEN" });
    return deps.uow.run<object, { code: "NOT_FOUND" }>(async (tx) =>
      (await tx.markSeen(id, actor.name, deps.clock.now())) ? ok({}) : err({ code: "NOT_FOUND" }),
    );
  };
