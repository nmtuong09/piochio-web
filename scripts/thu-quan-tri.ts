/**
 * Khu Quản trị trên trang đang chạy: ai vào được, có đủ số liệu, vừa màn 360px.
 * Cần `pnpm db:seed`, `pnpm dev`. Chạy: `pnpm verify:quan-tri`.
 */
import process from "node:process";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium, expect, type Page } from "@playwright/test";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const PAGES = ["/nhom/quan-tri", "/nhom/tai-khoan", "/nhom/tinh-nang"];
const browser = await chromium.launch();
let failed = 0;

async function check(name: string, width: number, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  context.setDefaultTimeout(30_000);
  try {
    await run(await context.newPage());
    console.info(`đạt   ${name}`);
  } catch (error) {
    failed += 1;
    console.info(`HỎNG  ${name}\n${String(error).split("\n").slice(0, 10).join("\n")}`);
  }
  await context.close();
}
const open = (page: Page, path: string, role: string) =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);

for (const role of ["khach", "gv", "nhom"]) {
  await check(`${role} không vào được khu Quản trị, không thấy email ai`, 1280, async (page) => {
    for (const path of PAGES) {
      await open(page, path, role);
      await expect(page.getByText("Không tìm thấy trang này").first()).toBeVisible();
      expect(await page.content()).not.toMatch(/thay\.minh@example\.com|thanhvien\d@example/);
    }
    if (role === "nhom") {
      await open(page, "/nhom", role);
      await expect(page.getByRole("link", { name: "Tài khoản", exact: true })).toHaveCount(0);
    }
  });
}
for (const width of [360, 1280]) {
  await check(`quản trị viên xem và tìm được tài khoản, ${width}px`, width, async (page) => {
    // Giáo viên đăng nhập một lần để chắc chắn có tài khoản.
    await open(page, "/", "gv");
    await open(page, "/nhom/quan-tri", "quantri");
    await expect(page.getByRole("heading", { name: "Tổng quan", level: 1 })).toBeVisible();
    await expect(page.getByText("Tiền AI", { exact: true })).toBeVisible();
    await page.screenshot({ path: `.data/quan-tri-${width}.png`, fullPage: true });
    await page.getByRole("link", { name: "Xem tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Tài khoản", level: 1 })).toBeVisible();
    await page.getByLabel("Tìm theo tên hoặc email").fill("co hanh");
    await expect(page.getByText("co.hanh@example.com")).toBeVisible();
    await expect(page.getByRole("status").first()).toContainText("1 trên");
    expect(page.url()).not.toContain("hanh");
    await page.getByLabel("Tìm theo tên hoặc email").fill("");
    await page.screenshot({ path: `.data/tai-khoan-${width}.png`, fullPage: true });
    await page.getByRole("link", { name: "Tính năng", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Tính năng hệ thống" })).toBeVisible();
    await page.screenshot({ path: `.data/tinh-nang-${width}.png`, fullPage: true });
    for (const path of PAGES) {
      await page.goto(APP + path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(extra).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((one) => one.id)).toEqual([]);
    }
  });
}
await browser.close();
process.exit(failed ? 1 : 0);
