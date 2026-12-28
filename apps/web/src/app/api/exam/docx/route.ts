import { examDocx } from "@piochio/adapters";
import { examDocSchema } from "@piochio/contracts";
import { err } from "@piochio/core";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { wordResponse } from "@/server/word-response";

/** Xuất Word, không tốn lượt. Máy chủ không lưu nội dung. */
export const POST = defineRoute({
  path: "/api/exam/docx",
  body: examDocSchema,
  actor: "user",
  rateLimit: { key: "docx-exam", max: 60, total: 600, windowSeconds: 3600 },
  handler: async ({ actor, body }) => {
    if (!server().env.EXAM_BUILDER) return err({ code: "NOT_FOUND" as const });
    return actor.kind === "guest"
      ? err({ code: "UNAUTHENTICATED" as const })
      : wordResponse(await examDocx(body), `Đề ${body.scope}`);
  },
});
