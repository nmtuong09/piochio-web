/**
 * Đi từng điều kiện của G10 trên trang đang chạy: bình luận, báo cáo, quyết định, chấm sao.
 * Cần `pnpm db:seed`, `pnpm dev`, `pnpm worker`. Chạy: `pnpm verify:g10`.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const OUTBOX = join(process.env.DATA_DIR ?? ".data", "outbox");
const ITEM = "dua-thuyen-hang-dang-thuc";
const POST = "choi-dua-thuyen";
const TEXT = "[Thử G10] Lớp mình chơi rất vui";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = (text: string, values: unknown[] = []) => db.$client.query(text, values);
// Mỗi lần chạy bắt đầu từ chưa có bình luận, báo cáo, đánh giá và chưa dùng mục.
const reset = async () => {
  const mine = "select id from users where email like '%@example.com'";
  for (const table of ["reports", "ratings", "item_users"]) {
    await sql(`delete from ${table} where user_id in (${mine})`);
  }
  await sql(`delete from comments where user_id in (${mine})`);
};

const browser = await chromium.launch();
let failed = 0;
const started = Date.now();

async function newPage(width = 1280) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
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
const dialog = (page: Page) => page.getByRole("dialog");
const noSideScroll = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

async function mails() {
  const names = await readdir(OUTBOX).catch(() => [] as string[]);
  const fresh: string[] = [];
  for (const name of names) {
    const path = join(OUTBOX, name);
    if ((await stat(path)).mtimeMs >= started) fresh.push(await readFile(path, "utf8"));
  }
  return fresh;
}

const report = async (page: Page, reason: string) => {
  await dialog(page).getByRole("radio", { name: reason }).check();
  await dialog(page).getByRole("button", { name: "Gửi báo cáo" }).click();
  await expect(page.getByText("Đã gửi báo cáo. Nhóm sẽ xử lý trong 48 giờ.")).toBeVisible();
};

try {
  await reset();
  const page = await newPage();
  const team = await newPage();
  const phone = await newPage(360);

  await check("FR-BL-05: khách thấy khối bình luận nhưng không gửi được", async () => {
    await open(phone, `/blog/${POST}`, "khach");
    await expect(phone.getByText("Đăng nhập để bình luận")).toBeVisible();
    await expect(phone.getByRole("textbox", { name: "Viết bình luận" })).toHaveCount(0);
    await noSideScroll(phone);
  });

  await check("FR-BL-05: link bị từ chối; gửi, sửa được; tải lại vẫn còn", async () => {
    await open(page, `/blog/${POST}`, "gv");
    const box = page.getByRole("textbox", { name: "Viết bình luận" });
    await box.fill("Xem abc.com nhé");
    await button(page, "Gửi bình luận").click();
    await expect(page.getByText("Bình luận không nhận link.")).toBeVisible();
    await box.fill(TEXT);
    await button(page, "Gửi bình luận").click();
    await expect(box).toHaveValue("");
    await button(page, "Sửa").click();
    await dialog(page).getByRole("textbox").fill(`${TEXT} (đã sửa)`);
    await dialog(page).getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText("Đã lưu")).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(`${TEXT} (đã sửa)`)).toBeVisible();
    await noSideScroll(page);
  });

  await check("BR-04: chưa dùng thì không chấm được, dùng rồi thì chấm và sửa được", async () => {
    await open(page, `/cho/${ITEM}`, "gv");
    await expect(button(page, "Viết đánh giá")).toBeDisabled();
    await page.getByRole("link", { name: "Chơi ngay" }).first().click();
    await expect
      .poll(async () => (await sql("select count(*)::int n from item_users")).rows[0].n)
      .toBeGreaterThan(0);
    await page.goto(`${APP}/cho/${ITEM}`, { waitUntil: "networkidle" });
    await button(page, "Viết đánh giá").click();
    await dialog(page).getByRole("button", { name: "4 sao" }).click();
    await dialog(page).getByRole("textbox").fill("Các em thích");
    await dialog(page).getByRole("button", { name: "Gửi đánh giá" }).click();
    await expect(page.getByRole("img", { name: "4 trên 5 sao" })).toBeVisible();
    await button(page, "Sửa đánh giá").click();
    await dialog(page).getByRole("button", { name: "5 sao" }).click();
    await dialog(page).getByRole("button", { name: "Gửi đánh giá" }).click();
    await expect(page.getByRole("img", { name: "5 trên 5 sao" })).toBeVisible();
    await expect(page.getByText("Chưa đủ đánh giá để hiện điểm.")).toBeVisible();
  });

  await check("FR-DG-01: thành viên nhóm không chấm sao được", async () => {
    await open(team, `/cho/${ITEM}`, "nhom");
    await expect(team.getByText("Thành viên nhóm không chấm sao")).toBeVisible();
    await expect(team.getByRole("button", { name: /đánh giá/ })).toHaveCount(0);
  });

  await check("FR-DG-02: báo cáo mục, email GẤP tới nhóm trong một phút", async () => {
    await open(page, `/cho/${ITEM}`, "gv");
    await button(page, "Báo cáo mục này").click();
    await report(page, "Không phù hợp với trẻ em");
    await expect
      .poll(async () => (await mails()).some((mail) => mail.includes("Subject: GẤP ")), {
        timeout: 60_000,
      })
      .toBe(true);
  });

  await check(
    "FR-QT-01: đã đọc chưa quyết định vẫn là chưa xong; giữ nguyên kèm lý do",
    async () => {
      await open(team, "/nhom/bao-cao", "nhom");
      const nav = team.getByRole("complementary", { name: "Khu của nhóm" });
      await expect(nav.getByRole("link", { name: /Báo cáo/ })).toContainText("1");
      await team.reload({ waitUntil: "networkidle" });
      await expect(nav.getByRole("link", { name: /Báo cáo/ })).toContainText("1");
      await button(team, "Giữ nguyên").click();
      await dialog(team).getByRole("button", { name: "Giữ nguyên" }).click();
      await expect(dialog(team).getByText("Ghi lý do")).toBeVisible();
      await dialog(team).getByLabel("Lý do").fill("Đã xem lại, không sao");
      await dialog(team).getByRole("button", { name: "Giữ nguyên" }).click();
      await expect(team.getByText("Đã xem lại, không sao")).toBeVisible();
      await expect(nav.getByRole("link", { name: /Báo cáo/ })).not.toContainText("1");
    },
  );

  await check("BR-12: báo cáo bình luận rồi ẩn thì người khác không còn thấy", async () => {
    await sql("delete from comments where content like '[Thử G10]%'");
    await open(page, `/blog/${POST}`, "gv");
    await page.getByRole("textbox", { name: "Viết bình luận" }).fill(TEXT);
    await button(page, "Gửi bình luận").click();
    await expect(page.getByText(TEXT)).toBeVisible();
    // Người báo là thành viên nhóm không có nút báo cáo, nên báo bằng API của giáo viên khác.
    const id = (await sql("select id from comments where content = $1", [TEXT])).rows[0].id;
    const sent = await page.request.post(`${APP}/api/reports`, {
      headers: { origin: APP },
      data: { commentId: id, reason: "Sai kiến thức", note: "" },
    });
    expect(sent.status()).toBe(200);
    await open(team, "/nhom/bao-cao", "nhom");
    await button(team, "Ẩn nội dung").click();
    await dialog(team).getByLabel("Lý do").fill("Không đúng");
    await dialog(team).getByRole("button", { name: "Ẩn nội dung" }).click();
    await expect(team.getByText("Đã ẩn.")).toBeVisible();
    await open(phone, `/blog/${POST}`, "khach");
    await expect(phone.getByText(TEXT)).toHaveCount(0);
  });

  await check("thành viên nhóm ẩn bình luận ngay dưới bài", async () => {
    await open(page, `/blog/${POST}`, "gv");
    await page.getByRole("textbox", { name: "Viết bình luận" }).fill("[Thử G10] Câu cần ẩn");
    await button(page, "Gửi bình luận").click();
    await expect(page.getByText("Câu cần ẩn")).toBeVisible();
    await open(team, `/blog/${POST}`, "nhom");
    await button(team, "Ẩn bình luận").first().click();
    await expect(team.getByText("Đã ẩn bình luận")).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("Câu cần ẩn")).toHaveCount(0);
  });

  await check("người thường và khách không vào được trang báo cáo", async () => {
    for (const role of ["gv", "khach"] as const) {
      await open(page, "/nhom/bao-cao", role);
      await expect(page.getByRole("heading", { name: "Báo cáo vi phạm" })).toHaveCount(0);
    }
  });
} finally {
  await reset();
  await browser.close();
  await db.$client.end();
}
console.info(failed ? `${failed} mục hỏng` : "Đạt hết");
process.exit(failed ? 1 : 0);
