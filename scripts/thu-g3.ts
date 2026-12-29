/**
 * Đi từng điều kiện "Xong khi" của G3 trên trang đang chạy.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`, và KHÔNG chạy sẵn worker.
 * Chạy: `pnpm verify:g3`. Script tự bật worker, tạo mục tạm rồi xóa.
 */
import type { ChildProcess } from "node:child_process";
import process from "node:process";
import { type Browser, chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";
import { emails, htmlGame, PNG, removeTestItems, startWorker } from "./lib/nhom.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const data = process.env.DATA_DIR || ".data";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 2 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const open = (page: Page, path: string, role = "khach") =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);

const PREFIX = "[Mẫu] Thử G3";
const TITLE = `${PREFIX} đố vui`;
const SLUG = "mau-thu-g3-do-vui";

let failed = 0;
let worker: ChildProcess | undefined;
let browser: Browser | undefined;

async function newPage() {
  const context = await (browser as Browser).newContext({ viewport: { width: 1280, height: 800 } });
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

/** Gọi thẳng API bằng phiên của trang, không qua biểu mẫu. */
const api = async (page: Page, method: "POST" | "PATCH", path: string, body?: unknown) => {
  const response = await page.request.fetch(`${APP}${path}`, {
    method,
    headers: { origin: APP },
    data: body ?? {},
  });
  return { status: response.status(), body: await response.json().catch(() => null) };
};

const stored = async () =>
  (
    await sql<{ id: string; status: string; version: number; slug: string }>(
      "select id, status, version, slug from items where title = $1",
      [TITLE],
    )
  )[0];
const mailsAbout = (title: string) => emails(data).filter((mail) => mail.includes(title)).length;

try {
  await removeTestItems(sql, PREFIX);
  browser = await chromium.launch();
  const team = await newPage();
  const guest = await newPage();

  await check("FR-TK-01: đăng nhập thử từ trang đăng nhập, rồi đăng xuất", async () => {
    await open(team, "/dang-nhap");
    await team.getByRole("checkbox", { name: /Tôi đồng ý/ }).check();
    await team.getByRole("button", { name: "Đăng nhập thử bằng tài khoản mẫu" }).click();
    await expect(team).toHaveURL(/\/nhom$/);
    const signOut = await api(team, "POST", "/api/auth/sign-out");
    expect(signOut.status).toBe(200);
    expect((await team.goto(`${APP}/nhom`))?.status()).toBe(200);
    await expect(team.getByRole("heading", { name: "Không tìm thấy trang này" })).toBeVisible();
  });

  const earlier = mailsAbout(TITLE);

  await check("FR-ND-01 FR-ND-02: tạo một game từ đầu tới lúc đăng bằng biểu mẫu", async () => {
    worker = await startWorker();
    await open(team, "/nhom/muc/moi", "nhom");
    await team.getByRole("button", { name: "Đăng", exact: true }).click();
    await expect(team.getByText("Chưa đăng được, còn thiếu:")).toBeVisible();

    await team.getByRole("textbox", { name: "Tên", exact: true }).fill(TITLE);
    await team.getByRole("textbox", { name: "Mô tả ngắn" }).fill("Game thử của G3");
    await team.getByRole("checkbox", { name: "THCS" }).check();
    await team.getByRole("checkbox", { name: "Toán" }).check();
    await team.getByRole("checkbox", { name: "Ôn tập" }).check();
    await team
      .getByRole("group", { name: /do AI tạo/ })
      .getByRole("radio", { name: "Không" })
      .check();
    await team
      .getByRole("group", { name: /gọi AI/ })
      .getByRole("radio", { name: "Không" })
      .check();

    await team.locator('input[aria-label="Ảnh minh họa"]').setInputFiles({
      name: "gia.png",
      mimeType: "image/png",
      buffer: Buffer.from("<svg></svg>"),
    });
    await expect(team.getByText("Ảnh phải là JPG, PNG hoặc WebP.")).toBeVisible();
    await team.locator('input[aria-label="Ảnh minh họa"]').setInputFiles(PNG);
    await expect(team.getByRole("button", { name: "Bỏ ảnh 1" })).toBeVisible();
    await team.locator('input[aria-label="File ứng dụng"]').setInputFiles(htmlGame("Game thử G3"));
    await expect(team.getByText("Đang dùng:")).toBeVisible();

    await team.getByRole("checkbox", { name: /Tôi xác nhận/ }).check();
    await team.getByRole("combobox", { name: "Người đã xem lại" }).selectOption({ index: 2 });
    await team.getByRole("button", { name: "Đăng", exact: true }).click();
    await expect(team).toHaveURL(/\/nhom\/muc$/);
    await expect(team.getByRole("link", { name: TITLE })).toBeVisible();
    expect((await stored())?.slug).toBe(SLUG);
  });

  await check("khách thấy mục mới có ảnh, mở và chơi được", async () => {
    await open(guest, "/cho?q=thu g3 do vui");
    const card = guest.locator(".the", { hasText: TITLE });
    await expect(card).toBeVisible();
    await expect
      .poll(() => card.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await open(guest, `/cho/${SLUG}/mo`);
    await expect(guest.frameLocator("iframe").getByText("Game thử G3")).toBeVisible();
  });

  await check("BR-03: người xem lại nhận email qua worker", async () => {
    await expect.poll(() => mailsAbout(TITLE), { timeout: 20_000 }).toBe(earlier + 1);
  });

  await check(
    "gọi thẳng API thiếu người xem hoặc thiếu xác nhận quyền thì bị từ chối",
    async () => {
      const item = await stored();
      await api(team, "POST", `/api/team/items/${item?.id}/hide`);
      const version = (await stored())?.version;
      for (const body of [
        { version, reviewer: "", rights: true },
        { version, reviewer: "[Mẫu] Bình", rights: false },
        { version, reviewer: "[Mẫu] An", rights: true },
      ]) {
        const refused = await api(team, "POST", `/api/team/items/${item?.id}/publish`, body);
        expect(refused.status).toBe(422);
        expect(refused.body.code).toBe("INCOMPLETE");
      }
      expect((await api(guest, "POST", `/api/team/items/${item?.id}/hide`)).status).toBe(404);
      expect((await stored())?.status).toBe("hidden");
    },
  );

  await check("tắt worker, đăng, bật lại thì email vẫn được gửi", async () => {
    worker?.kill();
    worker = undefined;
    const before = mailsAbout(TITLE);
    const item = await stored();
    const live = await api(team, "POST", `/api/team/items/${item?.id}/publish`, {
      version: item?.version,
      reviewer: "[Mẫu] Bình",
      rights: true,
    });
    expect(live.status).toBe(200);
    await new Promise((done) => setTimeout(done, 3000));
    expect(mailsAbout(TITLE)).toBe(before);
    worker = await startWorker();
    await expect.poll(() => mailsAbout(TITLE), { timeout: 20_000 }).toBe(before + 1);
  });

  await check("ẩn mục thì lần tải kế tiếp ở trình duyệt khác không còn thấy", async () => {
    await open(guest, "/cho?q=thu g3 do vui");
    await expect(guest.locator(".the", { hasText: TITLE })).toBeVisible();
    await open(team, `/nhom/muc/${SLUG}`, "nhom");
    await team.getByRole("button", { name: "Ẩn khỏi trang" }).click();
    await expect(team).toHaveURL(/\/nhom\/muc$/);
    await guest.reload();
    await expect(guest.locator(".the", { hasText: TITLE })).toHaveCount(0);
    expect((await guest.goto(`${APP}/cho/${SLUG}`))?.status()).toBe(404);
  });

  await check("link 'Tôi chưa xem mục này' trong email: bấm nút mới ẩn", async () => {
    const item = await stored();
    const before = emails(data);
    await api(team, "POST", `/api/team/items/${item?.id}/publish`, {
      version: item?.version,
      reviewer: "[Mẫu] Bình",
      rights: true,
    });
    const fresh = () => emails(data).find((mail) => !before.includes(mail)) ?? "";
    await expect.poll(fresh, { timeout: 20_000 }).toContain("/xem-lai/");
    const link = fresh().match(/\S+\/xem-lai\/\S+/)?.[0] ?? "";
    await guest.goto(link);
    expect((await stored())?.status).toBe("published");
    await guest.getByRole("button", { name: "Tôi chưa xem mục này" }).click();
    await expect(guest.getByRole("heading", { name: "Đã ẩn mục" })).toBeVisible();
    expect((await stored())?.status).toBe("hidden");
  });

  await check("xóa email khỏi members thì yêu cầu kế tiếp mất quyền ngay", async () => {
    await open(team, "/nhom/muc", "nhom");
    await expect(team.getByRole("heading", { name: "Game và ứng dụng" })).toBeVisible();
    const [gone] = await sql<{ email: string; name: string }>(
      "delete from members where email = 'thanhvien1@example.com' returning email, name",
    );
    try {
      await team.reload();
      await expect(team.getByRole("heading", { name: "Không tìm thấy trang này" })).toBeVisible();
      const item = await stored();
      expect((await api(team, "POST", `/api/team/items/${item?.id}/hide`)).status).toBe(404);
    } finally {
      await sql("insert into members (email, name) values ($1, $2)", [gone?.email, gone?.name]);
    }
  });
} finally {
  worker?.kill();
  await removeTestItems(sql, PREFIX);
  await browser?.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;
