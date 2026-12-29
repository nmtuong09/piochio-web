/**
 * Đi bảy luồng của Phụ lục mục 2 trên trang đang chạy, ở 360px và 1280px, chỉ bằng bàn phím
 * (tiêu điểm + Enter/Space). Cần `pnpm db:seed`, `pnpm apps:up` và `pnpm dev`. Chạy: `pnpm flows`,
 * hoặc `pnpm flows 2` để chỉ đi các luồng có số bắt đầu bằng 2.
 */
import process from "node:process";
import { chromium, expect, type Locator, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";
import { sampleDocx } from "../packages/adapters/src/seed/files.ts";
import { htmlGame, PNG, removeTestItems } from "./lib/nhom.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = (text: string, values: unknown[] = []) => db.$client.query(text, values);

async function press(target: Locator, key = "Enter") {
  await target.focus();
  await expect(target).toBeFocused();
  await target.press(key);
}
const open = (page: Page, path: string, role = "khach") =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);
const noSideScroll = async (page: Page) => {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
};

const flows: [string, (page: Page) => Promise<void>][] = [
  [
    "1. Giáo viên tìm và dùng thử",
    async (page) => {
      await open(page, "/");
      // Màn rộng hiện sẵn menu, không có nút mở.
      const menu = page.getByRole("button", { name: "Mở menu" });
      if ((page.viewportSize()?.width ?? 0) < 700) await press(menu);
      await press(
        page.getByRole("navigation", { name: "Menu chính" }).getByRole("link", { name: "Chợ" }),
      );
      await expect(page).toHaveURL(/\/cho$/);
      await press(page.getByRole("checkbox", { name: /THCS/ }), "Space");
      await expect(page).toHaveURL(/cap=thcs/);
      await noSideScroll(page);
      await press(page.getByRole("link", { name: "Đua thuyền hằng đẳng thức" }));
      await press(page.getByRole("link", { name: "Chơi ngay" }).first());
      const game = page.frameLocator("iframe");
      await press(game.getByRole("button", { name: "x² + 6x + 9" }));
      await expect(game.getByText("Đúng rồi!")).toBeVisible();
      await noSideScroll(page);
    },
  ],
  [
    "2. Thành viên đăng một mục",
    async (page) => {
      const title = "[Mẫu] Thử luồng nhóm";
      await removeTestItems(sql, title);
      try {
        await open(page, "/nhom/muc/moi", "nhom");
        await noSideScroll(page);
        await press(page.getByRole("button", { name: /^Đăng/ }).first());
        await expect(page.getByText("Chưa đăng được, còn thiếu:")).toBeVisible();
        await page.getByRole("textbox", { name: "Tên", exact: true }).fill(title);
        await page.getByRole("textbox", { name: "Mô tả ngắn" }).fill("Mục thử của luồng 2");
        for (const name of ["THCS", "Toán", "Ôn tập"]) {
          await press(page.getByRole("checkbox", { name }), "Space");
        }
        for (const group of [/do AI tạo/, /gọi AI/]) {
          await press(
            page.getByRole("group", { name: group }).getByRole("radio", { name: "Không" }),
            "Space",
          );
        }
        await page.locator('input[aria-label="Ảnh minh họa"]').setInputFiles(PNG);
        await expect(page.getByRole("button", { name: "Bỏ ảnh 1" })).toBeVisible();
        await page.locator('input[aria-label="File ứng dụng"]').setInputFiles(htmlGame("Luồng 2"));
        await expect(page.getByText("Đang dùng:")).toBeVisible();
        await press(page.getByRole("checkbox", { name: /Tôi xác nhận/ }), "Space");
        await page.getByRole("combobox", { name: "Người đã xem lại" }).selectOption({ index: 2 });
        await press(page.getByRole("button", { name: "Đăng", exact: true }));
        await press(page.getByRole("link", { name: title }));
        await press(page.getByRole("button", { name: "Ẩn khỏi trang" }));
        await expect(page.getByRole("row", { name: /Thử luồng nhóm.*Đã ẩn/ })).toBeVisible();
        await noSideScroll(page);
      } finally {
        await removeTestItems(sql, title);
      }
    },
  ],
  [
    "2b. Thành viên tải học liệu lên",
    async (page) => {
      const title = "[Mẫu] Thử luồng học liệu";
      await removeTestItems(sql, title);
      try {
        await open(page, "/nhom/muc", "nhom");
        await expect(page.getByRole("link", { name: /Phiếu ôn Toán 8/ })).toHaveCount(0);
        await press(page.getByRole("link", { name: "Học liệu", exact: true }));
        await expect(page.getByRole("link", { name: /Phiếu ôn Toán 8/ })).toBeVisible();
        await noSideScroll(page);
        await press(page.getByRole("link", { name: "Tải học liệu lên" }));
        await expect(page.getByRole("heading", { name: "Tải học liệu lên" })).toBeVisible();
        await expect(page.getByRole("radio", { name: "Game livestream" })).toBeHidden();
        await press(page.getByRole("button", { name: "Đăng", exact: true }));
        await expect(page.getByText("Chưa đăng được, còn thiếu:")).toBeVisible();
        await page.getByRole("textbox", { name: "Tên", exact: true }).fill(title);
        await page.getByRole("textbox", { name: "Mô tả ngắn" }).fill("Học liệu thử");
        for (const name of ["THCS", "Toán", "Ôn tập"]) {
          await press(page.getByRole("checkbox", { name }), "Space");
        }
        await press(
          page.getByRole("group", { name: /do AI tạo/ }).getByRole("radio", { name: "Không" }),
          "Space",
        );
        await page.locator('input[aria-label="Ảnh minh họa"]').setInputFiles(PNG);
        await expect(page.getByRole("button", { name: "Bỏ ảnh 1" })).toBeVisible();
        await page.locator('input[aria-label="File học liệu"]').setInputFiles({
          name: "phieu.docx",
          mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          buffer: Buffer.from(await sampleDocx("Phiếu thử")),
        });
        await expect(page.getByText("Đang dùng:")).toBeVisible();
        await noSideScroll(page);
        await press(page.getByRole("checkbox", { name: /Tôi xác nhận/ }), "Space");
        await page.getByRole("combobox", { name: "Người đã xem lại" }).selectOption({ index: 2 });
        await press(page.getByRole("button", { name: "Đăng", exact: true }));
        await expect(page).toHaveURL(/\/nhom\/hoc-lieu$/);
        await press(page.getByRole("link", { name: title }));
        await expect(page.getByRole("heading", { name: "Sửa học liệu" })).toBeVisible();
        await press(page.getByRole("button", { name: "Ẩn khỏi trang" }));
        await expect(page.getByRole("row", { name: /Thử luồng học liệu.*Đã ẩn/ })).toBeVisible();
      } finally {
        await removeTestItems(sql, title);
      }
    },
  ],
  [
    "3. Báo cáo và xử lý báo cáo",
    async (page) => {
      await open(page, "/cho/dua-thuyen-hang-dang-thuc", "gv");
      await press(page.getByRole("button", { name: "Báo cáo mục này" }));
      const dialog = page.getByRole("dialog");
      await press(dialog.getByRole("radio", { name: "Sai kiến thức" }), "Space");
      await press(dialog.getByRole("button", { name: /Gửi/ }));
      await expect(page.getByText("Đã gửi báo cáo. Nhóm sẽ xử lý trong 48 giờ.")).toBeVisible();
      await open(page, "/nhom/bao-cao", "nhom");
      await noSideScroll(page);
      await press(page.getByRole("button", { name: "Giữ nguyên" }).first());
      await page.getByRole("dialog").getByLabel("Lý do").fill("Đã soát lại");
      await press(page.getByRole("dialog").getByRole("button", { name: "Giữ nguyên" }));
      await expect(page.getByText("Đã soát lại").first()).toBeVisible();
      // Xóa để lần chạy sau lại có báo cáo mới.
      await sql(
        `delete from reports where user_id in (select id from users where email like '%@example.com')`,
      );
    },
  ],
  [
    "4. Bình luận",
    async (page) => {
      await open(page, "/blog/choi-dua-thuyen", "gv");
      await page.getByRole("textbox").last().focus();
      await page.keyboard.type("Lớp mình thử rồi, các em thích lắm.");
      await press(page.getByRole("button", { name: /Gửi/ }).last());
      await expect(page.getByText("Lớp mình thử rồi, các em thích lắm.").first()).toBeVisible();
      await noSideScroll(page);
    },
  ],
  [
    "5. Soạn kế hoạch bài dạy",
    async (page) => {
      await open(page, "/cho/ke-hoach-bai-day-thcs/mo", "gv");
      await page.getByRole("combobox", { name: "Môn" }).selectOption({ index: 1 });
      await press(page.getByRole("radio", { name: "8" }), "Space");
      await page.getByRole("combobox", { name: "Bộ sách" }).selectOption({ index: 1 });
      await page.getByRole("textbox", { name: "Tên bài" }).fill("Hằng đẳng thức đáng nhớ");
      await press(page.getByRole("button", { name: "Soạn kế hoạch bài dạy" }));
      await expect(page.getByText("KẾ HOẠCH BÀI DẠY")).toBeVisible({ timeout: 20_000 });
      await noSideScroll(page);
    },
  ],
  [
    "6. Làm thí nghiệm",
    async (page) => {
      await open(page, "/cong-cu?phan=tn");
      await press(page.getByRole("link", { name: "Buông tay ra thì vật sẽ thế nào?" }));
      await expect(page).toHaveURL(/phong-thi-nghiem-luc\/mo\?tn=mat-nghieng/);
      await noSideScroll(page);
      await press(page.getByRole("link", { name: "Quay lại" }));
      await expect(page).toHaveURL(/cong-cu\?phan=tn/);
    },
  ],
  [
    "7. Làm phim ngắn",
    async (page) => {
      // Mỗi tuần một phim: xóa phim của lần chạy trước. Cần `pnpm worker`.
      await sql(
        `delete from video_jobs where user_id in (select id from users where email like '%@example.com')`,
      );
      await open(page, "/cho/lam-phim-ngan/mo", "gv");
      await page.getByRole("textbox", { name: "Tên phim" }).fill("Vòng đi của giọt nước");
      await page
        .getByRole("textbox", { name: /Phim nói về điều gì/ })
        .fill("Giọt nước đi từ mây xuống núi, ra sông rồi về biển.");
      await press(page.getByRole("radio").first(), "Space");
      await press(page.getByRole("button", { name: "Làm phim" }));
      await expect(page.getByRole("heading", { name: "Xem phân cảnh trước nhé" })).toBeVisible();
      await press(page.getByRole("button", { name: "Đồng ý, làm tiếp" }));
      await expect(page.getByRole("heading", { name: "Phim đã xong" })).toBeVisible();
      await noSideScroll(page);
    },
  ],
];

const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
let failed = 0;
for (const width of [360, 1280]) {
  for (const [name, run] of flows.filter(([one]) => one.startsWith(process.argv[2] ?? ""))) {
    const context = await browser.newContext({
      viewport: { width, height: width === 360 ? 740 : 800 },
      reducedMotion: "reduce",
    });
    context.setDefaultTimeout(45_000);
    try {
      await run(await context.newPage());
      console.info(`đạt   ${width}px ${name}`);
    } catch (error) {
      failed += 1;
      console.info(`HỎNG  ${width}px ${name}\n${String(error).split("\n").slice(0, 8).join("\n")}`);
    }
    await context.close();
  }
}
await browser.close();
await db.$client.end();
process.exitCode = failed ? 1 : 0;
