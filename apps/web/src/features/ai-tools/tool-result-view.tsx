"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "../../art/icon";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { showToast } from "../../ui/toast";
import { downloadWord } from "./download-word";
import { useShell } from "./shell-context";

export function ToolResultView<Out>({
  children,
}: {
  children: (output: Out, onEdit: (output: Out) => void) => ReactNode;
}) {
  const { tool, run } = useShell();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const { state, credits } = run;
  if (state.step !== "result") return null;
  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>{tool.resultTitle}</h1>
        <div className="bao v">
          <p>
            <b>{tool.warning[0]}</b> {tool.warning[1]}
          </p>
        </div>
        {children(state.output as Out, run.edit)}
      </div>
      <div>
        <div className="luot">
          <Button
            size="large"
            wide
            aria-busy={saving}
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              const saved = await downloadWord(tool.wordPath, state.output);
              setSaving(false);
              if (!saved) showToast("Chưa tải được file. Thầy cô thử lại, hoặc báo cho nhóm.");
            }}
          >
            <Icon name="tai" />
            Tải file Word
          </Button>
          <p className="phu nho" style={{ margin: "10px 0 18px" }}>
            {tool.wordNote}
          </p>
          <Button variant="outline" wide disabled={credits < 1} onClick={() => setConfirming(true)}>
            Soạn lại, dùng 1 lượt
          </Button>
          <p className="phu nho" style={{ marginTop: 10 }}>
            Còn {credits} lượt tuần này.
          </p>
          <Button variant="text" onClick={run.back}>
            {tool.editLabel}
          </Button>
        </div>
      </div>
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
