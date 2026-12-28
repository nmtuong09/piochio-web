import type { Credits } from "@piochio/contracts";
import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import { aiCalendar } from "../calendar.ts";
import type { AiUnitOfWork } from "../ports.ts";

export type CreditsDeps = { uow: AiUnitOfWork; clock: Clock; weeklyCredits: number };

export const getCredits =
  ({ uow, clock, weeklyCredits }: CreditsDeps) =>
  async (actor: Actor): Promise<Result<Credits, { code: "UNAUTHENTICATED" }>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    const { weekStart, weekResetAt } = aiCalendar(clock.now());
    return uow.run(async (tx) => {
      const user = await tx.ai.user(actor);
      if (!user) return err({ code: "UNAUTHENTICATED" });
      const used = await tx.ai.creditsUsed(user.id, weekStart);
      return ok({
        left: Math.max(0, weeklyCredits - used),
        total: weeklyCredits,
        resetAt: weekResetAt.toISOString(),
      });
    });
  };
