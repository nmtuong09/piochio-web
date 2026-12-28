import { generateInput } from "@piochio/contracts";
import { ai } from "@/server/ai";
import { defineRoute } from "@/server/route";

/** Cửa gọi AI duy nhất. Không ghi nội dung gửi và nhận vào nhật ký. */
export const POST = defineRoute({
  path: "/api/ai/generate",
  body: generateInput,
  actor: "user",
  rateLimit: { key: "ai-generate", max: 30, total: 600, windowSeconds: 3600 },
  handler: ({ actor, body, request }) => ai().generate(actor, body, request.signal),
});
