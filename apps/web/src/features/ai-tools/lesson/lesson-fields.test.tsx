// @vitest-environment jsdom
import { draftKey, type LessonValues } from "@piochio/contracts";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";
import { useDraft } from "../use-draft";
import { lessonTool } from "./lesson-def";
import { LessonFields } from "./lesson-fields";

function Page({ userId }: { userId: string }) {
  const form = useForm<LessonValues>({ defaultValues: lessonTool.defaults });
  useDraft("lesson", form, lessonTool.defaults, userId);
  return <LessonFields form={form} />;
}
const title = () => screen.getByLabelText("Tên bài") as HTMLInputElement;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("mẫu soạn kế hoạch bài dạy", () => {
  it("FR-MSB-01: nhắc không nhập thông tin học sinh, nháp chỉ hiện lại cho đúng tài khoản", async () => {
    const first = render(<Page userId="gv-1" />);
    expect(screen.getByText(/học sinh/)).toBeTruthy();
    await act(async () => {
      fireEvent.change(title(), { target: { value: "Hằng đẳng thức" } });
    });
    expect(localStorage.getItem(draftKey("gv-1", "lesson"))).toContain("Hằng đẳng thức");

    first.unmount();
    const other = render(<Page userId="gv-2" />);
    expect(title().value).toBe("");

    other.unmount();
    render(<Page userId="gv-1" />);
    expect(title().value).toBe("Hằng đẳng thức");
  });
});
