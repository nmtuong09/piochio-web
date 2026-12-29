/**
 * Kiểm phần G5 trên trang đang chạy: axe trên mọi trang, không kéo ngang ở 360px và khi phóng
 * 200%, bàn phím, năm sự kiện đo. Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`.
 * Chạy: `pnpm verify:g5`.
 */
import process from "node:process";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const first = async (query: string) => (await sql<{ slug: string }>(query))[0]?.slug ?? "";

let failed = 0;
let browser: Browser | undefined;
async function check(name: string, run: () => Promise<void>) {
  try {
    await run();
    console.info(`đạt   ${name}`);
  } catch (error) {
    failed += 1;
    console.info(`HỎNG  ${name}\n${String(error).split("\n").slice(0, 12).join("\n")}`);
  }
}
async function newPage(width: number, role = "khach") {
  const context = await (browser as Browser).newContext({
    viewport: { width, height: 800 },
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  context.setDefaultTimeout(30_000);
  const page = await context.newPage();
  await page.goto(`${APP}/dev/vao?vai=${role}&to=%2Fgioi-thieu`);
  return page;
}
const visit = async (page: Page, path: string) => {
  await page.goto(`${APP}${path}`);
  await page.waitForLoadState("networkidle").catch(() => {});
};
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

try {
  const game = await first(
    "select slug from items where status='published' and app_group='game' order by use_count desc limit 1",
  );
  const material = await first(
    "select slug from items where status='published' and type='material' and file_id is not null limit 1",
  );
  const post = await first(
    `select p.slug from posts p join post_items pi on pi.post_id = p.id
     join items i on i.id = pi.item_id and i.status = 'published'
     where p.status = 'published' limit 1`,
  );
  const pages: [string, string[]][] = [
    [
      "khach",
      [
        "/",
        "/cho",
        `/cho/${game}`,
        `/cho/${game}/mo`,
        `/cho/${material}`,
        "/cong-cu",
        "/game-livestream",
        "/blog",
        `/blog/${post}`,
        "/gui-nhu-cau",
        "/gioi-thieu",
        "/dieu-khoan",
        "/du-lieu-ca-nhan",
        "/dang-nhap",
      ],
    ],
    ["gv", ["/tai-khoan"]],
    [
      "nhom",
      [
        "/nhom",
        "/nhom/bao-cao",
        "/nhom/hoc-lieu",
        "/nhom/hoc-lieu/moi",
        "/nhom/muc",
        "/nhom/muc/moi",
        "/nhom/bai",
        "/nhom/bai/moi",
      ],
    ],
  ];
  browser = await chromium.launch();

  for (const [role, paths] of pages) {
    const heavy: string[] = [];
    const wide: string[] = [];
    await check(`vai ${role}: mở được ${paths.length} trang`, async () => {
      // Mỗi trang, mỗi cỡ một tab: đổi cỡ trên tab đã mở trang soạn thảo đôi khi làm sập tab.
      // 640px là màn 1280px khi phóng 200%.
      for (const path of paths) {
        for (const width of [1280, 640, 360]) {
          const page = await newPage(width, role);
          await visit(page, path);
          if ((await overflow(page)) > 0) wide.push(`${width}px ${path}`);
          if (width === 1280) {
            const { violations } = await new AxeBuilder({ page }).analyze();
            for (const v of violations.filter((x) => /serious|critical/.test(x.impact ?? ""))) {
              heavy.push(`${path} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
            }
          }
          await page.context().close();
        }
      }
    });
    await check(`vai ${role}: axe không có lỗi nặng`, async () => expect(heavy).toEqual([]));
    await check(`vai ${role}: không kéo ngang ở 360px và khi phóng 200%`, async () =>
      expect(wide).toEqual([]),
    );
  }

  const page = await newPage(1280);
  const events: string[] = [];
  page.on("console", (message) => {
    if (message.text().startsWith("[đo]")) events.push(message.text());
  });
  const seen = async (name: string) =>
    expect.poll(() => events.find((e) => e.startsWith(`[đo] ${name} `)) ?? "").not.toBe("");

  await check("bàn phím: phím Tab đầu tiên tới 'Tới nội dung chính'", async () => {
    await visit(page, "/cho");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Tới nội dung chính" })).toBeFocused();
  });

  await check("đo: item_try, share; hộp Chia sẻ trả tiêu điểm về nút đã mở", async () => {
    await visit(page, `/cho/${game}`);
    const share = page.getByRole("button", { name: "Chia sẻ", exact: true });
    await share.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Chép link" }).click();
    await seen("share");
    await page.keyboard.press("Escape");
    await expect(share).toBeFocused();
    await page.getByRole("link", { name: "Chơi ngay" }).first().click();
    await seen("item_try");
  });

  await check("đo: item_download", async () => {
    await visit(page, `/cho/${material}`);
    await page.getByRole("button", { name: "Tải về" }).first().click();
    await seen("item_download");
  });

  await check("đo: blog_read, blog_open_item; không gửi tên, email", async () => {
    await visit(page, `/blog/${post}`);
    await seen("blog_read");
    await page.locator(".dungngay a").first().click();
    await seen("blog_open_item");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(1000);
    expect(events.filter((line) => line.includes("blog_read"))).toHaveLength(1);
    expect(events.join(" ")).not.toContain("@");
  });
} finally {
  await browser?.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;
