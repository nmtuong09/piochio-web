import { preschoolDocx } from "@piochio/adapters";
import { preschoolDocSchema } from "@piochio/contracts";
import { defineRoute } from "@/server/route";
import { wordResponse } from "@/server/word-response";

/** Xuất Word cho kế hoạch hoạt động mầm non. Không lưu gì. */
export const POST = defineRoute({
  path: "/api/preschool-plan/docx",
  body: preschoolDocSchema,
  actor: "user",
  rateLimit: { key: "docx-preschool", max: 60, total: 600, windowSeconds: 3600 },
  handler: async ({ body }) => wordResponse(await preschoolDocx(body), `Hoạt động ${body.title}`),
});
