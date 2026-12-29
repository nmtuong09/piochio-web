import { setFavorite } from "@piochio/adapters";
import { err, ok } from "@piochio/core";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

const params = z.object({ id: z.uuid() });

export const PUT = defineRoute({
  path: "/api/items/[id]/favorite",
  params,
  body: z.object({ on: z.boolean() }),
  actor: "user",
  rateLimit: { key: "favorite", max: 200, total: 3000, windowSeconds: 3600 },
  handler: async ({ actor, params, body }) =>
    (await setFavorite(server().db, actor, params.id, body.on))
      ? ok({})
      : err({ code: "NOT_FOUND" as const }),
});
