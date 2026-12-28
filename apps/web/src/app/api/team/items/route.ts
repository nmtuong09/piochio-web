import { itemSaveSchema } from "@piochio/contracts";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

/** Tạo mục mới ở trạng thái Nháp. */
export const POST = defineRoute({
  path: "/api/team/items",
  actor: "member",
  rateLimit: { key: "team-write", max: 60, total: 300, windowSeconds: 60 },
  body: itemSaveSchema,
  handler: ({ actor, body }) => publishing().save(actor, { ...body, itemId: null }),
});
