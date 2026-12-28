import { approveInput } from "@piochio/contracts";
import { defineRoute } from "@/server/route";
import { jobParams, withVideo } from "@/server/video-route";

export const POST = defineRoute({
  path: "/api/video-jobs/[id]/approve",
  params: jobParams,
  body: approveInput,
  handler: async ({ actor, params, body }) =>
    withVideo((films) => films.approve(actor, params.id, body.scenes)),
});
