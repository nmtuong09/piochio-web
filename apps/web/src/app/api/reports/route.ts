import { REPORT_CODES, REPORT_REASONS, reportRequest } from "@piochio/contracts";
import { err } from "@piochio/core";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";
import { isOffItemId } from "@/server/tool-switches";

export const POST = defineRoute({
  path: "/api/reports",
  body: reportRequest,
  // Giới hạn 5 báo cáo mỗi ngày đếm trong database; đây chỉ chặn gửi dồn dập.
  actor: "user",
  rateLimit: { key: "report", max: 30, total: 200, windowSeconds: 3600 },
  handler: async ({ actor, body }) => {
    // Báo cáo mục của công cụ đã tắt: coi như không có mục.
    if (body.itemId && (await isOffItemId(body.itemId))) {
      return err({ code: "NOT_FOUND" as const });
    }
    return community().report(
      actor,
      body.itemId ? { itemId: body.itemId } : { commentId: body.commentId ?? "" },
      { reason: REPORT_CODES[REPORT_REASONS.indexOf(body.reason)] ?? "broken", note: body.note },
    );
  },
});
