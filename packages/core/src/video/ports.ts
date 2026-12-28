import type { Scene, VideoStatus, VideoValues } from "@piochio/contracts";
import type { AiTx } from "../ai/index.ts";
import type { UnitOfWork } from "../shared/unit-of-work.ts";

export type VideoJob = {
  id: string;
  userId: string;
  title: string;
  brief: string;
  options: VideoValues;
  scenes: Scene[];
  status: VideoStatus;
  revisionNote: string | null;
  revisionCount: number;
  outputFileId: string | null;
  subtitleFileId: string | null;
  errorCode: string | null;
  createdAt: Date;
  expiresAt: Date | null;
};

export type VideoPatch = Partial<
  Pick<
    VideoJob,
    | "scenes"
    | "status"
    | "revisionNote"
    | "revisionCount"
    | "outputFileId"
    | "subtitleFileId"
    | "errorCode"
    | "expiresAt"
  > & { finishedAt: Date }
>;

export type StoredFile = {
  storageKey: string;
  kind: "video" | "subtitle";
  originalName: string;
  mime: string;
  sizeBytes: number;
  sha256: string;
};

export type VideoWork = "video.storyboard" | "video.render";

export type VideoTx = AiTx & {
  videos: {
    /** Khóa dòng tới hết giao dịch. */
    lock(id: string): Promise<VideoJob | undefined>;
    add(job: {
      userId: string;
      title: string;
      brief: string;
      options: VideoValues;
      weekStart: string;
      at: Date;
    }): Promise<string>;
    save(id: string, patch: VideoPatch): Promise<void>;
    /** Phim đang làm, hoặc đã tính vào số phim của tuần. */
    counts(userId: string, weekStart: string): Promise<{ active: boolean; thisWeek: number }>;
    /**
     * Số lần dừng phim từ `since`. Dừng khi đang dựng tính bằng `renderWeight` lần, vì tốn nhiều
     * tiền nhất.
     */
    cancels(userId: string, since: Date, renderWeight: number): Promise<number>;
    email(userId: string): Promise<string | undefined>;
    addFile(file: StoredFile): Promise<string>;
    dropFile(id: string): Promise<void>;
  };
  spending: {
    /** Dòng tiền của phim: không trừ lượt soạn bài. */
    reserve(row: {
      userId: string;
      videoJobId: string;
      weekStart: string;
      day: string;
      reservedVnd: number;
      at: Date;
    }): Promise<void>;
    settle(
      videoJobId: string,
      result: { status: "succeeded" | "failed"; actualVnd: number; at: Date },
    ): Promise<void>;
  };
  jobs: {
    make(name: VideoWork, jobId: string): Promise<void>;
    mail(email: { to: string; subject: string; text: string }): Promise<void>;
  };
};

export type VideoUnitOfWork = UnitOfWork<VideoTx>;

export interface VideoMaker {
  writeStoryboard(job: VideoJob): Promise<{ scenes: Scene[]; costVnd: number }>;
  render(job: VideoJob): Promise<{ video: Uint8Array; subtitle: Uint8Array; costVnd: number }>;
}
