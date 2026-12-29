"use client";

import type { Credits, LessonValues } from "@piochio/contracts";
import type { Viewer } from "@/ui/viewer";
import { ToolShell } from "../tool-shell";
import { type LessonPlan, lessonTool } from "./lesson-def";
import { LessonFields } from "./lesson-fields";
import { LessonResult } from "./lesson-result";

export function LessonTool({
  viewer,
  state,
  credits,
  saved,
}: {
  viewer: Viewer;
  state: Record<string, string | undefined>;
  credits: Credits | undefined;
  saved?: { id: string; content: LessonPlan } | undefined;
}) {
  return (
    <ToolShell tool={lessonTool} viewer={viewer} state={state} credits={credits} saved={saved}>
      <ToolShell.Form<LessonValues>>{(form) => <LessonFields form={form} />}</ToolShell.Form>
      <ToolShell.Result<LessonPlan>>
        {(plan, onEdit) => <LessonResult plan={plan} onChange={onEdit} />}
      </ToolShell.Result>
    </ToolShell>
  );
}
