import { commentSchema } from "@piochio/contracts";
import { z } from "zod";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

const params = z.object({ id: z.uuid() });
const rateLimit = { key: "comment-edit", max: 60, total: 600, windowSeconds: 3600 };

export const PATCH = defineRoute({
  path: "/api/comments/[id]",
  params,
  body: commentSchema,
  actor: "user",
  rateLimit,
  handler: (c) => community().editComment(c.actor, c.params.id, c.body.text),
});

export const DELETE = defineRoute({
  path: "/api/comments/[id]",
  params,
  actor: "user",
  rateLimit,
  handler: (c) => community().deleteComment(c.actor, c.params.id),
});
