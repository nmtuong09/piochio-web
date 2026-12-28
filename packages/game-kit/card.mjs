// Chụp ảnh thẻ 16:10 từ chính cảnh game, rồi đóng gói lại để dùng làm ảnh thay thế:
// node card.mjs <tên game>. build-data.mjs có thể xuất `card(page)` để bày cảnh trước khi chụp.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildGame } from "./build.mjs";

const kit = dirname(fileURLToPath(import.meta.url));
const repo = join(kit, "../..");
const { chromium } = createRequire(join(repo, "package.json"))("@playwright/test");

const name = process.argv[2];
const file = await buildGame(name);
const root = join(repo, "games", name);
const dataFile = join(root, "build-data.mjs");
const { card } = existsSync(dataFile) ? await import(pathToFileURL(dataFile).href) : {};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.setContent(readFileSync(file, "utf8"));
await page.waitForSelector("canvas");
await page.waitForTimeout(500);
await card?.(page);
// Chỉ chừa cảnh 3D, không chữ, không nút.
await page.addStyleTag({
  content:
    ".san{grid-template-columns:minmax(0,1fr)!important}.bang,.tieng,.le{display:none!important}",
});
await page.waitForTimeout(2500);
const png = (await page.screenshot()).toString("base64");
const webp = await page.evaluate(async (data) => {
  const image = new Image();
  image.src = `data:image/png;base64,${data}`;
  await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 400 });
  canvas.getContext("2d").drawImage(image, 0, 0, 640, 400);
  return canvas.toDataURL("image/webp", 0.86).split(",")[1];
}, png);
await browser.close();

const out = join(root, "card.webp");
writeFileSync(out, Buffer.from(webp, "base64"));
const size = Buffer.byteLength(webp, "base64");
if (size > 200 * 1024) throw new Error(`Ảnh thẻ nặng quá 200KB: ${size}`);
console.log(`games/${name}/card.webp: ${(size / 1024).toFixed(1)} KB`);
await buildGame(name);
