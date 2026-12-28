/**
 * Đi từng điều kiện "Xong khi" của G4 trên trang đang chạy.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`. Chạy: `pnpm verify:g4`.
 * Script tạo bài, mục, nhu cầu tạm rồi xóa.
 */
import process from "node:process";
import { type Browser, chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";
import { PNG, removeTestItems } from "./lib/nhom.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 2 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const open = (page: Page, path: string, role = "khach") =>
  page.goto(`${APP}/dev/vao?vai=${role}&to=${encodeURIComponent(path)}`);

const PREFIX = "[Mẫu] Thử G4";
const TITLE = `${PREFIX} cách chơi`;
const SLUG = "mau-thu-g4-cach-choi";
const ITEM = `${PREFIX} game còn nháp`;
const ITEM_SLUG = "nhap-thu-g4";
const NEED = `${PREFIX} cần game ôn tập cho lớp`;
const VIDEO = "abcdefghijk";

let failed = 0;
let browser: Browser | undefined;

async function newPage(width = 1280) {
  const context = await (browser as Browser).newContext({ viewport: { width, height: 800 } });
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
const cleanup = async () => {
  await removeTestItems(sql, PREFIX);
  await sql("delete from needs where content like $1", [`${PREFIX}%`]);
};
const status = async (page: Page, path: string) => (await page.goto(`${APP}${path}`))?.status();
/** Mã nguồn trang như máy quét link nhận được, không chạy JavaScript. */
const source = async (page: Page, path: string, agent: string) =>
  (await page.request.get(`${APP}${path}`, { headers: { "user-agent": agent } })).text();

try {
  await cleanup();
  await sql(
    `insert into items (slug, title, summary, type, app_group, launch_kind, grades, search_text)
     values ($1, $2, 'Game dùng để thử G4', 'app', 'game', 'builtin', '{thcs}', 'thu g4')`,
    [ITEM_SLUG, ITEM],
  );
  browser = await chromium.launch();
  const team = await newPage();
  const guest = await newPage();
  const openButton = () => guest.locator(".dungngay", { hasText: ITEM });

  await check("FR-BL-04: bản nháp tự lưu sau 10 giây, không tạo hai bài", async () => {
    await open(team, "/nhom/bai/moi", "nhom");
    await team.getByRole("textbox", { name: "Tiêu đề" }).fill(TITLE);
    await expect
      .poll(async () => (await sql("select 1 from posts where title = $1", [TITLE])).length, {
        timeout: 20_000,
      })
      .toBe(1);
  });

  await check("FR-BL-04: soạn bài có ảnh, link, video, gắn mục còn nháp rồi đăng", async () => {
    await team.getByRole("button", { name: "Đăng", exact: true }).click();
    await expect(team.getByText("Chưa đăng được, còn thiếu:")).toBeVisible();
    await team.getByRole("textbox", { name: "Mô tả ngắn" }).fill("Mô tả để xem trước của G4");
    await team
      .getByRole("combobox", { name: "Gắn mục của chợ" })
      .selectOption({ label: `${ITEM} (Nháp)` });
    const editor = team.getByRole("textbox", { name: "Nội dung bài" });
    await editor.click();
    await team.keyboard.type("Mở game trước giờ học, thử một câu.");
    await team.keyboard.press("Enter");
    await team.getByRole("button", { name: "Link", exact: true }).click();
    await team.getByRole("textbox", { name: /Link bắt đầu/ }).fill("https://example.com/huong-dan");
    await team.getByRole("button", { name: "Chèn" }).click();
    await team.getByRole("button", { name: "YouTube", exact: true }).click();
    await team.getByRole("textbox", { name: /YouTube/ }).fill(`https://youtu.be/${VIDEO}`);
    await team.getByRole("textbox", { name: /YouTube/ }).press("Enter");
    await team.locator('input[aria-label="Ảnh trong bài"]').setInputFiles(PNG);
    await expect(editor.locator("img[data-file]")).toBeVisible();
    await team.locator('input[aria-label="Ảnh đại diện"]').setInputFiles(PNG);
    await expect(team.getByRole("button", { name: "Bỏ ảnh đại diện" })).toBeVisible();
    await team
      .getByRole("group", { name: /do AI viết/ })
      .getByRole("radio", { name: "Không" })
      .check();
    await team.getByRole("checkbox", { name: /Tôi xác nhận/ }).check();
    await team.getByRole("combobox", { name: "Người đã xem lại" }).selectOption({ index: 2 });
    await team.getByRole("button", { name: "Đăng", exact: true }).click();
    await expect(team).toHaveURL(/\/nhom\/bai$/);
    await expect(team.getByRole("link", { name: TITLE })).toHaveCount(1);
  });

  await check("FR-BL-01 FR-BL-02: khách đọc được bài; mục còn nháp thì nút tự ẩn", async () => {
    await open(guest, "/blog");
    await expect(guest.getByRole("link", { name: TITLE })).toBeVisible();
    expect(await status(guest, `/blog/${SLUG}`)).toBe(200);
    await expect(guest.getByRole("link", { name: "https://example.com/huong-dan" })).toBeVisible();
    const image = guest.locator(".noidung img");
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(openButton()).toHaveCount(0);
    await expect(guest.locator("iframe")).toHaveCount(0);
    await guest.getByRole("button", { name: "Xem video hướng dẫn" }).click();
    await expect(guest.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com/);
  });

  await check("FR-BL-02: đăng mục xong thì nút trong bài tự hiện, bấm tới đúng mục", async () => {
    await sql("update items set status = 'published', published_at = now() where slug = $1", [
      ITEM_SLUG,
    ]);
    await guest.goto(`${APP}/blog/${SLUG}`);
    await openButton().first().getByRole("link", { name: "Chơi ngay" }).click();
    await expect(guest).toHaveURL(new RegExp(`/cho/${ITEM_SLUG}$`));
    await expect(guest.getByRole("link", { name: TITLE })).toBeVisible();
  });

  await check("FR-BL-03: mã nguồn bài có đúng tiêu đề, mô tả, ảnh", async () => {
    for (const agent of ["facebookexternalhit/1.1", "Mozilla/5.0 ZaloBot"]) {
      const html = await source(guest, `/blog/${SLUG}`, agent);
      const head = html.slice(0, html.indexOf("</head>"));
      expect(head).toContain(`<meta property="og:title" content="${TITLE}"`);
      expect(head).toContain('<meta property="og:description" content="Mô tả để xem trước của G4"');
      expect(head).toMatch(new RegExp(`og:image" content="${APP}/api/files/[0-9a-f-]+"`));
      expect(head).toContain(`<title>${TITLE} · Piochio</title>`);
    }
    const plain = await source(guest, "/blog/kiem-tra-giao-an-ai", "facebookexternalhit/1.1");
    expect(plain).toContain(`content="${APP}/mau/chia-se.png"`);
    expect((await guest.request.get(`${APP}/mau/chia-se.png`)).status()).toBe(200);
  });

  await check("sitemap.xml và robots.txt", async () => {
    const map = await (await guest.request.get(`${APP}/sitemap.xml`)).text();
    expect(map).toContain(`${APP}/blog/${SLUG}`);
    expect(map).toContain(`${APP}/cho/${ITEM_SLUG}`);
    const robots = await (await guest.request.get(`${APP}/robots.txt`)).text();
    expect(robots).toContain("Disallow: /nhom");
    expect(robots).toContain(`${APP}/sitemap.xml`);
  });

  await check("ẩn bài thì khách nhận 404, khỏi danh sách, khỏi sitemap, mất ảnh", async () => {
    const image = await source(guest, `/blog/${SLUG}`, "facebookexternalhit/1.1").then(
      (html) => html.match(/\/api\/files\/[0-9a-f-]{36}/)?.[0] ?? "",
    );
    await open(team, `/nhom/bai/${SLUG}`, "nhom");
    await team.getByRole("button", { name: "Ẩn khỏi trang" }).click();
    await expect(team).toHaveURL(/\/nhom\/bai$/);
    expect(await status(guest, `/blog/${SLUG}`)).toBe(404);
    await open(guest, "/blog");
    await expect(guest.getByRole("link", { name: TITLE })).toHaveCount(0);
    expect(await (await guest.request.get(`${APP}/sitemap.xml`)).text()).not.toContain(SLUG);
    expect((await guest.request.get(`${APP}${image}`)).status()).toBe(404);
  });

  await check("ẩn xong mở lại bài bằng link trong trang rồi hiện lại được ngay", async () => {
    await team.getByRole("link", { name: TITLE }).click();
    await team.getByRole("combobox", { name: "Người đã xem lại" }).selectOption({ index: 2 });
    await team.getByRole("button", { name: "Hiện lại" }).click();
    await expect(team).toHaveURL(/\/nhom\/bai$/);
    expect(await status(guest, `/blog/${SLUG}`)).toBe(200);
  });

  await check("ảnh: lần xem sau trả 304, ẩn bài thì mất", async () => {
    const html = await source(guest, `/blog/${SLUG}`, "facebookexternalhit/1.1");
    const image = `${APP}${html.match(/\/api\/files\/[0-9a-f-]{36}/)?.[0]}`;
    const { etag = "" } = (await guest.request.get(image)).headers();
    expect(etag).not.toBe("");
    const headers = { "if-none-match": etag };
    expect((await guest.request.get(image, { headers })).status()).toBe(304);
    await sql("update posts set status = 'hidden' where slug = $1", [SLUG]);
    expect((await guest.request.get(image, { headers })).status()).toBe(404);
  });

  await check("tự lưu gửi lại sau khi mất mạng, không cần gõ thêm", async () => {
    await open(team, "/nhom/bai/moi", "nhom");
    await team.route("**/api/team/posts", (route) => route.abort());
    await team.getByRole("textbox", { name: "Tiêu đề" }).fill(`${PREFIX} mất mạng`);
    await expect(team.getByText(/Chưa tự lưu được/)).toBeVisible({ timeout: 20_000 });
    await team.unroute("**/api/team/posts");
    await expect
      .poll(async () => sql("select 1 from posts where title = $1", [`${PREFIX} mất mạng`]), {
        timeout: 20_000,
      })
      .toHaveLength(1);
  });

  await check("đăng nhập bị từ chối thì trang nói đúng lý do", async () => {
    await open(guest, "/dang-nhap");
    await guest.goto(`${APP}/dang-nhap?loi=1&error=NOT_MEMBER`);
    await expect(guest.getByText("Email này chưa có tài khoản.")).toBeVisible();
    await guest.goto(`${APP}/dang-nhap?loi=1&error=NO_CONSENT`);
    await expect(guest.getByText("đánh dấu ô đồng ý điều khoản")).toBeVisible();
  });

  await check("FR-DG-03: thành viên nhóm cũng chỉ gửi được 3 lần một ngày", async () => {
    const codes: number[] = [];
    for (let n = 1; n <= 4; n += 1) {
      const sent = await team.request.post(`${APP}/api/needs`, {
        headers: { origin: APP },
        data: { grade: "thcs", topic: "van", description: `${NEED} của nhóm`, email: "" },
      });
      codes.push(sent.status());
    }
    expect(codes).toEqual([200, 200, 200, 429]);
    await sql("delete from needs where content = $1", [`${NEED} của nhóm`]);
  });

  await check("FR-DG-03: gửi nhu cầu ba lần được, lần thứ 4 trong ngày bị chặn", async () => {
    const visitor = await newPage(360);
    await open(visitor, "/gui-nhu-cau");
    for (let n = 1; n <= 4; n += 1) {
      await visitor.getByRole("radio", { name: "THCS" }).check({ force: true });
      await visitor.getByRole("combobox", { name: "Môn hoặc lĩnh vực" }).selectOption("toan");
      await visitor.getByRole("textbox", { name: /Mô tả thứ/ }).fill(`${NEED} ${n}`);
      await visitor.getByRole("button", { name: "Gửi cho nhóm" }).click();
      if (n === 4) break;
      await expect(visitor.getByRole("heading", { name: "Nhóm đã nhận được" })).toBeVisible();
      await visitor.getByRole("link", { name: "Gửi thêm" }).click();
    }
    await expect(visitor.getByText("Hôm nay thầy cô đã gửi 3 lần")).toBeVisible();
    const sent = await sql("select 1 from needs where content like $1", [`${PREFIX}%`]);
    expect(sent.length).toBe(3);
  });

  await check("FR-QT-01: nhóm lọc theo cấp, môn và đánh dấu đã xem", async () => {
    await open(team, "/nhom?cap=thcs&mon=toan", "nhom");
    const card = team.locator(".viec li", { hasText: `${NEED} 1` });
    await expect(card).toBeVisible();
    await team.getByRole("combobox", { name: "Môn" }).selectOption("hoa");
    await expect(card).toHaveCount(0);
    await team.getByRole("combobox", { name: "Môn" }).selectOption("toan");
    await card.getByRole("button", { name: "Đánh dấu đã xem" }).click();
    await expect(card.getByText("Đã xem")).toBeVisible();
    expect((await api(guest)).status()).toBe(404);
  });
} finally {
  await cleanup();
  await browser?.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;

/** Người ngoài gọi thẳng API của nhóm. */
function api(page: Page) {
  return page.request.post(`${APP}/api/team/needs/00000000-0000-7000-8000-000000000000/seen`, {
    headers: { origin: APP },
  });
}
