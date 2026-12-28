/** Bộ làm phim giả lập: phân cảnh mẫu và một phim 10 giây có sẵn. */
import { readFile } from "node:fs/promises";
import { AiProviderError, type VideoJob, type VideoMaker } from "@piochio/core";

const SCENES = [
  ["Mở đầu", "Giới thiệu câu hỏi của bài.", "0 đến 3 giây"],
  ["Ý chính", "Kể điều cần nhớ bằng một ví dụ gần gũi.", "3 đến 7 giây"],
  ["Kết", "Nhắc lại ý chính và hỏi một câu.", "7 đến 10 giây"],
] as const;

/** Nội dung có chuỗi này thì bộ giả báo lỗi, để thử đường hỏng. */
export const MOCK_VIDEO_FAIL = "[AI giả: lỗi]";

const time = (seconds: number) => `00:00:${String(seconds).padStart(2, "0")}.000`;

export function mockVideoMaker({ delayMs = 2000 } = {}): VideoMaker {
  const work = async (job: VideoJob) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    const asked = `${job.brief} ${job.status === "revising" ? job.revisionNote : ""}`;
    if (asked.includes(MOCK_VIDEO_FAIL)) throw new AiProviderError("Bộ làm phim giả báo lỗi");
  };
  return {
    async writeStoryboard(job) {
      await work(job);
      return {
        scenes: SCENES.map(([name, text, when]) => ({ name, text, time: when })),
        costVnd: 500,
      };
    },
    async render(job) {
      await work(job);
      const cues = job.scenes
        .slice(0, 3)
        .map((scene, i) => `${time(i * 3)} --> ${time(i * 3 + 3)}\n${scene.text}`);
      return {
        video: await readFile(new URL("./sample.mp4", import.meta.url)),
        subtitle: new TextEncoder().encode(`WEBVTT\n\n${cues.join("\n\n")}\n`),
        costVnd: 5000,
      };
    },
  };
}
