/**
 * Đi từng điều kiện "Xong khi" của G2 trên trang đang chạy.
 * Cần `pnpm db:seed`, `pnpm apps:up` và `pnpm dev`. Chạy: `pnpm verify:g2`.
 * Script tạo vài mục tạm trong database rồi xóa, và trả lại trạng thái cũ.
 */
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, rmSync } from "node:fs";
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb, localFileStore } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const APPS = process.env.APPS_ORIGIN ?? "http://127.0.0.1:4000";
const data = process.env.DATA_DIR || ".data";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 2 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const open = (page: Page, path: string, role = "khach") =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);

// Ứng dụng cố đọc cookie, đọc trang cha, gọi API và dùng localStorage, rồi ghi kết quả ra màn hình.
const HOSTILE = `<!doctype html><html lang="vi"><head><meta charset="utf-8"></head><body><pre id="kq">chờ</pre>
<script>
(async () => {
  const thu = async (ten, lam) => {
    try { const v = await lam(); return ten + ": LỌT " + String(v).slice(0, 40); }
    catch { return ten + ": chặn"; }
  };
  const dong = [
    await thu("cookie", () => { const c = document.cookie; if (c) return c; throw 0; }),
    await thu("cha", () => { if (parent === window) throw 0; return parent.document.title; }),
    await thu("api", async () => (await fetch(${JSON.stringify(APP)} + "/api/items/x/use", { method: "POST" })).status),
    await thu("app-host", async () => (await fetch(${JSON.stringify(APPS)} + "/healthz")).status),
  ];
  localStorage.setItem("diem", "7");
  dong.push("bo-nho: " + localStorage.getItem("diem"));
  document.getElementById("kq").textContent = dong.join("\\n");
})();
</script></body></html>`;

async function addTempApp(status: "published" | "draft") {
  const bytes = Buffer.from(HOSTILE);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const key = `tam/${randomUUID()}.html`;
  await localFileStore(`${data}/files`).put(key, bytes);
  const [file] = await sql<{ id: string }>(
    `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256)
     values ($1, 'app_html', 'thu.html', 'text/html', $2, $3) returning id`,
    [key, bytes.byteLength, sha256],
  );
  const slug = `thu-an-toan-${status}`;
  const [item] = await sql<{ id: string }>(
    `insert into items (slug, type, app_group, title, summary, launch_kind, file_id, status, published_at)
     values ($1, 'app', 'game', $2, 'Ứng dụng thử', 'file', $3, $4, now()) returning id`,
    [slug, `[Mẫu] Thử an toàn ${status}`, file?.id, status],
  );
  return { slug, id: item?.id ?? "", fileId: file?.id ?? "", key };
}

const BLOCKED = "cookie: chặn\ncha: chặn\napi: chặn\napp-host: chặn\nbo-nho: 7";

const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const temps: Awaited<ReturnType<typeof addTempApp>>[] = [];
let failed = 0;

async function check(name: string, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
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

const useCount = async (slug: string) =>
  (await sql<{ use_count: number }>("select use_count from items where slug = $1", [slug]))[0]
    ?.use_count ?? 0;
const BOAT = "dua-thuyen-hang-dang-thuc";

try {
  await check('gõ "hang dang thuc" ra mục Hằng đẳng thức', async (page) => {
    await open(page, "/cho?q=hang dang thuc");
    await expect(page.getByRole("heading", { name: /hằng đẳng thức/i })).toBeVisible();
  });

  await check("bấm một mục 3 lần trong ngày tính 1", async (page) => {
    const before = await useCount(BOAT);
    for (let i = 0; i < 3; i++) {
      await open(page, `/cho/${BOAT}`);
      const counted = page.waitForResponse((r) => r.url().endsWith("/use"));
      await page.getByRole("link", { name: "Chơi ngay" }).first().click();
      expect((await counted).status()).toBe(200);
    }
    expect((await useCount(BOAT)) - before).toBe(1);
  });

  await check("Đua thuyền chơi hết được bằng bàn phím", async (page) => {
    await open(page, `/cho/${BOAT}/mo`);
    const game = page.frameLocator("iframe");
    const again = game.getByRole("button", { name: "Chơi lại" });
    const next = game.getByRole("button", { name: "Tiếp" });
    const answer = game.locator("#bang button:not([disabled])").first();
    for (let step = 0; step < 40 && !(await again.isVisible()); step++) {
      const button = (await next.isVisible()) ? next : answer;
      await button.press("Enter");
    }
    await expect(again).toBeVisible();
  });

  await check("ứng dụng thử không đọc được cookie, trang cha, không gọi được API", async (page) => {
    const temp = await addTempApp("published");
    temps.push(temp);
    await open(page, `/cho/${temp.slug}/mo`, "gv");
    await expect(page.frameLocator("iframe").locator("#kq")).toHaveText(BLOCKED, {
      useInnerText: true,
    });
    // Mở thẳng link của app-host: header CSP sandbox vẫn giữ kín.
    await page.goto(`${APPS}/app/${temp.id}`);
    await expect(page.locator("#kq")).toHaveText(BLOCKED, { useInnerText: true });
  });

  await check("bản nháp: khách không mở được, thành viên xem bằng link ký tên", async (page) => {
    const temp = await addTempApp("draft");
    temps.push(temp);
    expect((await page.request.get(`${APPS}/app/${temp.id}`)).status()).toBe(404);
    await open(page, `/cho/${temp.slug}/mo`);
    await expect(page.locator("iframe")).toHaveCount(0);
    await open(page, `/cho/${temp.slug}/mo`, "nhom");
    await expect(page.locator("iframe")).toHaveAttribute("src", /\/preview\//);
    await expect(page.frameLocator("iframe").locator("#kq")).toContainText("bo-nho: 7");
  });

  await check("tải học liệu ra file có tên dễ đọc", async (page) => {
    await open(page, "/cho/phieu-on-toan-8-chuong-1");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Tải về" }).first().click();
    expect((await download).suggestedFilename()).toMatch(/^\[Mẫu\] .+\.docx$/);
  });

  await check("báo cho nhóm khi chưa đăng nhập: có email trong outbox", async (page) => {
    const mails = () => {
      try {
        return readdirSync(`${data}/outbox`).length;
      } catch {
        return 0;
      }
    };
    const before = mails();
    await open(page, `/cho/${BOAT}/mo`);
    await page.getByRole("button", { name: "Báo cho nhóm" }).click();
    await expect(page.getByText("Nhóm đã nhận được. Cảm ơn thầy cô.")).toBeVisible();
    expect(mails()).toBe(before + 1);
  });

  await check("mục đã ẩn và bản nháp không lộ", async (page) => {
    await open(page, "/cho/xep-hinh-cu");
    await expect(page.getByRole("heading", { name: "Mục này không còn trên chợ" })).toBeVisible();
    await open(page, "/cho/do-vui-hoa-qua");
    await expect(page.getByText(/Đố vui hoa quả/)).toHaveCount(0);
  });

  await check("ẩn hết mục thí nghiệm thì Phòng thí nghiệm biến mất", async (page) => {
    const hidden = await sql<{ id: string }>(
      "update items set status = 'hidden' where app_group = 'lab' and status = 'published' returning id",
    );
    try {
      for (const path of ["/cong-cu", "/"]) {
        await open(page, path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(
          page.locator("main").getByText("Phòng thí nghiệm", { exact: true }),
        ).toHaveCount(0);
      }
    } finally {
      await sql("update items set status = 'published' where id = any($1)", [
        hidden.map((h) => h.id),
      ]);
    }
  });
} finally {
  for (const temp of temps) {
    await sql("delete from items where id = $1", [temp.id]);
    await sql("delete from files where id = $1", [temp.fileId]);
    rmSync(`${data}/files/${temp.key}`, { force: true });
  }
  await db.$client.end();
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
