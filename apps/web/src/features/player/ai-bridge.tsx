"use client";

/** Trang chính gọi AI hộ ứng dụng trong khung (kế hoạch 8.5): hỏi người dùng trước mỗi lượt. */
import type { AiResult, AiToolKey, aiRequest, Credits } from "@piochio/contracts";
import { useRef, useState } from "react";
import type { z } from "zod";
import { TeacherDialog } from "@/lib/teacher-dialog";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { LoginLink } from "@/ui/login-link";
import type { Viewer } from "@/ui/viewer";

export type AiAsk = z.infer<typeof aiRequest>;
export type AiReply = (result: AiResult) => void;

type Pending = {
  requestId: string;
  input: unknown;
  reply: AiReply;
  step: "login" | "confirm-teacher" | "ask" | "running";
  credits?: Credits;
};

export function useAiBridge(toolKey: AiToolKey | undefined, viewer: Viewer) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirmed, setConfirmed] = useState(viewer.kind !== "teacher" || viewer.confirmed);
  const open = useRef<string | null>(null);
  const cancel = useRef<AbortController | null>(null);

  const answer = (to: Pick<Pending, "requestId" | "reply">, result: object) =>
    to.reply({ type: "piochio:ai:result", requestId: to.requestId, ...result } as AiResult);

  const finish = (result: object) => {
    if (!pending) return;
    answer(pending, result);
    open.current = null;
    setPending(null);
  };
  const close = () => {
    cancel.current?.abort();
    finish({ ok: false, code: pending?.step === "login" ? "UNAUTHENTICATED" : "CANCELLED" });
  };

  async function onRequest({ requestId, input }: AiAsk, reply: AiReply) {
    // Mỗi lúc một yêu cầu, để ứng dụng không chất hộp hỏi lên nhau.
    if (open.current) return answer({ requestId, reply }, { ok: false, code: "BUSY" });
    open.current = requestId;
    const base = { requestId, input, reply };
    if (viewer.kind === "guest") return setPending({ ...base, step: "login" });
    if (!confirmed) return setPending({ ...base, step: "confirm-teacher" });
    setPending({ ...base, step: "ask" });
    const credits = await fetch("/api/ai/credits")
      .then((response) => (response.ok ? response.json() : undefined))
      .catch(() => undefined);
    setPending((now) => (now?.requestId === requestId ? { ...now, credits } : now));
  }

  async function run() {
    if (!pending) return;
    const current = pending;
    const controller = new AbortController();
    cancel.current = controller;
    setPending({ ...current, step: "running" });
    let result: object;
    try {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Khóa công cụ do trang chính gắn, không lấy từ tin nhắn.
        body: JSON.stringify({
          toolKey,
          input: current.input,
          idempotencyKey: crypto.randomUUID(),
        }),
        signal: controller.signal,
      });
      const body = await response.json();
      result = response.ok ? { ok: true, output: body.output } : { ok: false, code: body.code };
    } catch {
      result = { ok: false, code: "AI_FAILED" };
    }
    // Đã hủy thì `close` đã trả lời rồi.
    if (controller.signal.aborted || open.current !== current.requestId) return;
    answer(current, result);
    open.current = null;
    setPending(null);
  }

  const dialog = (
    <>
      {pending?.step === "confirm-teacher" && (
        <TeacherDialog
          open
          onClose={close}
          onConfirmed={() => {
            setConfirmed(true);
            setPending({ ...pending, step: "ask" });
          }}
        />
      )}
      <Dialog open={pending?.step === "login"} onClose={close} title="Đăng nhập để dùng AI">
        <p>Ứng dụng này dùng AI. Thầy cô đăng nhập để trang đếm lượt.</p>
        <div className="hang">
          <LoginLink />
          <Button variant="outline" onClick={close}>
            Để sau
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={pending?.step === "ask" || pending?.step === "running"}
        onClose={close}
        title={pending?.step === "running" ? "AI đang làm" : "Dùng 1 lượt AI?"}
      >
        <p role="status">
          {pending?.step === "running"
            ? pending.credits?.freeCancels === 0
              ? "Thầy cô đợi một chút. Hủy lúc này vẫn mất 1 lượt."
              : "Thầy cô đợi một chút."
            : pending?.credits === undefined
              ? "Ứng dụng muốn nhờ AI."
              : `Tuần này còn ${pending.credits.left} lượt. Lỗi thì không bị trừ.`}
        </p>
        <div className="hang">
          {pending?.step === "ask" && <Button onClick={run}>Dùng 1 lượt</Button>}
          <Button variant="outline" onClick={close}>
            {pending?.step === "running" ? "Hủy" : "Thôi"}
          </Button>
        </div>
      </Dialog>
    </>
  );
  return { onRequest: toolKey ? onRequest : undefined, dialog };
}
