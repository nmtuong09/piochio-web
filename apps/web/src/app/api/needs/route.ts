import { needSchema } from "@piochio/contracts";
import { memberBrowserId, needs } from "@/server/publishing";
import { defineRoute } from "@/server/route";

/** Gửi nhu cầu. Không cần đăng nhập. 3 lần một ngày mỗi trình duyệt, đếm trong database. */
export const POST = defineRoute({
  path: "/api/needs",
  // Trần theo giờ cho cả trang, vì bỏ cookie là có mã trình duyệt mới.
  rateLimit: { key: "need", max: 20, total: 100, windowSeconds: 3600 },
  body: needSchema,
  handler: ({ body, browserId, actor }) =>
    needs().send(body, actor.kind === "member" ? memberBrowserId(actor.email) : browserId),
});
