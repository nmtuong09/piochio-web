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

const RESET = "2027-02-08T00:00:00+07:00";
const credits = { left: 2, total: 5, resetAt: RESET, freeCancels: 3 };

function show(
  viewer: Parameters<typeof ToolShell>[0]["viewer"] = teacher,
  state = {},
  has: Partial<typeof credits> = {},
) {
  render(
    <ToolShell
      tool={tool}
      viewer={viewer}
      state={state}
      credits={viewer.kind === "guest" ? undefined : { ...credits, ...has }}
    >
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

const { push, refresh } = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
// Link đăng nhập hỏi địa chỉ đang xem; ngoài Next không có bộ định tuyến.
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push, refresh }),
}));

describe("ToolShell", () => {
  it("soạn xong thì trừ một lượt", async () => {
    show();
    await click("Soạn");
    expect(screen.getByRole("heading", { name: "Đang soạn" })).toBeTruthy();
    await wait(100);
    expect(screen.getByText("bản nháp")).toBeTruthy();
    expect(screen.getByText("Còn 1 lượt tuần này.")).toBeTruthy();
    // Đầu trang do máy chủ dựng, phải đọc lại mới đúng số lượt.
    expect(refresh).toHaveBeenCalled();
  });

  it("hủy thì không mất lượt, kết quả về sau bị bỏ", async () => {
    show();
    await click("Soạn");
    await click("Hủy, không mất lượt");
    await wait(100);
    expect(screen.queryByText("bản nháp")).toBeNull();
    expect(screen.getByText(/còn 2 lượt/)).toBeTruthy();
  });

  it("BR-07: hết lần hủy miễn phí thì nói trước, hủy là mất một lượt", async () => {
    show(teacher, {}, { freeCancels: 1 });
    await click("Soạn");
    await click("Hủy, không mất lượt");
    expect(screen.getByText(/còn 2 lượt/)).toBeTruthy();
    await click("Soạn");
    await click("Hủy, vẫn mất 1 lượt");
    expect(screen.getByText(/còn 1 lượt/)).toBeTruthy();
  });

  it("ngày có lượt mới lấy từ máy chủ", () => {
    show(teacher, {}, { left: 0 });
    expect(screen.getByRole("alert").textContent).toContain("08/02/2027");
    expect(screen.getAllByText(/Có lượt mới vào thứ Hai, 08\/02\/2027/)).toHaveLength(2);
  });

  it("FR-MSB-03: chưa tải bản soạn mà bấm link thì hỏi, bấm sửa yêu cầu cũng hỏi", async () => {
    show(teacher, { b: "xong" });
    const link = document.body.appendChild(document.createElement("a"));
    link.href = "/blog";
    await act(async () => void fireEvent.click(link));
    expect(screen.getByRole("heading", { name: "Rời trang mà chưa lưu bản này?" })).toBeTruthy();
    await click("Ở lại");
    expect(push).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(link));
    await click("Rời trang");
    expect(push).toHaveBeenCalledWith("/blog");
    await click("Sửa yêu cầu");
    expect(screen.getByRole("heading", { name: "Bỏ bản này để sửa yêu cầu?" })).toBeTruthy();
    await click("Quay lại biểu mẫu");
    expect(screen.getByRole("button", { name: "Soạn" })).toBeTruthy();
    link.remove();
  });

  it("quá 60 giây thì báo lỗi, chữ đã nhập vẫn còn", async () => {
    generate = () => new Promise(() => {});
    show();
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Bài 1" } });
    await click("Soạn");
    // Máy chủ dừng ở 60 giây; trang đợi thêm 5 giây để đó không bị tính là thầy cô hủy.
    await wait(65_000);
    expect(screen.getByRole("alert").textContent).toContain("AI chưa soạn xong");
    expect((screen.getByLabelText("Tên") as HTMLInputElement).value).toBe("Bài 1");
    expect(localStorage.getItem("piochio:draft:gv-1:thu")).toContain("Bài 1");
  });

  it("hết lượt thì khóa nút soạn", () => {
    show(teacher, {}, { left: 0 });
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

  it("FR-MSB-01: bấm Xóa nháp thì nháp trên trình duyệt mất ngay", async () => {
    show();
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Bài dở" } });
    });
    expect(localStorage.getItem("piochio:draft:gv-1:thu")).toContain("Bài dở");
    await click("Xóa nháp");
    expect(localStorage.getItem("piochio:draft:gv-1:thu")).toBeNull();
    expect((screen.getByLabelText("Tên") as HTMLInputElement).value).toBe("");
  });
});

describe("tự soạn và lưu bài", () => {
  const own: ToolDef<Values, string> = {
    ...tool,
    save: "lesson",
    blank: { fields: ["ten"], make: () => "khung trống" },
  };
  const open = (saved?: { id: string; content: string }, left = 2) =>
    render(
      <ToolShell
        tool={own}
        viewer={teacher}
        state={{}}
        credits={{ ...credits, left }}
        saved={saved}
      >
        <ToolShell.Form<Values>>
          {(form) => <input aria-label="Tên" {...form.register("ten")} />}
        </ToolShell.Form>
        <ToolShell.Result<string>>{(out) => <p>{out}</p>}</ToolShell.Result>
      </ToolShell>,
    );
  const server = () => {
    const send = vi.fn(async (_path: string, _init: RequestInit) => Response.json({ id: "bai-1" }));
    vi.stubGlobal("fetch", send);
    return send;
  };
  afterEach(() => vi.unstubAllGlobals());

  it("hết lượt vẫn tự soạn được, lưu rồi thì rời trang không bị hỏi", async () => {
    const send = server();
    open(undefined, 0);
    await click("Tự soạn, không tốn lượt");
    expect(screen.getByText("khung trống")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Soạn lại/ })).toBeNull();
    await click("Lưu vào Bài của tôi");
    expect(send).toHaveBeenCalledWith(
      "/api/documents",
      expect.objectContaining({
        method: "POST",
        body: '{"tool":"lesson","content":"khung trống"}',
      }),
    );
    expect(screen.getByRole("button", { name: "Đã lưu" }).hasAttribute("disabled")).toBe(true);
    await click("Quay lại biểu mẫu");
    expect(screen.getByRole("button", { name: "Tự soạn, không tốn lượt" })).toBeTruthy();
  });

  it("mở bài đã lưu thì không mời soạn lại; soạn mới thì không ghi đè bài cũ", async () => {
    const send = server();
    open({ id: "cu", content: "bài cũ" });
    expect(screen.getByRole("heading", { name: "Bài đã lưu" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Soạn lại/ })).toBeNull();
    await click("Quay lại biểu mẫu");
    await click("Soạn");
    await wait(100);
    await click("Lưu vào Bài của tôi");
    expect(send).toHaveBeenCalledWith("/api/documents", expect.anything());
  });

  it("chưa lưu mà quay lại biểu mẫu thì hỏi trước", async () => {
    server();
    open();
    await click("Tự soạn, không tốn lượt");
    await click("Quay lại biểu mẫu");
    expect(screen.getByRole("heading", { name: "Bỏ bản này để sửa yêu cầu?" })).toBeTruthy();
  });
});
