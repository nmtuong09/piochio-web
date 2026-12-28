import { postSaveSchema } from "@piochio/contracts";
import { z } from "zod";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

export const PATCH = defineRoute({
  path: "/api/team/posts/[id]",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  params: z.object({ id: z.uuid() }),
  body: postSaveSchema,
  handler: ({ actor, params, body }) =>
    publishing().savePost(actor, { ...body, postId: params.id }),
});
