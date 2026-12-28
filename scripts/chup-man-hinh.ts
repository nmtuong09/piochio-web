/**
 * Chụp mọi màn ở 360, 768, 1280px, ghép cạnh bản mẫu vào docs/man-hinh/ và ghi lại
 * trang kéo ngang, lỗi trình duyệt, lỗi trợ năng. Cần `pnpm dev` đang chạy.
 *
 *   pnpm shots                      mọi màn
 *   pnpm shots /cho /blog           chỉ các màn có đường dẫn bắt đầu như vậy
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, chromium, type Page } from "@playwright/test";

type Screen = { label: string; path: string; role: string };
const groups = JSON.parse(readFileSync("apps/web/src/mock/screens.json", "utf8")) as {
  screens: Screen[];
}[];
const screens = groups.flatMap((group) => group.screens).map((s, i) => ({ ...s, id: i + 1 }));
const APP = process.env.APP_ORIGIN ?? "http://localhost:3000";
const PROTOTYPE = pathToFileURL(
  process.env.PROTOTYPE_HTML ??
    "../piochio/04_output/prototype/2026-12-28-giao-dien-trang-web-chinh.html",
).href;
const OUT = "docs/man-hinh";
// SHOT_WIDTH để chạy riêng từng cỡ, ba cỡ song song cho nhanh.
const WIDTHS = process.env.SHOT_WIDTH ? [Number(process.env.SHOT_WIDTH)] : [360, 768, 1280];
const only = process.argv.slice(2);
const chosen = only.length
  ? screens.filter((s) => only.some((prefix) => s.path.startsWith(prefix)))
  : screens;

async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  // Cuộn hết trang để cảnh 3D và ảnh tải lười hiện ra.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
}

async function newPage(browser: Browser, width: number) {
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(120_000);
  return context.newPage();
}

mkdirSync(OUT, { recursive: true });
// Cảnh 3D vẽ bằng phần mềm rất chậm, dùng GPU nếu máy có.
const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const rows: string[] = [];
for (const width of WIDTHS) {
  const app = await newPage(browser, width);
  const proto = await newPage(browser, width);
  const sheet = await newPage(browser, width * 2 + 24);
  const errors: string[] = [];
  app.on("pageerror", (error) => errors.push(error.message));
  app.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text().split("\n")[0] ?? "");
  });
  for (const screen of chosen) {
    errors.length = 0;
    const to = encodeURIComponent(screen.path);
    await app.goto(`${APP}/dev/vao?vai=${screen.role}&to=${to}`);
    await settle(app);
    const overflow = await app.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    const violations =
      width === 768
        ? []
        : (await new AxeBuilder({ page: app }).exclude("nextjs-portal").analyze()).violations.map(
            (v) => `${v.id}(${v.nodes.length})`,
          );
    const mine = await app.screenshot({ fullPage: true });

    await proto.goto(PROTOTYPE);
    const hash = `#${screen.path.replace("loai=cong-cu", "loai=cc")}`;
    await proto.evaluate(
      `S.vai=${JSON.stringify(screen.role)};location.hash=${JSON.stringify(hash)}`,
    );
    await settle(proto);
    const theirs = await proto.screenshot({ fullPage: true });

    const img = (png: Buffer) =>
      `<img width="${width}" src="data:image/png;base64,${png.toString("base64")}">`;
    await sheet.setContent(
      `<body style="margin:0;display:flex;gap:24px;align-items:flex-start;background:#c9283d">${img(theirs)}${img(mine)}</body>`,
    );
    const name = `${String(screen.id).padStart(2, "0")}-${width}.png`;
    await sheet.screenshot({ path: `${OUT}/${name}`, fullPage: true });

    const notes = [
      overflow > 0 ? `kéo ngang ${overflow}px` : "",
      violations.join(" "),
      [...new Set(errors)].join("; ").slice(0, 200),
    ].filter(Boolean);
    rows.push(`| ${screen.id} | ${screen.label} | ${width} | ${notes.join(" · ") || "ổn"} |`);
    if (notes.length) console.info(`${name} ${screen.path}: ${notes.join(" · ")}`);
  }
}
await browser.close();
writeFileSync(
  `${OUT}/ghi-nhan-${WIDTHS.join("-")}.md`,
  `# Ảnh so với bản mẫu\n\nSinh bằng \`pnpm shots\`. Mỗi ảnh: trái là bản mẫu, phải là trang đang làm, tên \`<số màn>-<bề rộng>.png\`. Ảnh không đưa vào git.\n\n| Màn | Tên | Rộng | Ghi nhận |\n|---|---|---|---|\n${rows.join("\n")}\n`,
);
console.info(`Đã chụp ${rows.length} ảnh vào ${OUT}.`);
