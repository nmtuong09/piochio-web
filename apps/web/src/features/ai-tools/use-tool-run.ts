"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { DAY_RESET_AT, WEEK_RESET_AT, WEEKLY_CREDITS } from "../../mock/ai-results";
import type { Viewer } from "../../ui/viewer";
import { type ToolEvent, type ToolState, toolReducer } from "./tool-state";

export const AI_TIMEOUT_MS = 60_000;
export type DemoState = Record<string, string | undefined>;

type Options<V, Out> = {
  viewer: Viewer;
  state: DemoState;
  defaults: V;
  generate: (values: V) => Promise<Out>;
  sample: (values: V) => Out;
};

function initialState<Out>(demo: DemoState, sample: () => Out, noCredit: boolean): ToolState<Out> {
  if (demo.b === "xong") return { step: "result", output: sample(), edited: false };
  if (demo.b === "cho") return { step: "running", requestId: "mau", startedAt: 0 };
  if (demo.tt === "loi") return { step: "failed", code: "AI_FAILED" };
  if (demo.tt === "tran") return { step: "blocked", code: "BUDGET_REACHED", resetAt: DAY_RESET_AT };
  if (noCredit) return { step: "blocked", code: "NO_CREDIT", resetAt: WEEK_RESET_AT };
  return { step: "form" };
}

/** Chạy một lần soạn: đếm lượt, hủy, quá giờ, bỏ kết quả cũ. */
export function useToolRun<V, Out>(options: Options<V, Out>) {
  const { viewer, defaults, generate, sample } = options;
  const demo = viewer.kind === "guest" ? {} : options.state;
  const [credits, setCredits] = useState(() => {
    if (demo.tt === "het") return 0;
    if (viewer.kind === "teacher") return viewer.creditsLeft;
    // Khách không bị chặn ở biểu mẫu; thành viên nhóm dùng số giả như bản mẫu.
    return WEEKLY_CREDITS - 1;
  });
  const [state, dispatch] = useReducer(
    (s: ToolState<Out>, e: ToolEvent<Out>) => toolReducer(s, e),
    null,
    () => initialState(demo, () => sample(defaults), credits < 1),
  );
  const current = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastValues = useRef<V>(defaults);
  const count = useRef(0);

  function request(requestId: string, values: V) {
    current.current = requestId;
    lastValues.current = values;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      current.current = null;
      dispatch({ type: "failed", requestId, code: "AI_TIMEOUT" });
    }, AI_TIMEOUT_MS);
    const settle = (event: ToolEvent<Out>) => {
      if (current.current !== requestId) return;
      current.current = null;
      clearTimeout(timer.current);
      if (event.type === "succeeded") setCredits((left) => Math.max(0, left - 1));
      dispatch(event);
    };
    generate(values).then(
      (output) => settle({ type: "succeeded", requestId, output }),
      () => settle({ type: "failed", requestId, code: "AI_FAILED" }),
    );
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
      if (state.step === "running" || credits < 1) return;
      count.current += 1;
      const requestId = `${Date.now()}-${count.current}`;
      dispatch({ type: "submit", requestId, at: Date.now() });
      request(requestId, values);
    },
    /** Soạn lại với đúng những gì đã gửi lần trước. */
    again() {
      this.submit(lastValues.current);
    },
    back() {
      current.current = null;
      clearTimeout(timer.current);
      dispatch({ type: "back" });
      if (credits < 1) dispatch({ type: "blocked", code: "NO_CREDIT", resetAt: WEEK_RESET_AT });
    },
    edit: (output: Out) => dispatch({ type: "edit", output }),
  };
}
