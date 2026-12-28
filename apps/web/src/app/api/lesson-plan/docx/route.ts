import { lessonDocx } from "@piochio/adapters";
import { lessonDocSchema } from "@piochio/contracts";
import { err } from "@piochio/core";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { wordResponse } from "@/server/word-response";

/** Xuất Word, không tốn lượt. Máy chủ không lưu nội dung. */
export const POST = defineRoute({
  path: "/api/lesson-plan/docx",
  body: lessonDocSchema,
  actor: "user",
  rateLimit: { key: "docx-lesson", max: 60, total: 600, windowSeconds: 3600 },
  handler: async ({ actor, body }) => {
    if (!server().env.LESSON_PLANNER) return err({ code: "NOT_FOUND" as const });
    return actor.kind === "guest"
      ? err({ code: "UNAUTHENTICATED" as const })
      : wordResponse(await lessonDocx(body), `Giáo án ${body.title}`);
  },
});
