import { publishSchema } from "@piochio/contracts";
import { z } from "zod";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/team/posts/[id]/publish",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  params: z.object({ id: z.uuid() }),
  body: publishSchema,
  handler: ({ actor, params, body }) =>
    publishing().publishPost(actor, { ...body, postId: params.id }),
});
