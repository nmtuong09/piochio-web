/** Tin nhắn giữa trang chính và ứng dụng chạy trong khung (frontend mục 6). */
import { z } from "zod";

/**
 * `ready`: game đã vẽ khung đầu tiên. `served`: đoạn app-host chèn vào mọi file nó trả, để phân biệt
 * file thật với trang lỗi (khung cô lập báo "load" cho cả hai).
 */
export const appMessage = z.object({ type: z.enum(["piochio:ready", "piochio:served"]) });

/** Ứng dụng trong khung nhờ trang chính gọi AI (kế hoạch 8.5, docs/KET-NOI-AI.md). */
export const aiRequest = z.object({
  type: z.literal("piochio:ai"),
  version: z.literal(1),
  requestId: z.string().min(1).max(100),
  input: z.unknown(),
});
export type AiResult =
  | { type: "piochio:ai:result"; requestId: string; ok: true; output: unknown }
  | { type: "piochio:ai:result"; requestId: string; ok: false; code: string };

export type FrameMessage =
  { type: "piochio:pause" } | { type: "piochio:open"; slug: string } | AiResult;
