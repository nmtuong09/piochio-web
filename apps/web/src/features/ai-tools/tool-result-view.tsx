"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Icon } from "../../art/icon";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { showToast } from "../../ui/toast";
import { downloadWord } from "./download-word";
import { saveDocument } from "./save-document";
import { useShell } from "./shell-context";
import { useLeaveGuard } from "./use-leave-guard";

export function ToolResultView<Out>({
  children,
}: {
  children: (output: Out, onEdit: (output: Out) => void) => ReactNode;
}) {
  const { tool, run, isGuest, docId, setDocId, opened } = useShell();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState<unknown>();
  const [storing, setStoring] = useState(false);
  const [stored, setStored] = useState<unknown>(opened);
  const { state, credits, origin } = run;
  const unsaved = state.step === "result" && state.output !== downloaded && state.output !== stored;
  const guard = useLeaveGuard(unsaved);
  if (state.step !== "result") return null;
  const output = state.output as Out;
  const manual = (output as { manual?: boolean }).manual === true;
  const inAccount = docId !== undefined && output === stored;
  const store = async () => {
    if (!tool.save) return;
    setStoring(true);
    const result = await saveDocument(tool.save, output, docId);
    setStoring(false);
    if ("problem" in result) return showToast(result.problem);
    setDocId(result.id);
    setStored(output);
    history.replaceState(null, "", `${location.pathname}?bai=${result.id}`);
    showToast("Đã lưu vào Bài của tôi");
  };
  const [bold, rest] = manual
    ? ["Thầy cô tự soạn bản này.", "Bấm vào ô để gõ, rồi lưu hoặc tải file Word."]
    : tool.warning;
  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>
          {origin === "saved" ? "Bài đã lưu" : origin === "blank" ? "Tự soạn" : tool.resultTitle}
        </h1>
        <div className="bao v">
          <p>
            <b>{bold}</b> {rest}
          </p>
        </div>
        {children(output, run.edit)}
      </div>
      <div>
        <div className="luot">
          <Button
            size="large"
            wide
            aria-busy={downloading}
            disabled={downloading}
            onClick={async () => {
              setDownloading(true);
              const problem = await downloadWord(tool.wordPath, output);
              setDownloading(false);
              if (problem) showToast(problem);
              else setDownloaded(output);
            }}
          >
            <Icon name="tai" />
            Tải file Word
          </Button>
          <p className="phu nho" style={{ margin: "10px 0 18px" }}>
            {tool.wordNote}
          </p>
          {tool.save && !isGuest && (
            <>
              <Button
                variant="outline"
                wide
                aria-busy={storing}
                disabled={storing || inAccount}
                onClick={store}
              >
                {inAccount ? "Đã lưu" : docId ? "Lưu thay đổi" : "Lưu vào Bài của tôi"}
              </Button>
              <p className="nho" style={{ margin: "10px 0 18px" }}>
                <Link href="/bai-cua-toi">Xem Bài của tôi</Link>
              </p>
            </>
          )}
          {tool.extra?.(output)}
          {origin === "ai" && (
            <>
              <Button
                variant="outline"
                wide
                disabled={credits !== undefined && credits.left < 1}
                onClick={() => setConfirming(true)}
              >
                Soạn lại, dùng 1 lượt
              </Button>
              {credits && (
                <p className="phu nho" style={{ marginTop: 10 }}>
                  Còn {credits.left} lượt tuần này.
                </p>
              )}
            </>
          )}
          <Button variant="text" onClick={() => (unsaved ? setLeaving(true) : run.back())}>
            {origin === "ai" ? tool.editLabel : "Quay lại biểu mẫu"}
          </Button>
        </div>
      </div>
      {guard}
      <Dialog open={leaving} onClose={() => setLeaving(false)} title="Bỏ bản này để sửa yêu cầu?">
        <p>Bản này chưa lưu, chưa tải về. Quay lại biểu mẫu thì phần chưa lưu mất.</p>
        <div className="hang">
          <Button
            onClick={() => {
              setLeaving(false);
              run.back();
            }}
          >
            Quay lại biểu mẫu
          </Button>
          <Button variant="outline" onClick={() => setLeaving(false)}>
            Giữ bản này
          </Button>
        </div>
      </Dialog>
      <Dialog open={confirming} onClose={() => setConfirming(false)} title="Soạn lại từ đầu?">
        <p>Dùng thêm 1 lượt. Những chỗ thầy cô đã sửa sẽ mất.</p>
        <div className="hang">
          <Button
            onClick={() => {
              setConfirming(false);
              run.again();
            }}
          >
            Soạn lại
          </Button>
          <Button variant="outline" onClick={() => setConfirming(false)}>
            Giữ bản này
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

/** Lời nhắc nội dung AI ở cuối mỗi bản soạn. */
export function AiFootnote() {
  return (
    <p className="phu nho" style={{ marginTop: 26 }}>
      Nội dung có AI hỗ trợ. Giáo viên kiểm tra lại trước khi dùng.
    </p>
  );
}
