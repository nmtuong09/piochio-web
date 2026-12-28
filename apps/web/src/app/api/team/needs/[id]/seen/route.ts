import { z } from "zod";
import { needs } from "@/server/publishing";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/team/needs/[id]/seen",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  params: z.object({ id: z.uuid() }),
  handler: ({ actor, params }) => needs().see(actor, params.id),
});
