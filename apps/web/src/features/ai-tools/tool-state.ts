/** Trạng thái của một công cụ soạn bằng AI. Hàm thuần, không đụng tới trình duyệt. */
export type FailureCode = "AI_FAILED" | "AI_TIMEOUT" | "OTHER";
export type BlockCode = "NO_CREDIT" | "BUDGET_REACHED";

export type ToolState<Out> =
  | { step: "form" }
  | { step: "running"; requestId: string; startedAt: number }
  | { step: "result"; output: Out; edited: boolean }
  | { step: "failed"; code: FailureCode; message?: string | undefined }
  | { step: "blocked"; code: BlockCode; resetAt: string };

export type ToolEvent<Out> =
  | { type: "submit"; requestId: string; at: number }
  | { type: "succeeded"; requestId: string; output: Out }
  | { type: "failed"; requestId: string; code: FailureCode; message?: string }
  | { type: "blocked"; code: BlockCode; resetAt: string }
  | { type: "edit"; output: Out }
  | { type: "back" }
  /** Mở một bản có sẵn (tự soạn từ khung trống): không qua AI, không tốn lượt. */
  | { type: "open"; output: Out };

export function toolReducer<Out>(state: ToolState<Out>, event: ToolEvent<Out>): ToolState<Out> {
  switch (event.type) {
    case "submit":
      if (state.step === "running" || state.step === "blocked") return state;
      return { step: "running", requestId: event.requestId, startedAt: event.at };
    case "succeeded":
    case "failed":
      // Kết quả của yêu cầu cũ hoặc đã hủy thì bỏ.
      if (state.step !== "running" || state.requestId !== event.requestId) return state;
      return event.type === "succeeded"
        ? { step: "result", output: event.output, edited: false }
        : { step: "failed", code: event.code, message: event.message };
    case "blocked":
      return { step: "blocked", code: event.code, resetAt: event.resetAt };
    case "edit":
      return state.step === "result"
        ? { step: "result", output: event.output, edited: true }
        : state;
    case "back":
      return { step: "form" };
    case "open":
      return state.step === "running"
        ? state
        : { step: "result", output: event.output, edited: false };
  }
}
