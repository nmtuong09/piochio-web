"use client";

import type { Credits, ExamValues } from "@piochio/contracts";
import type { Viewer } from "@/ui/viewer";
import type { SourceMaterial } from "../source-picker";
import { ToolShell } from "../tool-shell";
import { type Exam, examTool } from "./exam-def";
import { ExamFields } from "./exam-fields";
import { ExamResult } from "./exam-result";

export function ExamTool({
  viewer,
  state,
  credits,
  saved,
  materials = [],
}: {
  viewer: Viewer;
  state: Record<string, string | undefined>;
  credits: Credits | undefined;
  saved?: { id: string; content: Exam } | undefined;
  /** Mục Học liệu chọn được làm tài liệu nguồn. */
  materials?: SourceMaterial[] | undefined;
}) {
  return (
    <ToolShell tool={examTool} viewer={viewer} state={state} credits={credits} saved={saved}>
      <ToolShell.Form<ExamValues>>
        {(form) => <ExamFields form={form} materials={materials} />}
      </ToolShell.Form>
      <ToolShell.Result<Exam>>
        {(exam, onEdit) => <ExamResult exam={exam} onChange={onEdit} />}
      </ToolShell.Result>
    </ToolShell>
  );
}
