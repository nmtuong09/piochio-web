/** Tin nhắn giữa trang chính và ứng dụng chạy trong khung (frontend mục 6). */
import { z } from "zod";

export const appMessage = z.object({ type: z.literal("piochio:ready") });

export type FrameMessage = { type: "piochio:pause" } | { type: "piochio:open"; slug: string };
