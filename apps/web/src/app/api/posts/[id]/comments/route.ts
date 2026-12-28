import { commentSchema } from "@piochio/contracts";
import { z } from "zod";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/posts/[id]/comments",
  params: z.object({ id: z.uuid() }),
  body: commentSchema,
  actor: "user",
  rateLimit: { key: "comment", max: 20, total: 300, windowSeconds: 3600 },
  handler: ({ actor, params, body }) => community().addComment(actor, params.id, body.text),
});
