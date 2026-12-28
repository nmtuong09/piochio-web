// Kiểm file game đã đóng gói trong iframe sandbox, đúng CSP của app-host. Dùng chung cho mọi game.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = createRequire(join(repo, "package.json"))("@playwright/test");
const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:";

/** Ngưỡng cả cảnh (thiết kế asset 3D, mục 4). */
const SCENE_LIMIT = { calls: 100, triangles: 100_000 };

/**
 * Chạy `play` ở bốn kiểu máy. `play` nhận { page, frame, check, snap, focused, webgl }.
 * Ảnh chụp ghi vào thư mục ở tham số dòng lệnh đầu tiên, nếu có.
 */
export async function verify(name, play) {
  const shots = process.argv[2];
  const html = readFileSync(join(repo, `games/${name}/dist/${name}.html`), "utf8");
  let failed = 0;
  const check = (ok, label) => {
    console.log(`${ok ? "OK " : "LỖI"} ${label}`);
    if (!ok) failed++;
  };

  async function run(device, { width, height, webgl = true, reducedMotion = "no-preference" }) {
    console.log(`--- ${device}`);
    const browser = await chromium.launch({ args: webgl ? [] : ["--disable-webgl"] });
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
    // Đếm số lượt vẽ và tam giác của khung hình lớn nhất.
    await page.addInitScript(() => {
      const gl = window.WebGL2RenderingContext?.prototype;
      if (!gl) return;
      const stats = { calls: 0, triangles: 0, maxCalls: 0, maxTriangles: 0 };
      window.stats_ = stats;
      for (const method of [
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
      ]) {
        const draw = gl[method];
        gl[method] = function (...args) {
          const [mode] = args;
          const count = method.startsWith("drawArrays") ? args[2] : args[1];
          const instances =
            method === "drawArraysInstanced"
              ? args[3]
              : method === "drawElementsInstanced"
                ? args[4]
                : 1;
          stats.calls++;
          if (mode === 4) stats.triangles += (count / 3) * instances;
          return draw.apply(this, args);
        };
      }
      const frame = () => {
        stats.maxCalls = Math.max(stats.maxCalls, stats.calls);
        stats.maxTriangles = Math.max(stats.maxTriangles, stats.triangles);
        stats.calls = stats.triangles = 0;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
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
    const noSideScroll = async (label = "") => {
      const ok = await frame.evaluate(() => {
        const san = document.querySelector(".san");
        return (
          document.documentElement.scrollWidth <= innerWidth && san.scrollWidth <= san.clientWidth
        );
      });
      check(ok, `không cuộn ngang${label}`);
    };
    const snap = async (label) => {
      await page.waitForTimeout(700);
      if (shots) await page.screenshot({ path: `${shots}/${device}-${label}.png` });
    };
    const focused = () => frame.evaluate(() => document.activeElement?.textContent);
    await snap("1-dau");
    await noSideScroll();
    check(
      await frame.evaluate(() => document.fonts.check('700 24px "Baloo 2"', "ĐÚng")),
      "có phông",
    );

    await play({ page, frame, check, snap, focused, noSideScroll, webgl });

    if (webgl) {
      // Bỏ các khung lúc khởi động (dựng ánh sáng môi trường), chỉ đo khung đang chơi.
      await frame.evaluate(() => Object.assign(window.stats_, { maxCalls: 0, maxTriangles: 0 }));
      await page.waitForTimeout(400);
      const stats = await frame.evaluate(() => window.stats_);
      check(
        stats.maxCalls <= SCENE_LIMIT.calls && stats.maxTriangles <= SCENE_LIMIT.triangles,
        `cảnh ${stats.maxCalls} lượt vẽ, ${Math.round(stats.maxTriangles)} tam giác`,
      );
      // Đếm số lần xin khung hình để biết vòng vẽ có dừng (trừ vòng đếm ở trên).
      await frame.evaluate(() => {
        const raf = window.requestAnimationFrame.bind(window);
        window.frames_ = 0;
        window.requestAnimationFrame = (f) => {
          if (!String(f).includes("maxCalls")) window.frames_++;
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

  await run("may-tinh", { width: 1280, height: 720 });
  await run("dien-thoai", { width: 360, height: 640 });
  await run("khong-webgl", { width: 360, height: 640, webgl: false });
  await run("giam-chuyen-dong", { width: 1280, height: 720, reducedMotion: "reduce" });

  // Mở và đóng 10 lần thì bộ nhớ không tăng dần.
  const browser = await chromium.launch({ args: ["--js-flags=--expose-gc"] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body:
        route.request().url() === "http://app.test/" ? html : "<!doctype html><title>cha</title>",
    }),
  );
  await page.goto("http://cha.test/");
  const session = await page.context().newCDPSession(page);
  const used = [];
  for (let i = 0; i < 10; i++) {
    await page.evaluate(async () => {
      const frame = document.createElement("iframe");
      const ready = new Promise((done) =>
        addEventListener("message", (e) => e.data?.type === "piochio:ready" && done(), {
          once: true,
        }),
      );
      frame.src = "http://app.test/";
      document.body.append(frame);
      await ready;
      frame.remove();
    });
    await session.send("HeapProfiler.collectGarbage");
    used.push((await session.send("Runtime.getHeapUsage")).usedSize / 1e6);
  }
  await browser.close();
  const growth = used[9] - used[2];
  check(growth < 10, `mở đóng 10 lần: bộ nhớ ${used[2].toFixed(1)}MB → ${used[9].toFixed(1)}MB`);
  process.exit(failed ? 1 : 0);
}

/** Game hỏi đáp: chơi hết bằng bàn phím, đúng cả; rồi chơi lại và sai câu đầu. */
export async function playQuiz(name, questions) {
  const total = questions.length;
  await verify(name, async ({ page, frame, check, snap, focused, noSideScroll }) => {
    const play = async (picks) => {
      for (const [i, pick] of picks.entries()) {
        for (let n = 0; n < pick; n++) await page.keyboard.press("Tab");
        await page.keyboard.press(i % 2 ? "Space" : "Enter");
        check((await focused()) === "Tiếp", `câu ${i + 1}: con trỏ sang Tiếp`);
        if (i === 0) {
          await snap("2-tra-loi");
          await noSideScroll(" sau khi trả lời");
        }
        await page.keyboard.press("Enter");
      }
    };
    const right = questions.map((question) => question[2]);
    const title = () => frame.locator("h2").textContent();
    await page.keyboard.press("Tab");
    check((await focused()) === questions[0][1][0], "Tab đầu tiên vào đáp án đầu");
    await play(right);
    check((await title()) === `Đúng ${total} trên ${total} câu`, "đúng cả");
    check((await focused()) === "Chơi lại", "con trỏ ở Chơi lại");
    await snap("3-xong");
    await page.keyboard.press("Enter");
    check(
      (await frame.locator(".diem").textContent()) === `Câu 1 trên ${total}Đúng 0`,
      "chơi lại từ đầu",
    );
    await play([right[0] === 0 ? 1 : 0, ...right.slice(1)]);
    check((await title()) === `Đúng ${total - 1} trên ${total} câu`, "sai một câu");
  });
}
