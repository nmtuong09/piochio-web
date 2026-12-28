import { defineRoute } from "@/server/route";
import { jobParams, withVideo } from "@/server/video-route";

export const POST = defineRoute({
  path: "/api/video-jobs/[id]/cancel",
  params: jobParams,
  handler: async ({ actor, params }) => withVideo((films) => films.cancel(actor, params.id)),
});
