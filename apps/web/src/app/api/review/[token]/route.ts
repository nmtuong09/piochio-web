import { z } from "zod";
import { publishing } from "@/server/publishing";
import { defineRoute } from "@/server/route";

/** "Tôi chưa xem mục này". Chỉ ẩn khi bấm nút, không ẩn khi mở link (phần mềm quét email). */
export const POST = defineRoute({
  path: "/api/review/[token]",
  rateLimit: { key: "review", max: 10, total: 60, windowSeconds: 3600 },
  params: z.object({ token: z.string().regex(/^[\w-]{20,100}$/) }),
  handler: ({ params }) => publishing().reject(params.token),
});
