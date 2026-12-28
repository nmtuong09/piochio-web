import { postSaveSchema } from "@piochio/contracts";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/team/posts",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  body: postSaveSchema,
  handler: ({ actor, body }) => publishing().savePost(actor, { ...body, postId: null }),
});
