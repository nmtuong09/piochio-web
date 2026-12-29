import { assignDuty } from "@piochio/adapters";
import { dutySchema } from "@piochio/contracts";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { asAdmin } from "@/server/team-admin";

export const PUT = defineRoute({
  path: "/api/team/duty",
  body: dutySchema,
  actor: "member",
  rateLimit: { key: "team-duty", max: 120, total: 600, windowSeconds: 3600 },
  handler: ({ actor, body }) => {
    const { db, clock } = server();
    return asAdmin(actor, (by) => assignDuty(db, by, body.week, body.email, clock.now()));
  },
});
