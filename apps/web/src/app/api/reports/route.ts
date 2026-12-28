import { REPORT_CODES, REPORT_REASONS, reportRequest } from "@piochio/contracts";
import { community } from "@/server/community";
import { defineRoute } from "@/server/route";

export const POST = defineRoute({
  path: "/api/reports",
  body: reportRequest,
  // Giới hạn 5 báo cáo mỗi ngày đếm trong database; đây chỉ chặn gửi dồn dập.
  actor: "user",
  rateLimit: { key: "report", max: 30, total: 200, windowSeconds: 3600 },
  handler: ({ actor, body }) =>
    community().report(
      actor,
      body.itemId ? { itemId: body.itemId } : { commentId: body.commentId ?? "" },
      { reason: REPORT_CODES[REPORT_REASONS.indexOf(body.reason)] ?? "broken", note: body.note },
    ),
});
