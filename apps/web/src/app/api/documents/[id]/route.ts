import { savedDocSchema } from "@piochio/contracts";
import { z } from "zod";
import { documents } from "@/server/documents";
import { defineRoute } from "@/server/route";

const params = z.object({ id: z.uuid() });
const limit = { key: "document-save", max: 120, total: 2000, windowSeconds: 3600 };

export const PUT = defineRoute({
  path: "/api/documents/[id]",
  params,
  body: savedDocSchema,
  actor: "user",
  rateLimit: limit,
  handler: ({ actor, params, body }) => documents().update(actor, params.id, body),
});

export const DELETE = defineRoute({
  path: "/api/documents/[id]",
  params,
  actor: "user",
  rateLimit: limit,
  handler: ({ actor, params }) => documents().remove(actor, params.id),
});
