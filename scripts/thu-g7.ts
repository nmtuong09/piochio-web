/**
 * Đi từng điều kiện "Xong khi" của G7 trên trang đang chạy.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`. Chạy: `pnpm verify:g7`.
 * Script tạo tài khoản giáo viên thử rồi xóa.
 */
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const EMAIL = "giao.vien.thu@example.com";
const BOAT = "dua-thuyen-hang-dang-thuc";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const teacherRow = async () =>
  (
    await sql<{ id: string; confirmed: boolean; terms_version: string }>(
      `select id, teacher_confirmed_at is not null as confirmed, terms_version
       from users where email = $1`,
      [EMAIL],
    )
  )[0];

const browser = await chromium.launch();
let failed = 0;

async function newPage(width = 1280, userAgent?: string) {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    ...(userAgent && { userAgent }),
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
// Đợi mạng yên để nút đã gắn xử lý rồi mới bấm.
const go = (page: Page, path: string) => page.goto(`${APP}${path}`, { waitUntil: "networkidle" });
const agree = (page: Page) => page.getByRole("checkbox", { name: /Tôi đồng ý/ });
const isTeacher = (page: Page) => page.getByRole("checkbox", { name: /18 tuổi/ });
const asTeacher = (page: Page) => page.getByRole("button", { name: "Đăng nhập thử vai giáo viên" });
const creditLink = (page: Page) => page.getByRole("link", { name: /Còn \d+ lượt AI/ });
const noSideScroll = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

try {
  await sql("delete from users where email = $1", [EMAIL]);
  const page = await newPage(360);
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));

  await check("FR-TK-01: thiếu một trong hai ô thì database không có tài khoản mới", async () => {
    await go(page, "/dang-nhap");
    await asTeacher(page).click();
    await expect(page.getByText("đánh dấu ô đồng ý điều khoản")).toBeVisible();
    await agree(page).check();
    await asTeacher(page).click();
    await expect(page.getByText("cần đánh dấu cả hai ô")).toBeVisible();
    await agree(page).uncheck();
    await isTeacher(page).check();
    await asTeacher(page).click();
    await expect(page.getByText("đánh dấu ô đồng ý điều khoản")).toBeVisible();
    expect(await teacherRow()).toBeUndefined();
    await noSideScroll(page);
  });

  let firstId = "";
  await check("FR-TK-01 FR-QT-03: đủ hai ô thì có tài khoản, quay lại đúng trang", async () => {
    await go(page, `/cho/${BOAT}`);
    await page.getByRole("banner").getByRole("link", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/dang-nhap\?quay=/);
    await agree(page).check();
    await isTeacher(page).check();
    await asTeacher(page).click();
    await expect(page).toHaveURL(new RegExp(`/cho/${BOAT}$`));
    await expect(creditLink(page)).toBeVisible();
    await expect.poll(() => logs.filter((line) => line.includes("sign_up")).length).toBe(1);
    expect(logs.join()).not.toContain(EMAIL);
    const row = await teacherRow();
    expect(row?.confirmed).toBe(true);
    firstId = row?.id ?? "";
    await noSideScroll(page);
  });

  await check("FR-TK-01: link quay lại trỏ ra ngoài thì bỏ qua", async () => {
    const guest = await newPage();
    await go(guest, `/dang-nhap?quay=${encodeURIComponent("https://example.org/x")}`);
    await agree(guest).check();
    await isTeacher(guest).check();
    await asTeacher(guest).click();
    await expect(guest).toHaveURL(`${APP}/`);
    await expect(creditLink(guest)).toBeVisible();
  });

  await check("FR-TK-01: điều khoản đổi phiên bản thì được hỏi đồng ý lại", async () => {
    await sql("update users set terms_version = 'cu' where email = $1", [EMAIL]);
    await go(page, "/cho");
    const banner = page.getByRole("region", { name: "Đồng ý lại điều khoản" });
    await banner.getByRole("button", { name: "Đồng ý" }).click();
    await expect(banner.getByRole("alert")).toBeVisible();
    await banner.getByRole("checkbox").check();
    await banner.getByRole("button", { name: "Đồng ý" }).click();
    await expect(banner).toBeHidden();
    expect((await teacherRow())?.terms_version).not.toBe("cu");
    await page.reload();
    await expect(banner).toBeHidden();
  });

  await check("BR-10: chưa xác nhận là giáo viên thì hỏi đúng ô đó khi dùng AI", async () => {
    await sql("update users set teacher_confirmed_at = null where email = $1", [EMAIL]);
    await go(page, "/cho/ke-hoach-bai-day-thcs/mo");
    await page.getByRole("combobox", { name: "Môn" }).selectOption({ index: 1 });
    await page.getByRole("radio", { name: "8" }).check();
    await page.getByRole("combobox", { name: "Bộ sách" }).selectOption({ index: 1 });
    await page.getByRole("textbox", { name: "Tên bài" }).fill("Hằng đẳng thức");
    await page.getByRole("button", { name: "Soạn kế hoạch bài dạy" }).click();
    const dialog = page.getByRole("dialog", { name: "Xác nhận để dùng AI" });
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Xác nhận" }).click();
    await expect(page.getByText("KẾ HOẠCH BÀI DẠY", { exact: true })).toBeVisible({
      timeout: 20_000,
    });
    expect((await teacherRow())?.confirmed).toBe(true);
  });

  await check(
    "FR-TK-01: mở trong Facebook, Zalo thì được hướng dẫn mở bằng trình duyệt",
    async () => {
      const zalo = await newPage(360, "Mozilla/5.0 (Linux; Android 14) Chrome/131 Zalo android/1");
      await go(zalo, "/dang-nhap");
      await expect(zalo.getByRole("heading", { name: /Mở bằng trình duyệt/ })).toBeVisible();
      await expect(zalo.getByRole("button", { name: /Google/ })).toHaveCount(0);
      // Trình duyệt trong ứng dụng thường không có `navigator.clipboard`.
      await zalo.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
      );
      await zalo.getByRole("button", { name: "Chép link trang này" }).click();
      await expect(zalo.getByText("Đã chép link")).toBeVisible();
      await noSideScroll(zalo);
    },
  );

  await check("FR-TK-01: bấm Đăng nhập khi đang ở trang đăng nhập vẫn nhớ trang cũ", async () => {
    const guest = await newPage();
    const url = `${APP}/dang-nhap?quay=${encodeURIComponent(`/cho/${BOAT}`)}`;
    await guest.goto(url, { waitUntil: "networkidle" });
    await guest.getByRole("banner").getByRole("link", { name: "Đăng nhập" }).click();
    await guest.waitForTimeout(500);
    await expect(guest).toHaveURL(url);
  });

  await check("NFR-02: tên và email rất dài không làm trang tài khoản kéo ngang", async () => {
    const long = `${"a".repeat(55)}@example.com`;
    await sql("update users set email = $1, name = $2 where id = $3", [
      long,
      "N".repeat(60),
      firstId,
    ]);
    try {
      await go(page, "/tai-khoan");
      await expect(page.getByText(long)).toBeVisible();
      await noSideScroll(page);
    } finally {
      await sql("update users set email = $1, name = 'Thử' where id = $2", [EMAIL, firstId]);
    }
  });

  await check("FR-TK-01: mất mạng lúc đăng xuất thì báo rõ là vẫn đang mở", async () => {
    await go(page, "/tai-khoan");
    await page.route("**/api/auth/sign-out", (route) => route.abort());
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page.getByText("Chưa đăng xuất được")).toBeVisible();
    await expect(page).toHaveURL(/tai-khoan/);
    await page.unroute("**/api/auth/sign-out");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(`${APP}/`);
    await expect(page.getByRole("banner").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    await go(page, "/dang-nhap");
    await asTeacher(page).click();
    await expect(creditLink(page)).toBeVisible();
  });

  await check("FR-TK-03: xóa xong thì mất dữ liệu, đăng ký lại là tài khoản mới", async () => {
    const [item] = await sql<{ id: string; use_count: number }>(
      "select id, use_count from items where slug = $1",
      [BOAT],
    );
    await sql("insert into item_users (item_id, user_id) values ($1, $2) on conflict do nothing", [
      item?.id,
      firstId,
    ]);
    await go(page, "/tai-khoan");
    await expect(page.getByText(EMAIL)).toBeVisible();
    await page.getByRole("button", { name: "Xóa tài khoản" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Xóa tài khoản" }).click();
    await expect(page).toHaveURL(`${APP}/`);
    await expect(page.getByRole("banner").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    expect(await teacherRow()).toBeUndefined();
    expect(await sql("select 1 from sessions where user_id = $1", [firstId])).toHaveLength(0);
    const [after] = await sql<{ use_count: number }>("select use_count from items where id = $1", [
      item?.id,
    ]);
    expect(after?.use_count).toBe(item?.use_count);

    await go(page, "/dang-nhap");
    await agree(page).check();
    await isTeacher(page).check();
    await asTeacher(page).click();
    await expect(creditLink(page)).toBeVisible();
    const again = await teacherRow();
    expect(again?.id).not.toBe(firstId);
    expect(await sql("select 1 from item_users where user_id = $1", [again?.id])).toHaveLength(0);
  });

  await check("FR-TK-03: thành viên nhóm không tự xóa được", async () => {
    const team = await newPage();
    await go(team, "/dev/vao?vai=nhom&to=%2Ftai-khoan");
    await expect(team.getByText("không tự xóa được")).toBeVisible();
    await expect(team.getByRole("button", { name: "Xóa tài khoản" })).toHaveCount(0);
    const answer = await team.request.delete(`${APP}/api/account`, { headers: { origin: APP } });
    expect(answer.status()).toBe(403);
  });

  await check("khách gọi API tài khoản thì bị từ chối", async () => {
    const guest = await newPage();
    const headers = { origin: APP };
    expect((await guest.request.delete(`${APP}/api/account`, { headers })).status()).toBe(401);
    const consent = await guest.request.post(`${APP}/api/account/consent`, {
      headers,
      data: { teacher: true },
    });
    expect(consent.status()).toBe(401);
  });
} finally {
  await sql("delete from users where email = $1", [EMAIL]);
  await browser.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;
