"use client";

import type { ExamDoc } from "@piochio/contracts";
import { MIX_CODES } from "@piochio/contracts";
import { useState } from "react";
import { Button } from "../../../ui/button";
import { showToast } from "../../../ui/toast";
import { downloadWord } from "../download-word";

/** Trộn đề đang xem thành nhiều mã, tải về một file. */
export function MixCodes({ exam }: { exam: ExamDoc }) {
  const [codes, setCodes] = useState(4);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [sending, setSending] = useState(false);
  if (exam.choices.length < 2) return null;
  return (
    <fieldset className="tronma">
      <legend className="dam">Trộn mã đề</legend>
      <label style={{ display: "block", margin: "8px 0" }}>
        Số mã{" "}
        <select value={codes} onChange={(event) => setCodes(Number(event.target.value))}>
          {Array.from(
            { length: MIX_CODES.max - MIX_CODES.min + 1 },
            (_, i) => i + MIX_CODES.min,
          ).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "block", marginBottom: 10 }}>
        <input
          type="checkbox"
          checked={shuffleOptions}
          onChange={(event) => setShuffleOptions(event.target.checked)}
        />{" "}
        Đảo cả thứ tự đáp án
      </label>
      <Button
        variant="outline"
        wide
        aria-busy={sending}
        disabled={sending}
        onClick={async () => {
          setSending(true);
          const problem = await downloadWord("/api/exam/mix", { exam, codes, shuffleOptions });
          setSending(false);
          if (problem) showToast(problem);
        }}
      >
        Tải bộ mã đề
      </Button>
      <p className="phu nho" style={{ marginTop: 8 }}>
        Đảo câu trắc nghiệm, kèm bảng đáp án từng mã. Đề không đổi thì tải lại ra đúng bộ cũ.
      </p>
    </fieldset>
  );
}
