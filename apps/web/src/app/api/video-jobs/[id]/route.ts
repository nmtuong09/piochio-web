import { err, ok } from "@piochio/core";
import { defineRoute } from "@/server/route";
import { jobParams, withVideo } from "@/server/video-route";

/** Tiến độ một phim, chỉ chủ phim xem được. */
export const GET = defineRoute({
  path: "/api/video-jobs/[id]",
  params: jobParams,
  handler: async ({ actor, params }) =>
    withVideo(async (films) => {
      const job = await films.find(actor, params.id);
      return job ? ok(job) : err({ code: "NOT_FOUND" as const });
    }),
});
