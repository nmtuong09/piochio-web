/**
 * Bài của tôi, tự soạn, trộn mã đề, mầm non, yêu thích, câu lệnh mẫu trên trang đang chạy, ở 360px và 1280px.
 * Cần `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`. Chạy: `pnpm verify:bai`.
 */
import process from "node:process";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium, expect, type Page } from "@playwright/test";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const browser = await chromium.launch();
let failed = 0;

async function check(name: string, width: number, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  context.setDefaultTimeout(30_000);
  const page = await context.newPage();
  try {
    await run(page);
    console.info(`đạt   ${name}`);
  } catch (error) {
    failed += 1;
    await page.screenshot({ path: `.data/bai-loi-${width}.png`, fullPage: true });
    console.info(`HỎNG  ${name}\n${String(error).split("\n").slice(0, 12).join("\n")}`);
  }
  await context.close();
}
const open = (page: Page, path: string, role: string) =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);
const fits = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
const accessible = async (page: Page) => {
  const found = await new AxeBuilder({ page }).include("main").analyze();
  const bad = found.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
  expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
/** Bấm nút tải rồi đọc tên file trình duyệt nhận được. */
async function downloaded(page: Page, button: string) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: button }).click(),
  ]);
  return file.suggestedFilename();
}
async function choose(page: Page) {
  await page.getByLabel("Môn").selectOption("toan");
  // Rời ô trước: lời báo lỗi biến mất làm các ô dưới nhích lên, cú bấm ngay đó dễ trượt.
  await page.getByLabel("Môn").blur();
  await page.locator('label:has(input[name="lop"][value="8"])').click();
  await expect(page.locator('input[name="lop"][value="8"]')).toBeChecked();
}
const fill = (page: Page, label: string, text: string) =>
  page.getByRole("textbox", { name: label, exact: true }).first().fill(text);

for (const width of [360, 1280]) {
  const mark = `[Mẫu] thử ${width}-${Date.now()}`;
  await check(
    `tự soạn đề, lưu, mở lại, trộn mã, nhân bản, xóa, ${width}px`,
    width,
    async (page) => {
      await open(page, "/cho/soan-de/mo", "gv");
      // Nháp cũ của lần chạy trước không được lẫn vào.
      await page.getByRole("button", { name: "Xóa nháp" }).click();
      await choose(page);
      await page.getByLabel("Phạm vi kiến thức").fill(mark);
      await page.getByLabel("Số câu trắc nghiệm").fill("2");
      await page.getByLabel("Số câu tự luận").fill("1");
      await fits(page);
      await page.getByRole("button", { name: "Tự soạn, không tốn lượt" }).click();
      await expect(page.getByRole("heading", { name: "Tự soạn" })).toBeVisible();
      await expect(page.getByText("AI hỗ trợ")).toHaveCount(0);
      for (const n of [1, 2]) {
        await fill(page, `Câu ${n}`, `Câu hỏi ${n}`);
        for (const letter of "ABCD")
          await fill(page, `Câu ${n}, đáp án ${letter}`, `${letter}${n}`);
      }
      await fill(page, "Câu 3", "Tự luận một");
      await page.getByRole("button", { name: "Thêm câu trắc nghiệm" }).click();
      await page.getByRole("button", { name: "Xóa câu 3" }).click();
      await expect(page.getByRole("textbox", { name: "Câu 3", exact: true })).toHaveText(
        "Tự luận một",
      );
      await fits(page);
      await accessible(page);
      await page.screenshot({ path: `.data/tu-soan-${width}.png`, fullPage: true });
      await page.getByRole("button", { name: "Lưu vào Bài của tôi" }).click();
      await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
      await expect(page).toHaveURL(/\?bai=/);
      const address = page.url();

      await page.reload();
      await expect(page.getByRole("heading", { name: "Bài đã lưu" })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Câu 1", exact: true })).toHaveText(
        "Câu hỏi 1",
      );
      await expect(page.getByRole("button", { name: /Soạn lại/ })).toHaveCount(0);
      await fill(page, "Câu 1", "Câu hỏi 1 đã sửa");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
      expect(page.url()).toBe(address);
      expect(await downloaded(page, "Tải file Word")).toMatch(/\.docx$/);
      expect(await downloaded(page, "Tải bộ mã đề")).toContain("4 mã");

      // Người khác mở đúng địa chỉ đó thì không thấy.
      const other = await browser.newPage();
      await open(other, new URL(address).pathname + new URL(address).search, "nhom");
      await expect(other.getByText("Không tìm thấy trang này").first()).toBeVisible();
      expect(await other.content()).not.toContain("Câu hỏi 1 đã sửa");
      await other.close();

      await page.getByRole("link", { name: "Xem Bài của tôi" }).click();
      await expect(page.getByRole("heading", { name: "Bài của tôi", level: 1 })).toBeVisible();
      const title = `ĐỀ KIỂM TRA 15 PHÚT: ${mark}`;
      await page.getByRole("button", { name: `Nhân bản ${title}`, exact: true }).click();
      await expect(page.getByText(`${title} (bản sao)`)).toBeVisible();
      await fits(page);
      await accessible(page);
      await page.screenshot({ path: `.data/bai-cua-toi-${width}.png`, fullPage: true });
      for (const name of [`${title} (bản sao)`, title]) {
        await page.getByRole("button", { name: `Xóa ${name}`, exact: true }).click();
        await page.getByRole("button", { name: "Xóa bài" }).click();
        await expect(page.getByRole("button", { name: `Xóa ${name}`, exact: true })).toHaveCount(0);
      }
    },
  );

  await check(`tự soạn giáo án, lưu, mở lại, xóa, ${width}px`, width, async (page) => {
    await open(page, "/cho/ke-hoach-bai-day-thcs/mo", "gv");
    await page.getByRole("button", { name: "Xóa nháp" }).click();
    await page.getByRole("button", { name: "Tự soạn, không tốn lượt" }).click();
    // Chưa chọn môn, lớp thì ở lại biểu mẫu.
    await expect(page.getByText("Chọn môn.")).toBeVisible();
    await choose(page);
    await page.getByRole("button", { name: "Tự soạn, không tốn lượt" }).click();
    await fill(page, "Tên bài", mark);
    await fill(page, "1. Kiến thức", "Nội dung tự gõ");
    await fits(page);
    await accessible(page);
    await page.screenshot({ path: `.data/giao-an-trong-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Lưu vào Bài của tôi" }).click();
    await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
    expect(await downloaded(page, "Tải file Word")).toMatch(/\.docx$/);
    await open(page, "/bai-cua-toi", "gv");
    await expect(page.getByText(mark)).toBeVisible();
    await page.getByRole("button", { name: `Xóa ${mark}`, exact: true }).click();
    await page.getByRole("button", { name: "Xóa bài" }).click();
    await expect(page.getByText(mark, { exact: true })).toHaveCount(0);
  });
  await check(`soạn hoạt động mầm non, lưu, mở lại, xóa, ${width}px`, width, async (page) => {
    await open(page, "/soan-mam-non", "gv");
    await fill(page, "Tên hoạt động", mark);
    await fill(page, "2. Hoạt động trọng tâm", "Cô và trẻ cùng đếm");
    await fits(page);
    await accessible(page);
    await page.screenshot({ path: `.data/mam-non-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Lưu vào Bài của tôi" }).click();
    await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("textbox", { name: "2. Hoạt động trọng tâm", exact: true }),
    ).toHaveText("Cô và trẻ cùng đếm");
    expect(await downloaded(page, "Tải file Word")).toMatch(/\.docx$/);
    await open(page, "/bai-cua-toi", "gv");
    await page.getByRole("button", { name: `Xóa ${mark}`, exact: true }).click();
    await page.getByRole("button", { name: "Xóa bài" }).click();
    await expect(page.getByText(mark, { exact: true })).toHaveCount(0);
  });

  await check(`yêu thích, xem trước, câu lệnh mẫu, ${width}px`, width, async (page) => {
    await open(page, "/cho?loai=hoc-lieu", "gv");
    const links = await page
      .locator('main a[href^="/cho/"]')
      .evaluateAll((all) => [...new Set(all.map((a) => a.getAttribute("href") ?? ""))]);
    let found = "";
    for (const href of links) {
      await page.goto(`${APP}${href}`);
      if (await page.getByRole("link", { name: "Xem trước" }).count()) {
        found = href;
        break;
      }
    }
    expect(found, "cần một học liệu PDF đã đăng").not.toBe("");
    await fits(page);
    const preview = await page.getByRole("link", { name: "Xem trước" }).getAttribute("href");
    const inline = await page.request.get(`${APP}${preview}`);
    expect(inline.headers()["content-disposition"]).toMatch(/^inline;/);
    const plain = await page.request.get(`${APP}${preview?.replace("?xem=1", "")}`);
    expect(plain.headers()["content-disposition"]).toMatch(/^attachment;/);
    const title = (await page.getByRole("heading", { level: 1 }).textContent()) ?? "";
    await page.getByRole("button", { name: "Lưu vào yêu thích" }).click();
    await expect(page.getByRole("button", { name: "Đã yêu thích" })).toBeVisible();
    await open(page, "/tai-khoan", "gv");
    await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
    await fits(page);
    await page.goto(`${APP}${found}`);
    await page.getByRole("button", { name: "Đã yêu thích" }).click();
    await expect(page.getByRole("button", { name: "Lưu vào yêu thích" })).toBeVisible();

    await page.goto(`${APP}/cau-lenh`);
    await expect(page.getByRole("heading", { name: "Câu lệnh AI mẫu" })).toBeVisible();
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: /Sao chép câu lệnh Ý tưởng/ }).click();
    await expect(page.getByText("Đã sao chép")).toBeVisible();
    await fits(page);
    await accessible(page);
    await page.screenshot({ path: `.data/cau-lenh-${width}.png`, fullPage: true });
  });
}

await browser.close();
process.exit(failed ? 1 : 0);
