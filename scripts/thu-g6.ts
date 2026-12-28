/**
 * Nghiệm thu giữa chừng: các trường hợp đặc biệt của function list mà G2 đến G5 chưa đi qua.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`. Chạy: `pnpm verify:g6`.
 * Script tạm ẩn mục và bài mẫu rồi trả lại như cũ, nên không chạy cùng script khác.
 */
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];

const browser = await chromium.launch();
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

/** Ẩn tạm các dòng đã đăng khớp điều kiện, chạy xong thì đăng lại đúng những dòng đó. */
async function whileHidden(table: "items" | "posts", where: string, run: () => Promise<void>) {
  const ids = (
    await sql<{ id: string }>(
      `update ${table} set status = 'hidden' where status = 'published' and (${where}) returning id`,
    )
  ).map((row) => row.id);
  expect(ids.length).toBeGreaterThan(0);
  try {
    await run();
  } finally {
    await sql(`update ${table} set status = 'published' where id = any($1::uuid[])`, [ids]);
  }
}

const go = async (page: Page, path: string) => (await page.goto(`${APP}${path}`))?.status();
const main = (page: Page) => page.getByRole("main");
const BOAT = "dua-thuyen-hang-dang-thuc";

try {
  await check("FR-TC-01: từ trang chủ mở được một ứng dụng trong 3 lần bấm", async (page) => {
    await go(page, "/");
    await page.getByRole("link", { name: "Đua thuyền hằng đẳng thức" }).first().click();
    await page.getByRole("link", { name: "Chơi ngay" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/cho/${BOAT}/mo`));
  });

  await check("FR-TC-01: cấp chưa có mục và blog chưa có bài thì ẩn", async (page) => {
    const grade = page.locator('a[href="/cho?cap=mam-non"]');
    const news = page.getByRole("heading", { name: "Mới trên blog" });
    await go(page, "/");
    await expect(grade).toBeVisible();
    await expect(news).toBeVisible();
    await whileHidden("items", "'mam-non' = any(grades)", () =>
      whileHidden("posts", "true", async () => {
        await go(page, "/");
        await expect(page.getByRole("heading", { name: "Thầy cô dạy cấp nào?" })).toBeVisible();
        await expect(grade).toHaveCount(0);
        await expect(news).toHaveCount(0);
      }),
    );
  });

  await check(
    "FR-TC-01: game chơi thử đang ẩn thì trang chủ không dẫn tới trang 404",
    async (page) => {
      const answer = async () => {
        await go(page, "/");
        const box = page.locator(".choithu");
        for (const choice of await box.locator(".dapan button").all()) {
          await choice.click();
          if (await box.getByText("Đúng rồi").isVisible()) return;
        }
        throw new Error("Không đáp án nào đúng");
      };
      const more = page.getByRole("link", { name: "Chơi tiếp cả bài" });
      await answer();
      await expect(more).toHaveAttribute("href", `/cho/${BOAT}/mo`);
      await whileHidden("items", `slug = '${BOAT}'`, async () => {
        await answer();
        await expect(more).toHaveCount(0);
      });
    },
  );

  await check("FR-TC-02: ba trang chữ mở được từ chân trang của mọi trang", async (page) => {
    for (const path of ["/", "/cho", "/blog", `/cho/${BOAT}`]) {
      await go(page, path);
      for (const href of ["/gioi-thieu", "/dieu-khoan", "/du-lieu-ca-nhan"]) {
        await expect(page.locator(`footer a[href="${href}"]`)).toBeVisible();
      }
    }
    for (const path of ["/gioi-thieu", "/dieu-khoan", "/du-lieu-ca-nhan"]) {
      expect(await go(page, path)).toBe(200);
    }
  });

  await check("FR-CC-01: tắt một công cụ thì chỉ ẩn công cụ đó", async (page) => {
    await whileHidden("items", "slug = 'lam-phim-ngan'", async () => {
      expect(await go(page, "/cong-cu")).toBe(200);
      await expect(page.locator('a[href^="/cho/lam-phim-ngan"]')).toHaveCount(0);
      await expect(page.locator('a[href^="/cho/ke-hoach-bai-day-thcs"]').first()).toBeVisible();
    });
  });

  await check("FR-CC-01: tắt hết thì trang trả 404, mất khỏi menu và trang chủ", async (page) => {
    await whileHidden("items", "app_group in ('lab', 'ai_tool')", async () => {
      expect(await go(page, "/cong-cu")).toBe(404);
      await go(page, "/");
      await expect(page.locator('header a[href="/cong-cu"]')).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Để AI làm giúp bản đầu" })).toHaveCount(0);
    });
  });

  await check("FR-CHO-01: chợ chưa có mục nào thì báo và có nút Gửi nhu cầu", async (page) => {
    await whileHidden("items", "true", async () => {
      await go(page, "/cho");
      await expect(page.getByRole("heading", { name: "Chợ chưa có mục nào" })).toBeVisible();
      await expect(main(page).getByRole("link", { name: "Gửi nhu cầu" })).toBeVisible();
    });
  });

  await check("FR-CHO-02: không có kết quả thì gợi ý bỏ lọc; tải lại giữ bộ lọc", async (page) => {
    await go(page, "/cho?q=khongcomucnao");
    await expect(page.getByRole("heading", { name: "Chưa có mục nào khớp" })).toBeVisible();
    await expect(main(page).getByRole("link", { name: "Gửi nhu cầu" }).first()).toBeVisible();
    await go(page, "/cho?cap=thcs&mon=toan");
    await page.reload();
    await expect(page.getByRole("checkbox", { name: /THCS/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /^Toán/ })).toBeChecked();
  });

  await check("FR-CHO-04: mục đã ẩn thì báo không còn và gợi ý mục khác", async (page) => {
    await whileHidden("items", `slug = '${BOAT}'`, async () => {
      expect(await go(page, `/cho/${BOAT}`)).toBe(404);
      await expect(page.getByRole("heading", { name: "Mục này không còn trên chợ" })).toBeVisible();
      await expect(main(page).locator('a[href^="/cho/"]').first()).toBeVisible();
    });
  });

  await check("FR-CHO-04: hướng dẫn đã ẩn thì không hiện link", async (page) => {
    const guide = main(page).locator('a[href="/blog/choi-dua-thuyen"]');
    await go(page, `/cho/${BOAT}`);
    await expect(guide.first()).toBeVisible();
    await whileHidden("posts", "slug = 'choi-dua-thuyen'", async () => {
      await go(page, `/cho/${BOAT}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(guide).toHaveCount(0);
    });
  });

  await check("FR-CHO-05: ứng dụng quá 10 giây không mở thì hiện hộp lỗi", async (page) => {
    await page.route(`${process.env.APPS_ORIGIN ?? "http://127.0.0.1:4000"}/**`, () => {});
    await go(page, `/cho/${BOAT}/mo`);
    await expect(page.getByRole("heading", { name: "Ứng dụng chưa mở được" })).toBeVisible({
      timeout: 20_000,
    });
  });

  await check("FR-CHO-07: gợi ý không có chính nó, không có mục phù hợp thì ẩn", async (page) => {
    const block = page.getByRole("heading", { name: "Có thể thầy cô cần" });
    await go(page, `/cho/${BOAT}`);
    await expect(block).toBeVisible();
    const related = page.locator("section", { has: block });
    await expect(related.locator(`a[href="/cho/${BOAT}"]`)).toHaveCount(0);
    await sql(
      `insert into items (slug, title, summary, type, app_group, launch_kind, status, published_at, search_text)
       values ('thu-g6-le-loi', '[Mẫu] Thử G6 lẻ loi', 'Mục thử', 'app', 'game', 'builtin', 'published', now(), 'thu g6')`,
    );
    try {
      await go(page, "/cho/thu-g6-le-loi");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("lẻ loi");
      await expect(block).toHaveCount(0);
    } finally {
      await sql("delete from items where slug = 'thu-g6-le-loi'");
    }
  });

  await check("FR-CHO-09: có game livestream thì trang chủ có link, hết thì ẩn", async (page) => {
    const link = main(page).locator('a[href="/game-livestream"]');
    await go(page, "/");
    await link.click();
    await expect(page.getByRole("heading", { name: "Game cho livestream" })).toBeVisible();
    await whileHidden("items", "type = 'livestream'", async () => {
      await go(page, "/");
      await expect(page.getByRole("heading", { name: "Được dùng nhiều" })).toBeVisible();
      await expect(link).toHaveCount(0);
    });
  });

  await check("FR-BL-01: chuyên mục chưa có bài thì hiện lời báo", async (page) => {
    await whileHidden("posts", "category = 'huong-dan'", async () => {
      await go(page, "/blog?cm=huong-dan");
      await expect(page.getByRole("heading", { name: "Chuyên mục này chưa có bài" })).toBeVisible();
    });
  });

  await check(
    "FR-BL-03: khách bấm Chia sẻ được; trang không ảnh dùng ảnh mặc định",
    async (page) => {
      await go(page, `/cho/${BOAT}`);
      await page.getByRole("button", { name: "Chia sẻ" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await sql(
        `insert into items (slug, title, summary, type, app_group, launch_kind, status, published_at, search_text)
       values ('thu-g6-khong-anh', '[Mẫu] Thử G6 không ảnh', 'Mục thử', 'app', 'game', 'builtin', 'published', now(), 'thu g6')`,
      );
      try {
        await go(page, "/cho/thu-g6-khong-anh");
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /.+/);
      } finally {
        await sql("delete from items where slug = 'thu-g6-khong-anh'");
      }
    },
  );

  await check("NFR-04: mỗi mục và mỗi bài có tiêu đề, mô tả riêng", async (page) => {
    const paths = [
      ...(await sql<{ slug: string }>("select slug from items where status = 'published'")).map(
        (row) => `/cho/${row.slug}`,
      ),
      ...(await sql<{ slug: string }>("select slug from posts where status = 'published'")).map(
        (row) => `/blog/${row.slug}`,
      ),
    ];
    const titles: string[] = [];
    for (const path of paths) {
      const html = await (
        await page.request.get(`${APP}${path}`, {
          headers: { "user-agent": "facebookexternalhit/1.1" },
        })
      ).text();
      titles.push(/<title>([^<]+)<\/title>/.exec(html)?.[1] ?? path);
      expect(html, path).toMatch(/<meta name="description" content="[^"]+"/);
    }
    expect(paths.length).toBeGreaterThan(5);
    expect(new Set(titles).size).toBe(paths.length);
  });
} finally {
  await browser.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;
