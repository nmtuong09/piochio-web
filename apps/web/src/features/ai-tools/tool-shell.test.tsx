// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolDef } from "./tool-def";
import { ToolShell } from "./tool-shell";

type Values = { ten: string };
let generate: (values: Values) => Promise<string>;

const tool: ToolDef<Values, string> = {
  key: "thu",
  resolver: async (values) => ({ values, errors: {} }),
  defaults: { ten: "" },
  trail: [],
  title: "Soạn thử",
  intro: "",
  submitLabel: "Soạn",
  runningTitle: "Đang soạn",
  resultTitle: "Đã soạn xong",
  warning: ["", ""],
  editLabel: "Sửa yêu cầu",
  wordNote: "",
  documentClass: "",
  guest: { title: "Đăng nhập để soạn", text: "" },
  generate: (values) => generate(values),
  sample: () => "mẫu",
  wordPath: "/api/thu",
};

const teacher = {
  kind: "teacher",
  userId: "gv-1",
  name: "cô Hạnh",
  creditsLeft: 2,
  confirmed: true,
  needsTerms: false,
} as const;

function show(viewer: Parameters<typeof ToolShell>[0]["viewer"] = teacher, state = {}) {
  render(
    <ToolShell tool={tool} viewer={viewer} state={state}>
      <ToolShell.Form<Values>>
        {(form) => <input aria-label="Tên" {...form.register("ten")} />}
      </ToolShell.Form>
      <ToolShell.Result<string>>{(out) => <p>{out}</p>}</ToolShell.Result>
    </ToolShell>,
  );
}
const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
beforeEach(() => {
  vi.useFakeTimers();
  generate = () => new Promise((resolve) => setTimeout(() => resolve("bản nháp"), 100));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

// Link đăng nhập hỏi địa chỉ đang xem; ngoài Next không có bộ định tuyến.
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: () => {} }),
}));

describe("ToolShell", () => {
  it("soạn xong thì trừ một lượt", async () => {
    show();
    await click("Soạn");
    expect(screen.getByRole("heading", { name: "Đang soạn" })).toBeTruthy();
    await wait(100);
    expect(screen.getByText("bản nháp")).toBeTruthy();
    expect(screen.getByText("Còn 1 lượt tuần này.")).toBeTruthy();
  });

  it("hủy thì không mất lượt, kết quả về sau bị bỏ", async () => {
    show();
    await click("Soạn");
    await click("Hủy, không mất lượt");
    await wait(100);
    expect(screen.queryByText("bản nháp")).toBeNull();
    expect(screen.getByText(/còn 2 lượt/)).toBeTruthy();
  });

  it("quá 60 giây thì báo lỗi, chữ đã nhập vẫn còn", async () => {
    generate = () => new Promise(() => {});
    show();
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Bài 1" } });
    await click("Soạn");
    await wait(60_000);
    expect(screen.getByRole("alert").textContent).toContain("AI chưa soạn xong");
    expect((screen.getByLabelText("Tên") as HTMLInputElement).value).toBe("Bài 1");
    expect(localStorage.getItem("piochio:draft:gv-1:thu")).toContain("Bài 1");
  });

  it("hết lượt thì khóa nút soạn", () => {
    show({ ...teacher, creditsLeft: 0 });
    expect(screen.getByRole("button", { name: "Soạn" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("alert").textContent).toContain("hết lượt tuần này");
  });

  it("hỏi trước khi soạn lại", async () => {
    show(teacher, { b: "xong" });
    await click("Soạn lại, dùng 1 lượt");
    expect(screen.getByRole("heading", { name: "Soạn lại từ đầu?" })).toBeTruthy();
    await click("Soạn lại");
    expect(screen.getByRole("heading", { name: "Đang soạn" })).toBeTruthy();
  });

  it("BR-10: chưa xác nhận là giáo viên thì hỏi đúng ô đó, đánh dấu xong soạn tiếp", async () => {
    const send = vi.fn(async () => new Response("null"));
    vi.stubGlobal("fetch", send);
    show({ ...teacher, confirmed: false });
    await click("Soạn");
    expect(screen.queryByRole("heading", { name: "Đang soạn" })).toBeNull();
    await click("Xác nhận");
    expect(send).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: /18 tuổi/ }));
    await click("Xác nhận");
    expect(send).toHaveBeenCalledWith(
      "/api/account/consent",
      expect.objectContaining({ body: '{"teacher":true}' }),
    );
    expect(screen.getByRole("heading", { name: "Đang soạn" })).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it("khách bấm soạn thì được mời đăng nhập", async () => {
    show({ kind: "guest" });
    await click("Soạn");
    expect(screen.getByRole("heading", { name: "Đăng nhập để soạn" })).toBeTruthy();
  });
});
