/** Tin nhắn giữa trang chính và ứng dụng chạy trong khung (frontend mục 6). */
import { z } from "zod";

/**
 * `ready`: game đã vẽ khung đầu tiên. `served`: đoạn app-host chèn vào mọi file nó trả, để phân biệt
 * file thật với trang lỗi (khung cô lập báo "load" cho cả hai).
 */
export const appMessage = z.object({ type: z.enum(["piochio:ready", "piochio:served"]) });

export type FrameMessage = { type: "piochio:pause" } | { type: "piochio:open"; slug: string };
