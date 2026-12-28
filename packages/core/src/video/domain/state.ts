/** Máy trạng thái của một phim (thiết kế kiến trúc mục 8). Chuyển sai thì trả `undefined`. */
import type { VideoStatus } from "@piochio/contracts";

export type VideoEvent =
  | "storyboard_ready"
  | "storyboard_skipped"
  | "approve"
  | "rendered"
  | "revise"
  | "revised"
  | "revise_failed"
  | "cancel"
  | "fail";

const TABLE: Partial<Record<VideoStatus, Partial<Record<VideoEvent, VideoStatus>>>> = {
  storyboarding: {
    storyboard_ready: "waiting_review",
    storyboard_skipped: "rendering",
    cancel: "cancelled",
    fail: "failed",
  },
  waiting_review: { approve: "rendering", cancel: "cancelled" },
  rendering: { rendered: "done", cancel: "cancelled", fail: "failed" },
  done: { revise: "revising" },
  revising: { revised: "done", revise_failed: "done" },
};

export const nextVideoState = (state: VideoStatus, event: VideoEvent): VideoStatus | undefined =>
  TABLE[state]?.[event];
