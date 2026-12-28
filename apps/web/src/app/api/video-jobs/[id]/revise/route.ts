import { videoEditSchema } from "@piochio/contracts";
import { defineRoute } from "@/server/route";
import { jobParams, withVideo } from "@/server/video-route";

export const POST = defineRoute({
  path: "/api/video-jobs/[id]/revise",
  params: jobParams,
  body: videoEditSchema,
  handler: async ({ actor, params, body }) =>
    withVideo((films) => films.revise(actor, params.id, body.t)),
});
