import type { Actor } from "../../shared/actor.ts";
import type { Clock } from "../../shared/clock.ts";
import { err, ok, type Result } from "../../shared/result.ts";
import type { AccountUnitOfWork } from "../ports.ts";

export type RecordConsentDeps = { uow: AccountUnitOfWork; clock: Clock; termsVersion: string };

export const recordConsent =
  ({ uow, clock, termsVersion }: RecordConsentDeps) =>
  async (
    actor: Actor,
    { terms, teacher }: { terms?: boolean | undefined; teacher?: boolean | undefined },
  ): Promise<Result<null, { code: "UNAUTHENTICATED" | "NOT_FOUND" }>> => {
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" });
    return uow.run(async (tx) => {
      const userId =
        actor.kind === "teacher" ? actor.userId : await tx.accounts.idByEmail(actor.email);
      if (!userId) return err({ code: "NOT_FOUND" });
      if (terms) await tx.accounts.acceptTerms(userId, termsVersion, clock.now());
      if (teacher) await tx.accounts.confirmTeacher(userId, clock.now());
      return ok(null);
    });
  };
