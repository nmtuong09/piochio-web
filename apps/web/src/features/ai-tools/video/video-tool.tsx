"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type VideoValues, videoSchema } from "@piochio/contracts";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Breadcrumb, Wrap } from "@/ui/layout";
import type { Viewer } from "@/ui/viewer";
import { GuestGate } from "../tool-notices";
import { useDraft } from "../use-draft";
import { useTeacherGate } from "../use-teacher-gate";
import { Storyboard } from "./storyboard";
import { VideoDone } from "./video-done";
import { VideoForm } from "./video-form";
import { VideoMaking } from "./video-making";

type Step = "form" | "duyet" | "cho" | "xong";
const DEFAULTS: VideoValues = {
  ten: "",
  nd: "",
  kieu: "",
  khung: "Ngang, để chiếu lớp",
  dai: "45 giây",
  giong: "Giọng nữ",
  duyet: true,
};
const INTRO = "/cho/lam-phim-ngan";

export function VideoTool({
  viewer,
  state,
}: {
  viewer: Viewer;
  state: Record<string, string | undefined>;
}) {
  const demo = state.b === "duyet" || state.b === "cho" || state.b === "xong" ? state.b : "form";
  const [step, setStep] = useState<Step>(demo);
  const form = useForm<VideoValues>({
    resolver: zodResolver(videoSchema),
    defaultValues: DEFAULTS,
    mode: "onTouched",
  });
  useDraft("video", form, DEFAULTS);
  const gate = useTeacherGate(viewer, (values: VideoValues) =>
    setStep(values.duyet ? "duyet" : "cho"),
  );

  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    root.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [step]);

  if (viewer.kind === "guest") {
    return (
      <GuestGate
        title="Đăng nhập để làm phim"
        text="Phim làm khá lâu, nên cần tài khoản để thầy cô quay lại lấy phim."
        introHref={INTRO}
      />
    );
  }
  const { ten, dai } = form.getValues();
  const title = ten || "Vòng đi của giọt nước";
  return (
    <div ref={root}>
      <Wrap>
        {gate.dialog}
        <Breadcrumb
          trail={[
            { label: "Công cụ AI", href: "/cong-cu" },
            { label: "Làm phim ngắn", href: INTRO },
          ]}
        />
        {step === "duyet" && (
          <Storyboard onAccept={() => setStep("cho")} onBack={() => setStep("form")} />
        )}
        {step === "cho" && (
          <VideoMaking
            title={title}
            onDone={() => setStep("xong")}
            onStop={() => setStep("form")}
          />
        )}
        {step === "xong" && (
          <VideoDone
            title={title}
            length={dai}
            onEdit={() => setStep("cho")}
            onNew={() => setStep("form")}
          />
        )}
        {step === "form" && (
          <div className="gan">
            <div>
              <h1 tabIndex={-1}>Làm phim ngắn</h1>
              <p className="phu" style={{ margin: "10px 0 22px" }}>
                Hợp để mở đầu tiết học hoặc giải thích một ý khó.
              </p>
              <VideoForm form={form} onSubmit={gate.run} />
            </div>
            <div className="luot">
              <h2 style={{ fontSize: 24 }}>Trước khi làm</h2>
              <p>Một phim mất khoảng 30 đến 60 phút.</p>
              <p>Mỗi thầy cô làm được 1 phim mỗi tuần, không trừ vào lượt soạn bài.</p>
              <p>Phim lỗi thì không mất lượt.</p>
            </div>
          </div>
        )}
      </Wrap>
    </div>
  );
}
