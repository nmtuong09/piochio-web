import { itemSaveSchema } from "@piochio/contracts";
import { z } from "zod";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

export const PATCH = defineRoute({
  path: "/api/team/items/[id]",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  params: z.object({ id: z.uuid() }),
  body: itemSaveSchema,
  handler: ({ actor, params, body }) => publishing().save(actor, { ...body, itemId: params.id }),
});
