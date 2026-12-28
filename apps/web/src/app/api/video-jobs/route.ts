import { videoSchema } from "@piochio/contracts";
import { defineRoute } from "@/server/route";
import { withVideo } from "@/server/video-route";

/** Gửi yêu cầu làm phim (FR-PH-01). */
export const POST = defineRoute({
  path: "/api/video-jobs",
  body: videoSchema,
  actor: "user",
  rateLimit: { key: "video", max: 20, total: 200, windowSeconds: 3600 },
  handler: async ({ actor, body }) => withVideo((films) => films.request(actor, body)),
});
