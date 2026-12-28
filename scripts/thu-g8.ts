/**
 * Đi từng điều kiện của G8 trên trang đang chạy, bằng ứng dụng thử trong khung.
 * Cần `pnpm db:seed`, `pnpm apps:up`, `pnpm dev`. Chạy: `pnpm verify:g8`.
 * Script tạo giáo viên thử, tạm đăng ứng dụng thử, rồi trả lại như cũ.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { chromium, expect, type Page } from "@playwright/test";
import { createDb } from "../packages/adapters/src/index.ts";

const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const EMAIL = "giao.vien.thu@example.com";
const SLUG = "ung-dung-thu-ai";
execFileSync(process.execPath, ["--env-file=.env", "scripts/them-ung-dung-thu.ts"]);
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = async <T>(text: string, values: unknown[] = []) =>
  (await db.$client.query(text, values)).rows as T[];
const requests = () =>
  sql<{ status: string; error_code: string | null }>(
    "select status, error_code from ai_requests where created_at >= $1 order by created_at",
    [since],
  );
const [{ now: since } = { now: new Date() }] = await sql<{ now: Date }>("select now() as now");

const browser = await chromium.launch();
let failed = 0;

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
const go = (page: Page, path: string) => page.goto(`${APP}${path}`, { waitUntil: "networkidle" });
const app = (page: Page) => page.frameLocator("iframe");
const ask = (page: Page) => app(page).getByRole("button", { name: "Nhờ AI gợi ý" }).click();
const status = (page: Page) => app(page).getByRole("status");
const dialog = (page: Page, name: string) => page.getByRole("dialog", { name });
const use = (page: Page) =>
  dialog(page, "Dùng 1 lượt AI?").getByRole("button", { name: "Dùng 1 lượt" }).click();

try {
  await sql("delete from users where email = $1", [EMAIL]);
  const team = await newPage();
  await go(team, `/dev/vao?vai=nhom&to=%2Fcho%2F${SLUG}%2Fmo`);

  await check("FR-CC-03: hỏi trước mỗi lượt; bấm Thôi thì không gọi AI", async () => {
    await ask(team);
    await dialog(team, "Dùng 1 lượt AI?").getByRole("button", { name: "Thôi" }).click();
    await expect(status(team)).toContainText("CANCELLED");
    expect(await requests()).toHaveLength(0);
  });

  await check("FR-CC-03: đồng ý thì ứng dụng nhận kết quả, tính một lượt", async () => {
    await ask(team);
    await use(team);
    await expect(status(team)).toHaveText("Xong");
    await expect(app(team).locator("#lines li")).toHaveCount(3);
    expect(await requests()).toMatchObject([{ status: "succeeded" }]);
  });

  await check("BR-07: AI lỗi thì ứng dụng được báo và lượt không bị trừ", async () => {
    await app(team).getByLabel("AI giả sẽ").selectOption("error");
    await ask(team);
    await use(team);
    await expect(status(team)).toContainText("AI_FAILED");
    expect((await requests()).at(-1)).toMatchObject({ status: "failed", error_code: "provider" });
  });

  await check("BR-07: bấm Hủy lúc đang chạy thì máy chủ ngắt và trả lượt", async () => {
    await app(team).getByLabel("AI giả sẽ").selectOption("slow");
    await ask(team);
    await use(team);
    await dialog(team, "AI đang làm").getByRole("button", { name: "Hủy" }).click();
    await expect(status(team)).toContainText("CANCELLED");
    await expect
      .poll(async () => (await requests()).at(-1)?.error_code, { timeout: 10_000 })
      .toBe("cancelled");
  });

  await sql("update items set status = 'published', published_at = now() where slug = $1", [SLUG]);

  await check("FR-TK-04: khách nhờ AI thì được mời đăng nhập", async () => {
    const guest = await newPage(360);
    await go(guest, `/cho/${SLUG}/mo`);
    await ask(guest);
    const box = dialog(guest, "Đăng nhập để dùng AI");
    await expect(box).toBeVisible();
    await box.getByRole("button", { name: "Để sau" }).click();
    await expect(status(guest)).toContainText("UNAUTHENTICATED");
    const api = await guest.request.post(`${APP}/api/ai/generate`, {
      headers: { origin: APP },
      data: { toolKey: "demo", input: { topic: "a" }, idempotencyKey: randomUUID() },
    });
    expect(api.status()).toBe(401);
  });

  const teacher = await newPage(360);
  await go(teacher, "/dang-nhap");
  await teacher.getByRole("checkbox", { name: /Tôi đồng ý/ }).check();
  await teacher.getByRole("checkbox", { name: /18 tuổi/ }).check();
  await teacher.getByRole("button", { name: "Đăng nhập thử vai giáo viên" }).click();
  await expect(teacher.getByRole("banner").getByRole("link", { name: /lượt AI/ })).toBeVisible();
  const [user] = await sql<{ id: string }>("select id from users where email = $1", [EMAIL]);
  const creditLink = () => teacher.getByRole("banner").getByRole("link", { name: /lượt AI/ });

  await check("BR-10: chưa xác nhận thì hỏi ô giáo viên rồi mới hỏi dùng lượt", async () => {
    await sql("update users set teacher_confirmed_at = null where id = $1", [user?.id]);
    await go(teacher, `/cho/${SLUG}/mo`);
    await ask(teacher);
    const box = dialog(teacher, "Xác nhận để dùng AI");
    await box.getByRole("checkbox").check();
    await box.getByRole("button", { name: "Xác nhận" }).click();
    await use(teacher);
    await expect(status(teacher)).toHaveText("Xong");
    await go(teacher, "/gioi-thieu");
    await expect(creditLink()).toHaveText("Còn 4 lượt AI");
    await go(teacher, "/tai-khoan");
    await expect(teacher.getByText("Còn 4 trên 5 lượt AI tuần này")).toBeVisible();
  });

  await check("BR-07: còn 1 lượt, 10 yêu cầu cùng lúc thì đúng 1 yêu cầu chạy", async () => {
    await sql(
      `insert into ai_requests (user_id, idempotency_key, tool_key, status, week_start, day,
         reserved_vnd, actual_vnd, settled_at)
       select user_id, gen_random_uuid(), tool_key, status, week_start, day, 0, 0, now()
       from ai_requests, generate_series(1, 3) where user_id = $1`,
      [user?.id],
    );
    const answers = await Promise.all(
      Array.from({ length: 10 }, () =>
        teacher.request.post(`${APP}/api/ai/generate`, {
          headers: { origin: APP },
          data: { toolKey: "demo", input: { topic: "a" }, idempotencyKey: randomUUID() },
        }),
      ),
    );
    expect(answers.map((a) => a.status()).sort()).toEqual([200, ...Array(9).fill(409)]);
    const credits = await teacher.request.get(`${APP}/api/ai/credits`);
    expect(await credits.json()).toMatchObject({ left: 0, total: 5 });
  });
} finally {
  await sql("update items set status = 'draft', published_at = null where slug = $1", [SLUG]);
  await sql("delete from ai_requests where created_at >= $1", [since]);
  await sql("delete from users where email = $1", [EMAIL]);
  await browser.close();
  await db.$client.end();
}
process.exitCode = failed ? 1 : 0;
