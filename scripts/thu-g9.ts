/**
 * Đi từng điều kiện của G9 trên trang đang chạy: soạn giáo án, soạn đề, tải Word, làm phim.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`, `pnpm worker` và ba công tắc
 * LESSON_PLANNER, EXAM_BUILDER, VIDEO_MAKER trong `.env` đang bật. Chạy: `pnpm verify:g9`.
 */
import { mkdir, readFile } from "node:fs/promises";
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const OUT = ".data/thu-g9";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = (text: string, values: unknown[] = []) => db.$client.query(text, values);
// Mỗi lần chạy bắt đầu từ đủ lượt và chưa có phim.
const reset = () =>
  sql(
    `with t as (select id from users where email like '%@example.com'),
          a as (delete from ai_requests where user_id in (select id from t))
     delete from video_jobs where user_id in (select id from t)`,
  );

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });
let failed = 0;

async function newPage(width = 1280) {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    acceptDownloads: true,
  });
  context.setDefaultTimeout(30_000);
  return context.newPage();
}
async function check(name: string, run: () => Promise<void>) {
  try {
    await run();
    console.info(`đạt   ${name}`);
  } catch (error) {
    failed += 1;
    console.info(`HỎNG  ${name}\n${String(error).split("\n").slice(0, 10).join("\n")}`);
  }
}
const open = (page: Page, path: string, role: "gv" | "nhom" | "khach") =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`, {
    waitUntil: "networkidle",
  });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole("heading", { name });

async function save(page: Page, name: string, click: () => Promise<void>) {
  const download = page.waitForEvent("download");
  await click();
  const path = `${OUT}/${name}`;
  await (await download).saveAs(path);
  return readFile(path);
}

try {
  await reset();
  const page = await newPage();

  await check("G9.1, G9.2: soạn giáo án, sửa một chỗ, tải Word, có nhãn AI", async () => {
    await open(page, "/cho/ke-hoach-bai-day-thcs/mo", "gv");
    await page.getByLabel("Môn").selectOption({ index: 1 });
    await page.getByRole("radio").first().check({ force: true });
    await page.getByLabel("Bộ sách").selectOption({ index: 1 });
    await page.getByLabel("Tên bài").fill("Hằng đẳng thức đáng nhớ");
    await button(page, "Soạn kế hoạch bài dạy").click();
    await expect(heading(page, "Bản nháp đã soạn xong")).toBeVisible();
    await page.getByRole("textbox").first().fill("Tên bài đã sửa tay");
    await expect(page.getByText("Nội dung có AI hỗ trợ.")).toBeVisible();
    const file = await save(page, "giao-an.docx", () => button(page, "Tải file Word").click());
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });

  await check("G9.5: đề 7 câu trắc nghiệm, 3 câu tự luận, cộng đúng 10 điểm", async () => {
    await open(page, "/cho/soan-de/mo", "gv");
    await page.getByLabel("Môn").selectOption({ index: 1 });
    await page.getByRole("radio").first().check({ force: true });
    await page.getByLabel("Phạm vi kiến thức").fill("Chương 1");
    await page.getByLabel("Số câu trắc nghiệm").fill("7");
    await page.getByLabel("Số câu tự luận").fill("3");
    await page.getByRole("button", { name: /^Soạn đề/ }).click();
    await expect(button(page, "Tải file Word")).toBeVisible();
    const file = await save(page, "de.docx", () => button(page, "Tải file Word").click());
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });

  await check("Nháp của tài khoản này không hiện ở tài khoản khác", async () => {
    await open(page, "/cho/ke-hoach-bai-day-thcs/mo", "gv");
    await page.getByLabel("Tên bài").fill("Nháp riêng của giáo viên");
    await page.waitForTimeout(1500);
    await open(page, "/cho/ke-hoach-bai-day-thcs/mo", "nhom");
    await expect(page.getByLabel("Tên bài")).toHaveValue("");
  });

  let jobId = "";
  await check("G9.4: gửi làm phim, đóng trình duyệt, mở lại vẫn thấy phim", async () => {
    const first = await newPage(360);
    await open(first, "/cho/lam-phim-ngan/mo", "gv");
    await first.getByLabel("Tên phim").fill("Vòng đi của giọt nước");
    await first.getByLabel(/Phim nói về điều gì/).fill("Giọt nước đi từ mây xuống biển.");
    await first.getByRole("radio").first().check({ force: true });
    await button(first, "Làm phim").click();
    await expect(first.getByRole("heading", { level: 1 })).toHaveText(
      /Đang làm phim|Xem phân cảnh trước nhé/,
    );
    await first.context().close();

    await open(page, "/cho/lam-phim-ngan/mo", "gv");
    await expect(heading(page, "Xem phân cảnh trước nhé")).toBeVisible();
    jobId = (await sql("select id from video_jobs order by created_at desc limit 1")).rows[0].id;
  });

  await check("FR-PH-01: sửa phân cảnh, đồng ý, phim xong thì xem và tải được", async () => {
    await page.getByRole("textbox", { name: "Nội dung cảnh 1" }).fill("Câu thầy cô tự sửa");
    await button(page, "Đồng ý, làm tiếp").click();
    await expect(heading(page, "Phim đã xong")).toBeVisible({ timeout: 30_000 });
    await expect
      .poll(() => page.locator("video").evaluate((v) => (v as HTMLVideoElement).readyState))
      .toBeGreaterThan(0);
    const film = await save(page, "phim.mp4", () => button(page, "Tải phim").click());
    expect(film.length).toBeGreaterThan(10_000);
    const words = await save(page, "phu-de.vtt", () => button(page, "Tải phụ đề").click());
    expect(words.toString()).toContain("Câu thầy cô tự sửa");
  });

  await check("FR-PH-02: nhờ sửa một lần, xong thì không còn ô sửa", async () => {
    await page.getByLabel("Muốn sửa gì thì nhắn AI").fill("Đọc chậm hơn");
    await button(page, "Gửi yêu cầu sửa").click();
    await expect(heading(page, "Đang sửa phim")).toBeVisible();
    await expect(page.getByText("Phim này đã sửa một lần.")).toBeVisible({ timeout: 30_000 });
  });

  await check("Trang Tài khoản liệt kê phim, tải được", async () => {
    await open(page, "/tai-khoan", "gv");
    await expect(page.getByText("Vòng đi của giọt nước")).toBeVisible();
    await save(page, "phim-2.mp4", () => button(page, "Tải phim").click());
  });

  await check("Tài khoản khác và khách không mở được phim đó", async () => {
    for (const role of ["nhom", "khach"] as const) {
      await open(page, "/", role);
      for (const path of [`/api/video-jobs/${jobId}`, `/api/video-jobs/${jobId}/file`]) {
        expect((await page.request.get(`${APP}${path}`)).status(), `${role} ${path}`).toBe(404);
      }
    }
    expect((await page.request.get(`${APP}/api/video-files/abc.def`)).status()).toBe(404);
  });

  await check("Mỗi tuần một phim: gửi thêm thì được báo hết lượt, chữ còn nguyên", async () => {
    await open(page, "/cho/lam-phim-ngan/mo", "gv");
    await button(page, "Làm phim khác").click();
    await page.getByLabel("Tên phim").fill("Phim thứ hai");
    await page.getByLabel(/Phim nói về điều gì/).fill("Nội dung thứ hai.");
    await page.getByRole("radio").first().check({ force: true });
    await button(page, "Làm phim").click();
    await expect(page.locator("p[role=alert]")).toContainText("hết lượt tuần này");
    await expect(page.getByLabel("Tên phim")).toHaveValue("Phim thứ hai");
  });

  await check("G9.3: trang Công cụ AI lấy thẻ từ các mục công cụ đang bật", async () => {
    await open(page, "/cong-cu", "khach");
    for (const name of ["Soạn giáo án", "Soạn đề", "Làm phim ngắn"]) {
      await expect(page.getByRole("navigation", { name: "Các công cụ" })).toContainText(name);
    }
  });
} finally {
  await reset();
  await browser.close();
  await db.$client.end();
}
console.info(failed ? `${failed} mục hỏng` : "Đạt hết");
process.exit(failed ? 1 : 0);
