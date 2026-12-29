"use client";

import type { Credits, ExamValues } from "@piochio/contracts";
import type { Viewer } from "@/ui/viewer";
import { ToolShell } from "../tool-shell";
import { type Exam, examTool } from "./exam-def";
import { ExamFields } from "./exam-fields";
import { ExamResult } from "./exam-result";

export function ExamTool({
  viewer,
  state,
  credits,
  saved,
}: {
  viewer: Viewer;
  state: Record<string, string | undefined>;
  credits: Credits | undefined;
  saved?: { id: string; content: Exam } | undefined;
}) {
  return (
    <ToolShell tool={examTool} viewer={viewer} state={state} credits={credits} saved={saved}>
      <ToolShell.Form<ExamValues>>{(form) => <ExamFields form={form} />}</ToolShell.Form>
      <ToolShell.Result<Exam>>
        {(exam, onEdit) => <ExamResult exam={exam} onChange={onEdit} />}
      </ToolShell.Result>
    </ToolShell>
  );
}
