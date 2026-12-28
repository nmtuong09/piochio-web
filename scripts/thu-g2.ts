/**
 * Đi từng điều kiện "Xong khi" của G2 trên trang đang chạy.
 * Cần `pnpm db:seed`, `pnpm apps:up` và `pnpm dev`. Chạy: `pnpm verify:g2`.
 * Script tạo vài mục tạm trong database rồi xóa, và trả lại trạng thái cũ.
 */
import { createHash, randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb, localFileStore } from "../packages/adapters/src/index.ts";
import { emails, startWorker } from "./lib/nhom.ts";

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

  await check("BR-09: trình duyệt mới bấm Tải về 3 lần thật nhanh vẫn tính 1", async (page) => {
    const slug = "phieu-on-toan-8-chuong-1";
    const before = await useCount(slug);
    let answers = 0;
    page.on("response", (r) => {
      if (r.url().endsWith("/use")) answers += 1;
    });
    await open(page, `/cho/${slug}`);
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: "Tải về" })
      .first()
      .evaluate((button: HTMLElement) => {
        for (let i = 0; i < 3; i++) button.click();
      });
    await expect.poll(() => answers).toBe(3);
    expect((await useCount(slug)) - before).toBe(1);
  });

  await check(
    "FR-CHO-05: dịch vụ game tắt hoặc mất file thì hiện hộp lỗi, thử lại được",
    async (page) => {
      const box = page.getByRole("heading", { name: "Ứng dụng chưa mở được" });
      let mode: "off" | "missing" | "on" = "off";
      await page.route(`${APPS}/**`, (route) => {
        if (mode === "off") return route.abort("connectionrefused");
        return mode === "missing" ? route.fulfill({ status: 404, body: "" }) : route.continue();
      });
      await open(page, `/cho/${BOAT}/mo`);
      const retry = page.getByRole("alert").getByRole("button", { name: "Thử lại" });
      await expect(box).toBeVisible();
      mode = "missing";
      await retry.click();
      await expect(box).toBeHidden();
      await expect(box).toBeVisible();
      mode = "on";
      await retry.click();
      await expect(page.frameLocator("iframe").locator("#bang button").first()).toBeVisible();
      await page.waitForTimeout(1500);
      await expect(box).toBeHidden();
    },
  );

  await check("FR-CHO-06: tải lỗi thì có nút Báo cho nhóm", async (page) => {
    await page.route("**/download", (route) => route.fulfill({ status: 404, body: "" }));
    await open(page, "/cho/phieu-on-toan-8-chuong-1");
    await page.getByRole("button", { name: "Tải về" }).first().click();
    await expect(
      page.getByRole("alert").getByRole("button", { name: "Báo cho nhóm" }),
    ).toBeVisible();
  });

  await check("FR-CHO-04: mã 404 cho mục đã ẩn, bản nháp và đường dẫn sai", async (page) => {
    const status = async (path: string, role?: string) => (await open(page, path, role))?.status();
    expect(await status("/cho/xep-hinh-cu")).toBe(404);
    expect(await status("/cho/do-vui-hoa-qua")).toBe(404);
    expect(await status("/cho/khong-co-muc-nay")).toBe(404);
    expect(await status("/cho/khong-co-muc-nay/mo")).toBe(404);
    expect(await status(`/cho/${BOAT}`)).toBe(200);
    expect(await status(`/cho/${BOAT}/mo`)).toBe(200);
    expect(await status("/cho/do-vui-hoa-qua", "nhom")).toBe(200);
    await expect(page.getByText("Bản nháp, chưa đăng.")).toBeVisible();
  });

  await check("FR-CHO-03: tìm kiếm giữ cách sắp xếp", async (page) => {
    await open(page, "/cho?sap=moi");
    await page.getByRole("searchbox", { name: "Tìm trong chợ" }).fill("toan");
    await page.getByRole("button", { name: "Tìm", exact: true }).click();
    await expect(page).toHaveURL(/q=toan/);
    await expect(page).toHaveURL(/sap=moi/);
  });

  await check("FR-CHO-01: ảnh hỏng thì hiện tranh mặc định", async (page) => {
    await page.route("**/mau/*.webp", (route) => route.abort());
    await open(page, "/cho");
    await expect(page.locator('.the img[src="/mau/mac-dinh.svg"]').first()).toBeVisible();
    await expect(page.locator('.the img:not([src="/mau/mac-dinh.svg"])')).toHaveCount(0);
  });

  await check("link ngoài: nút Mở tab mới cạnh nút Toàn màn hình", async (page) => {
    const slug = "thu-link-ngoai";
    await sql(
      `insert into items (slug, type, app_group, title, summary, launch_kind, launch_url, status, published_at)
       values ($1, 'app', 'game', '[Mẫu] Thử link ngoài', 'Ứng dụng thử', 'link', 'https://thu.example/', 'published', now())`,
      [slug],
    );
    try {
      await page.route("https://thu.example/**", (route) =>
        route.fulfill({ contentType: "text/html; charset=utf-8", body: "<p>Trang ngoài</p>" }),
      );
      await open(page, `/cho/${slug}/mo`);
      await expect(page.frameLocator("iframe").getByText("Trang ngoài")).toBeVisible();
      await expect(
        page.locator(".thanh").getByRole("link", { name: "Mở tab mới" }),
      ).toHaveAttribute("href", "https://thu.example/");
    } finally {
      await sql("delete from items where slug = $1", [slug]);
    }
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

  await check("FR-CHO-05: báo cho nhóm khi chưa đăng nhập, có email trong outbox", async (page) => {
    // Email đi qua hàng đợi: cần worker.
    const worker = await startWorker();
    try {
      const before = emails(data).length;
      await open(page, `/cho/${BOAT}/mo`);
      await page.getByRole("button", { name: "Báo cho nhóm" }).click();
      await expect(page.getByText("Nhóm đã nhận được. Cảm ơn thầy cô.")).toBeVisible();
      await expect.poll(() => emails(data).length, { timeout: 20_000 }).toBeGreaterThan(before);
    } finally {
      worker.kill();
    }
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
