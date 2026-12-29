import { z } from "zod";
import { documents } from "@/server/documents";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/documents/[id]/copy",
  params: z.object({ id: z.uuid() }),
  actor: "user",
  rateLimit: { key: "document-save", max: 120, total: 2000, windowSeconds: 3600 },
  handler: ({ actor, params }) => documents().copy(actor, params.id),
});
