"use client";

import type { Credits } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { DAY_RESET_AT } from "../../mock/ai-results";
import type { Viewer } from "../../ui/viewer";
import { ToolError } from "./ai-call";
import { type ToolEvent, type ToolState, toolReducer } from "./tool-state";

/** Máy chủ tự dừng ở 60 giây. Chờ thêm một chút, để lần quá giờ không bị tính là thầy cô hủy. */
export const AI_TIMEOUT_MS = 65_000;
/** Đợi máy chủ ghi xong lần hủy rồi mới đọc lại số lượt ở đầu trang. */
const CANCEL_SETTLE_MS = 1500;
export type DemoState = Record<string, string | undefined>;

type Options<V, Out> = {
  viewer: Viewer;
  state: DemoState;
  credits: Credits | undefined;
  defaults: V;
  generate: (values: V, signal: AbortSignal) => Promise<Out>;
  sample: (values: V) => Out;
  /** Bản đã lưu đang mở lại. */
  saved?: Out | undefined;
};

/** Bản đang xem từ đâu ra: AI soạn, khung trống tự soạn, hay mở từ "Bài của tôi". */
export type Origin = "ai" | "blank" | "saved";

function initialState<Out>(
  demo: DemoState,
  sample: () => Out,
  credits: Credits | undefined,
): ToolState<Out> {
  if (demo.b === "xong") return { step: "result", output: sample(), edited: false };
  if (demo.b === "cho") return { step: "running", requestId: "mau", startedAt: 0 };
  if (demo.tt === "loi") return { step: "failed", code: "AI_FAILED" };
  if (demo.tt === "tran") return { step: "blocked", code: "BUDGET_REACHED", resetAt: DAY_RESET_AT };
  if (credits && credits.left < 1) {
    return { step: "blocked", code: "NO_CREDIT", resetAt: credits.resetAt };
  }
  return { step: "form" };
}

/** Chạy một lần soạn: đếm lượt, hủy, quá giờ, bỏ kết quả cũ. */
export function useToolRun<V, Out>(options: Options<V, Out>) {
  const { viewer, defaults, generate, sample } = options;
  const demo = viewer.kind === "guest" ? {} : options.state;
  const [credits, setCredits] = useState(
    () =>
      options.credits && (demo.tt === "het" ? { ...options.credits, left: 0 } : options.credits),
  );
  const change = (patch: (now: Credits) => Partial<Credits>) =>
    setCredits((now) => now && { ...now, ...patch(now) });
  const out = credits !== undefined && credits.left < 1;
  const router = useRouter();
  const [state, dispatch] = useReducer(
    (s: ToolState<Out>, e: ToolEvent<Out>) => toolReducer(s, e),
    null,
    (): ToolState<Out> =>
      options.saved === undefined
        ? initialState(demo, () => sample(defaults), credits)
        : { step: "result", output: options.saved, edited: false },
  );
  const [origin, setOrigin] = useState<Origin>(options.saved === undefined ? "ai" : "saved");
  const current = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastValues = useRef<V>(defaults);
  const count = useRef(0);
  const controller = useRef<AbortController | null>(null);

  function request(requestId: string, values: V) {
    current.current = requestId;
    lastValues.current = values;
    clearTimeout(timer.current);
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    timer.current = setTimeout(() => {
      current.current = null;
      abort.abort();
      dispatch({ type: "failed", requestId, code: "AI_TIMEOUT" });
    }, AI_TIMEOUT_MS);
    const settle = (event: ToolEvent<Out>) => {
      if (current.current !== requestId) return;
      current.current = null;
      clearTimeout(timer.current);
      if (event.type === "succeeded") {
        change((now) => ({ left: Math.max(0, now.left - 1) }));
        // Số lượt ở đầu trang do máy chủ dựng.
        router.refresh();
      }
      dispatch(event);
    };
    generate(values, abort.signal).then(
      (output) => settle({ type: "succeeded", requestId, output }),
      (error) => settle(failure(requestId, error)),
    );
  }

  function failure(requestId: string, error: unknown): ToolEvent<Out> {
    if (!(error instanceof ToolError)) return { type: "failed", requestId, code: "AI_FAILED" };
    const { code, message, resetAt } = error;
    if (code === "NO_CREDIT" || code === "BUDGET_REACHED") {
      if (code === "NO_CREDIT") change(() => ({ left: 0, resetAt }));
      return { type: "blocked", code, resetAt };
    }
    if (code === "AI_FAILED" || code === "AI_TIMEOUT") return { type: "failed", requestId, code };
    return { type: "failed", requestId, code: "OTHER", message };
  }

  // Màn "đang soạn" mở bằng ?b=cho: chạy như vừa bấm, trừ khi giữ lại để xem (giu=1).
  const started = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: chỉ chạy một lần khi mở trang
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (demo.b === "cho" && !demo.giu) request("mau", defaults);
  }, []);

  return {
    state,
    credits,
    lastValues: () => lastValues.current,
    submit(values: V) {
      if (state.step === "running" || out) return;
      setOrigin("ai");
      count.current += 1;
      const requestId = `${Date.now()}-${count.current}`;
      dispatch({ type: "submit", requestId, at: Date.now() });
      request(requestId, values);
    },
    /** Soạn lại với đúng những gì đã gửi lần trước. */
    again() {
      this.submit(lastValues.current);
    },
    cancel() {
      controller.current?.abort();
      current.current = null;
      clearTimeout(timer.current);
      dispatch({ type: "back" });
      if (!credits) return;
      const free = credits.freeCancels > 0;
      const left = free ? credits.left : Math.max(0, credits.left - 1);
      change((now) => ({ left, freeCancels: Math.max(0, now.freeCancels - 1) }));
      if (left < 1) dispatch({ type: "blocked", code: "NO_CREDIT", resetAt: credits.resetAt });
      if (!free) setTimeout(() => router.refresh(), CANCEL_SETTLE_MS);
    },
    back() {
      dispatch({ type: "back" });
      if (out) dispatch({ type: "blocked", code: "NO_CREDIT", resetAt: credits.resetAt });
    },
    edit: (output: Out) => dispatch({ type: "edit", output }),
    origin,
    /** Mở khung trống để tự soạn. */
    open(output: Out) {
      setOrigin("blank");
      dispatch({ type: "open", output });
    },
  };
}
