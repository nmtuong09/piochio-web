import { ratingSchema } from "@piochio/contracts";
import { z } from "zod";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

export const PUT = defineRoute({
  path: "/api/items/[id]/rating",
  params: z.object({ id: z.uuid() }),
  body: ratingSchema,
  actor: "user",
  rateLimit: { key: "rating", max: 30, total: 300, windowSeconds: 3600 },
  handler: ({ actor, params, body }) => community().rate(actor, params.id, body),
});
