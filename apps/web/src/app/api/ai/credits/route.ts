import { ai } from "@/server/ai";
import { defineRoute } from "@/server/route";

/** Số lượt còn lại và ngày có lượt mới. */
export const GET = defineRoute({
  path: "/api/ai/credits",
  handler: ({ actor }) => ai().credits(actor),
});
