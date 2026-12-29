import "server-only";
import type { TeamProblem } from "@piochio/adapters";
import { type Actor, err, ok } from "@piochio/core";

/** Chỉ quản trị viên. Thành viên thường nhận 404 như ở trang. */
export async function asAdmin(
  actor: Actor,
  work: (byName: string) => Promise<TeamProblem | undefined>,
) {
  if (actor.kind !== "member" || !actor.isAdmin) return err({ code: "NOT_FOUND" as const });
  const problem = await work(actor.name);
  return problem ? err({ code: problem }) : ok({});
}
