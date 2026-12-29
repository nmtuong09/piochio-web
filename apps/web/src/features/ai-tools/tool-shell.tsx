"use client";

import type { Credits } from "@piochio/contracts";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type FieldValues, useForm } from "react-hook-form";
import { Breadcrumb, Wrap } from "../../ui/layout";
import type { Viewer } from "../../ui/viewer";
import { type Shell, ShellContext } from "./shell-context";
import type { ToolDef } from "./tool-def";
import { ToolFormView } from "./tool-form-view";
import { ToolResultView } from "./tool-result-view";
import { ToolRunning } from "./tool-running";
import { useDraft } from "./use-draft";
import { useTeacherGate } from "./use-teacher-gate";
import { type DemoState, useToolRun } from "./use-tool-run";

/** Khung chung của soạn giáo án và soạn đề. */
export function ToolShell<V extends FieldValues, Out>({
  tool,
  viewer,
  state,
  credits,
  saved,
  children,
}: {
  tool: ToolDef<V, Out>;
  viewer: Viewer;
  state: DemoState;
  /** Số lượt lúc mở trang. Khách, hoặc đếm lỗi, thì không có. */
  credits?: Credits | undefined;
  /** Bản mở lại từ "Bài của tôi". */
  saved?: { id: string; content: Out } | undefined;
  children: ReactNode;
}) {
  const [defaults] = useState(() => tool.defaults);
  const form = useForm<V>({
    resolver: tool.resolver,
    // biome-ignore lint/suspicious/noExplicitAny: kiểu DefaultValues sâu của thư viện
    defaultValues: defaults as any,
    mode: "onTouched",
  });
  const run = useToolRun<V, Out>({
    viewer,
    state,
    credits,
    defaults,
    generate: tool.generate,
    sample: tool.sample,
    saved: saved?.content,
  });
  const [docId, setDocId] = useState(saved?.id);
  const [opened] = useState(saved?.content);
  /** Bản mới thì không được ghi đè bài đã lưu trước đó. */
  const forget = () => {
    setDocId(undefined);
    if (new URLSearchParams(location.search).has("bai")) {
      history.replaceState(null, "", location.pathname);
    }
  };
  const userId = viewer.kind === "guest" ? undefined : viewer.userId;
  const clearDraft = useDraft(tool.key, form, defaults, userId);

  // Đổi màn thì đưa tiêu điểm về tiêu đề, để trình đọc màn hình biết.
  const root = useRef<HTMLDivElement>(null);
  const view =
    run.state.step === "running" || run.state.step === "result" ? run.state.step : "form";
  const shown = useRef(view);
  useEffect(() => {
    if (shown.current === view) return;
    shown.current = view;
    root.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [view]);

  const gate = useTeacherGate<V>(viewer, (values: V) => {
    forget();
    run.submit(values);
  });
  const guarded = {
    ...run,
    submit: gate.run,
    again: () => gate.run(run.lastValues()),
    open: (output: Out) => {
      forget();
      run.open(output);
    },
  };
  const isGuest = viewer.kind === "guest";
  const shell = { tool, form, run: guarded, isGuest, clearDraft, docId, setDocId, opened };
  return (
    <ShellContext value={shell as unknown as Shell}>
      <div ref={root}>
        <Wrap>
          <Breadcrumb trail={tool.trail} />
          {view === "running" && (
            <ToolRunning
              title={tool.runningTitle}
              free={run.credits === undefined || run.credits.freeCancels > 0}
              onCancel={run.cancel}
            />
          )}
          {children}
          {gate.dialog}
        </Wrap>
      </div>
    </ShellContext>
  );
}

ToolShell.Form = ToolFormView;
ToolShell.Result = ToolResultView;
