import { savedDocSchema } from "@piochio/contracts";
import { documents } from "@/server/documents";
import { defineRoute } from "@/server/route";

/** Lưu một bài mới vào "Bài của tôi". */
export const POST = defineRoute({
  path: "/api/documents",
  body: savedDocSchema,
  actor: "user",
  rateLimit: { key: "document-save", max: 120, total: 2000, windowSeconds: 3600 },
  handler: ({ actor, body }) => documents().create(actor, body),
});
