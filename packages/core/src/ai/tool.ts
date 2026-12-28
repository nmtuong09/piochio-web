/** Sổ đăng ký công cụ AI và cổng gọi hãng AI (thiết kế kiến trúc mục 7). */
import type { z } from "zod";

export type AiPrompt = {
  tool: string;
  instructions: string;
  /** Nội dung người dùng gõ hoặc dán: là dữ liệu, không phải lệnh cho AI. */
  data: unknown;
};

export interface AiTool<In = unknown, Out = unknown> {
  key: string;
  input: z.ZodType<In>;
  output: z.ZodType<Out>;
  /** Mức giữ trước khi gọi, đơn vị đồng. */
  maxCostVnd: number;
  timeoutMs: number;
  buildPrompt(input: In): AiPrompt;
  /** Kiểm nghiệp vụ; có lỗi thì coi là AI lỗi và trả lượt. */
  check?(input: In, output: Out): string[];
}

export interface AiProvider {
  generate(
    prompt: AiPrompt,
    options: { signal: AbortSignal },
  ): Promise<{ output: unknown; costVnd: number; model: string }>;
}

/** Hãng báo lỗi nhưng vẫn tính tiền thì ghi số tiền vào đây. */
export class AiProviderError extends Error {
  readonly costVnd: number;
  constructor(message: string, costVnd = 0) {
    super(message);
    this.name = "AiProviderError";
    this.costVnd = costVnd;
  }
}

export const AI_TIMEOUT_MS = 60_000;

/** Hủy vẫn tốn tiền của cả trang, nên mỗi ngày chỉ vài lần đầu được trả lượt. */
export const FREE_CANCELS_PER_DAY = 3;
