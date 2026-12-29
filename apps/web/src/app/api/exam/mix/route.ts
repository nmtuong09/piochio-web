import { mixedExamDocx } from "@piochio/adapters";
import { mixExam, mixSchema } from "@piochio/contracts";
import { err } from "@piochio/core";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { wordResponse } from "@/server/word-response";

/** Trộn mã đề rồi xuất một file Word. Không tốn lượt, không lưu gì. */
export const POST = defineRoute({
  path: "/api/exam/mix",
  body: mixSchema,
  actor: "user",
  rateLimit: { key: "docx-exam", max: 60, total: 600, windowSeconds: 3600 },
  handler: async ({ actor, body }) => {
    if (!server().env.EXAM_BUILDER) return err({ code: "NOT_FOUND" as const });
    if (actor.kind === "guest") return err({ code: "UNAUTHENTICATED" as const });
    const { exam, codes, shuffleOptions } = body;
    const file = await mixedExamDocx(exam, mixExam(exam, codes, shuffleOptions));
    return wordResponse(file, `Đề ${exam.scope} - ${codes} mã`);
  },
});
