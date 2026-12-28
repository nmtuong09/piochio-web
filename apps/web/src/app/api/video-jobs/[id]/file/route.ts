import { findVideoFiles, signPreviewToken } from "@piochio/adapters";
import { err, ok } from "@piochio/core";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";
import { jobParams, withVideo } from "@/server/video-route";

/** Link ký tên để xem, tải phim và phụ đề, hạn 10 phút. Chỉ chủ phim lấy được. */
export const GET = defineRoute({
  path: "/api/video-jobs/[id]/file",
  params: jobParams,
  handler: async ({ actor, params }) =>
    withVideo(async (films) => {
      const { db, env, clock } = server();
      const owner = await films.userId(actor);
      const found = owner ? await findVideoFiles(db, params.id, owner) : undefined;
      if (!found) return err({ code: "NOT_FOUND" as const });
      const link = (fileId: string) =>
        `/api/video-files/${signPreviewToken(env.PREVIEW_SECRET, fileId, clock.now())}`;
      return ok({ video: link(found.videoId), subtitle: link(found.subtitleId) });
    }),
});
