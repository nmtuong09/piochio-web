"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { isWorking, type VideoJobView, type VideoValues, videoSchema } from "@piochio/contracts";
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
const POLL_MS = 2000;

const RESET = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

async function send(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }).catch(() => undefined);
  const result = await response?.json().catch(() => undefined);
  if (response?.ok) return result;
  const until = result?.resetAt && RESET.format(new Date(result.resetAt)).replace("Thứ", "thứ");
  if (result?.code === "NO_CREDIT") {
    throw new Error(`Thầy cô đã dùng hết lượt tuần này cho phim. Gửi lại được từ ${until}.`);
  }
  if (result?.code === "BUDGET_REACHED") {
    throw new Error(`Trang đã dùng hết phần AI, lượt phim vẫn còn. Gửi lại được từ ${until}.`);
  }
  throw new Error(result?.message ?? "Không gửi được. Thầy cô kiểm tra mạng rồi thử lại.");
}

export function VideoTool({ viewer, job: saved }: { viewer: Viewer; job?: VideoJobView | null }) {
  const [job, setJob] = useState(saved ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useForm<VideoValues>({
    resolver: zodResolver(videoSchema),
    defaultValues: DEFAULTS,
    mode: "onTouched",
  });
  useDraft("video", form, DEFAULTS, viewer.kind === "guest" ? undefined : viewer.userId);

  const load = async (id: string) => {
    const response = await fetch(`/api/video-jobs/${id}`).catch(() => undefined);
    if (response?.ok) setJob(await response.json());
  };
  /** Gửi một việc, lỗi thì giữ nguyên màn và hiện lời máy chủ. */
  const act = async (work: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await load(await work());
    } catch (failed) {
      setError((failed as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const gate = useTeacherGate(viewer, (values: VideoValues) =>
    act(async () => (await send("/api/video-jobs", values)).id),
  );
  const onJob = (step: string, body?: unknown) =>
    act(async () => {
      const id = job?.id ?? "";
      await send(`/api/video-jobs/${id}/${step}`, body);
      return id;
    });

  const waitingFor = job && isWorking(job.status) ? job.id : undefined;
  useEffect(() => {
    if (!waitingFor) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/video-jobs/${waitingFor}`).catch(() => undefined);
      if (response?.ok) setJob(await response.json());
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [waitingFor]);

  const screen =
    !job || job.status === "cancelled"
      ? "form"
      : job.status === "failed"
        ? "failed"
        : job.status === "waiting_review"
          ? "review"
          : job.status === "done"
            ? "done"
            : "making";
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    root.current?.querySelector<HTMLElement>("h1")?.focus();
  }, [screen]);

  if (viewer.kind === "guest") {
    return (
      <GuestGate
        title="Đăng nhập để làm phim"
        text="Phim làm khá lâu, nên cần tài khoản để thầy cô quay lại lấy phim."
        introHref={INTRO}
      />
    );
  }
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
        {error && (
          <p className="bao v" role="alert">
            {error}
          </p>
        )}
        {screen === "review" && job && (
          <Storyboard
            key={job.id}
            scenes={job.scenes}
            stopCosts={job.stopCosts}
            onAccept={(scenes) => onJob("approve", { scenes })}
            onBack={() => onJob("cancel")}
          />
        )}
        {screen === "making" && job && <VideoMaking job={job} onStop={() => onJob("cancel")} />}
        {screen === "done" && job && (
          <VideoDone
            key={job.id}
            job={job}
            onEdit={(note) => onJob("revise", { t: note })}
            onNew={() => setJob(null)}
          />
        )}
        {(screen === "form" || screen === "failed") && (
          <div className="gan">
            <div>
              <h1 tabIndex={-1}>Làm phim ngắn</h1>
              <p className="phu" style={{ margin: "10px 0 22px" }}>
                Hợp để mở đầu tiết học hoặc giải thích một ý khó.
              </p>
              {screen === "failed" && (
                <p className="bao v" role="alert">
                  Phim "{job?.title}" làm chưa được. Thầy cô không mất lượt, bấm Làm phim để thử
                  lại.
                </p>
              )}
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
