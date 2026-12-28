// Kiểm file đã đóng gói: chơi hết bằng bàn phím trong iframe sandbox, đúng CSP. Chạy: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../package.json", import.meta.url));
let playwright;
try {
  playwright = require("@playwright/test");
} catch {
  playwright = require("playwright");
}
const { chromium } = playwright;
const shots = process.argv[2];
const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:";
const html = readFileSync(new URL("dist/dua-thuyen.html", import.meta.url), "utf8");
let failed = 0;
const check = (ok, name) => {
  console.log(`${ok ? "OK " : "LỖI"} ${name}`);
  if (!ok) failed++;
};

async function run(name, { width, height, webgl = true, reducedMotion = "no-preference" }) {
  console.log(`--- ${name}`);
  const browser = await chromium.launch({
    args: webgl ? [] : ["--disable-webgl"],
  });
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
  const errors = [];
  const requests = [];
  page.on(
    "console",
    (m) =>
      ["error", "warning"].includes(m.type()) &&
      !m.text().includes("GPU stall") &&
      errors.push(m.text()),
  );
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url === "http://cha.test/") {
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style><script>window.msgs=[];addEventListener("message",e=>msgs.push(e.data))</script><iframe sandbox="allow-scripts" src="http://app.test/"></iframe>`,
      });
    }
    if (url === "http://app.test/") {
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        headers: { "content-security-policy": CSP },
        body: html,
      });
    }
    requests.push(url);
    return route.abort();
  });
  await page.goto("http://cha.test/");
  await page.waitForFunction(() => window.msgs.some((m) => m?.type === "piochio:ready"));
  check(true, "cha nhận piochio:ready");
  const frame = page.frames()[1];
  check((await frame.locator("canvas").count()) === (webgl ? 1 : 0), "canvas đúng theo WebGL");
  if (!webgl) {
    const ok = await frame.locator(".ba img").evaluate((i) => i.complete && i.naturalWidth > 0);
    check(ok, "ảnh thay thế hiện được");
  }
  const noSideScroll = () =>
    frame.evaluate(() => {
      const san = document.querySelector(".san");
      return (
        document.documentElement.scrollWidth <= innerWidth && san.scrollWidth <= san.clientWidth
      );
    });
  const snap = async (label) => {
    await page.waitForTimeout(700);
    if (shots) await page.screenshot({ path: `${shots}/${name}-${label}.png` });
  };
  const focused = () => frame.evaluate(() => document.activeElement?.textContent);
  await snap("1-dau");
  check(await noSideScroll(), "không cuộn ngang");
  check(await frame.evaluate(() => document.fonts.check('700 24px "Baloo 2"', "ĐÚng")), "có phông");

  const play = async (picks) => {
    for (const [i, pick] of picks.entries()) {
      for (let n = 0; n < pick; n++) await page.keyboard.press("Tab");
      await page.keyboard.press(i % 2 ? "Space" : "Enter");
      check((await focused()) === "Tiếp", `câu ${i + 1}: con trỏ sang Tiếp`);
      if (i === 0) {
        await snap("2-tra-loi");
        check(await noSideScroll(), "không cuộn ngang sau khi trả lời");
      }
      await page.keyboard.press("Enter");
    }
  };
  await page.keyboard.press("Tab");
  check((await focused()) === "x² + 9", "Tab đầu tiên vào đáp án đầu");
  check(
    await frame.evaluate(() => getComputedStyle(document.activeElement).outlineStyle === "solid"),
    "thấy viền con trỏ",
  );
  // Đáp án đúng: 1, 2, 2, 0. Lượt này đúng cả.
  await play([1, 2, 2, 0]);
  check((await frame.locator("h2").textContent()) === "Đúng 4 trên 4 câu", "kết quả 4/4");
  check((await focused()) === "Chơi lại", "con trỏ ở Chơi lại");
  await snap("3-xong");
  await page.keyboard.press("Enter");
  check((await frame.locator(".diem").textContent()) === "Câu 1 trên 4Đúng 0", "chơi lại từ đầu");
  // Lượt hai: con trỏ đã ở đáp án đầu; sai câu đầu.
  await play([0, 2, 2, 0]);
  check((await frame.locator("h2").textContent()) === "Đúng 3 trên 4 câu", "kết quả 3/4");

  if (webgl) {
    // Đếm số lần xin khung hình để biết vòng vẽ có dừng.
    await frame.evaluate(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.frames_ = 0;
      window.requestAnimationFrame = (f) => {
        window.frames_++;
        return raf(f);
      };
    });
    const count = async () => {
      const a = await frame.evaluate(() => window.frames_);
      await page.waitForTimeout(600);
      return (await frame.evaluate(() => window.frames_)) - a;
    };
    await frame.evaluate(() => window.postMessage({ type: "piochio:pause" }, "*"));
    check((await count()) > 0, "bỏ qua pause không đến từ cha");
    await page.evaluate(() => {
      const w = document.querySelector("iframe").contentWindow;
      for (const bad of [null, "piochio:pause", 1, { type: 2 }]) w.postMessage(bad, "*");
    });
    check((await count()) > 0, "bỏ qua tin sai dạng");
    await page.evaluate(() =>
      document.querySelector("iframe").contentWindow.postMessage({ type: "piochio:pause" }, "*"),
    );
    await page.waitForTimeout(200);
    check((await count()) === 0, "pause dừng vòng vẽ");
    await page.keyboard.press("Shift");
    check((await count()) > 0, "bấm phím thì vẽ lại");
  }
  check(errors.length === 0, `không lỗi console ${errors.join(" | ")}`);
  check(requests.length === 0, `không gọi mạng ${requests.join(" ")}`);
  await browser.close();
}

await run("may-tinh", { width: 1140, height: 640 });
await run("dien-thoai", { width: 360, height: 740 });
await run("khong-webgl", { width: 360, height: 740, webgl: false });
await run("giam-chuyen-dong", { width: 1140, height: 640, reducedMotion: "reduce" });
process.exit(failed ? 1 : 0);
