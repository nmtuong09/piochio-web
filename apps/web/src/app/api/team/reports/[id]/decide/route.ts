import { decisionInput } from "@piochio/contracts";
import { z } from "zod";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/team/reports/[id]/decide",
  params: z.object({ id: z.uuid() }),
  body: decisionInput,
  actor: "member",
  handler: ({ actor, params, body }) =>
    community().decide(actor, params.id, { decision: body.decision, note: body.reason }),
});
