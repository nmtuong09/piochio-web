import type { Actor } from "../../shared/actor.ts";
import { type Clock, vnDay } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { UsageUnitOfWork } from "../ports.ts";

export type RecordUseDeps = { uow: UsageUnitOfWork; clock: Clock };
export type RecordUseInput = { itemId: string; browserId: string };

// BR-09: một trình duyệt, một mục, một ngày tính một lượt. Thành viên nhóm không tính.
export const recordUse =
  ({ uow, clock }: RecordUseDeps) =>
  async (
    actor: Actor,
    { itemId, browserId }: RecordUseInput,
  ): Promise<Result<{ counted: boolean }, { code: "NOT_FOUND" }>> => {
    if (actor.kind === "member") return ok({ counted: false });

    return uow.run(async (tx) => {
      if (!(await tx.items.isPublished(itemId))) return err({ code: "NOT_FOUND" });
      const counted = await tx.usage.add({ itemId, browserId, day: vnDay(clock.now()) });
      if (counted) await tx.items.addUse(itemId);
      // Điều kiện để chấm sao sau này, kể cả khi lượt bị trùng.
      if (actor.kind === "teacher") await tx.usage.addItemUser(itemId, actor.userId);
      return ok({ counted });
    });
  };
