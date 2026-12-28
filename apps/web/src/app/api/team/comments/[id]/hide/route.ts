import { z } from "zod";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/team/comments/[id]/hide",
  params: z.object({ id: z.uuid() }),
  actor: "member",
  handler: ({ actor, params }) => community().hideComment(actor, params.id),
});
