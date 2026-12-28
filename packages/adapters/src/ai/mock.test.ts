import { lessonAiTool } from "@piochio/core";
import { describe, expect, test } from "vitest";
import { mockAiProvider } from "./mock.ts";

const input = { mon: "toan", lop: "8", sach: "Cánh Diều", tiet: "1", ten: "Bài", nd: "" };
const run = (mode?: string) =>
  mockAiProvider({ delayMs: 0 }).generate(
    lessonAiTool.buildPrompt({ ...input, ...(mode && { mode }) } as typeof input),
    { signal: new AbortController().signal },
  );

describe("soạn kế hoạch bài dạy", () => {
  test("FR-MSB-02: kết quả đủ các phần của khung 5512, sai định dạng thì không nhận", async () => {
    const plan = lessonAiTool.output.parse((await run()).output);
    expect(Object.keys(plan.goals)).toEqual(["knowledge", "ability", "quality"]);
    expect(plan.equipment).toBeTruthy();
    expect(plan.activities).toHaveLength(4);
    expect(lessonAiTool.output.safeParse((await run("bad")).output).success).toBe(false);
    await expect(run("error")).rejects.toThrow();
  });
});
