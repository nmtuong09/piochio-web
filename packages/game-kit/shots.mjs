// Chụp ảnh ba góc (và từng cử động) của model đã nén: node shots.mjs <tên>
// Ảnh ra docs/asset/<tên>-*.png, chụp bằng chính three.js và ánh sáng của game.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const kit = dirname(fileURLToPath(import.meta.url));
const repo = join(kit, "../..");
const { chromium } = createRequire(join(repo, "package.json"))("@playwright/test");
const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src data: blob:";

const names = process.argv.slice(2);
if (!names.length) throw new Error("Cách dùng: pnpm assets:shots <tên> [tên…]");
mkdirSync(join(repo, "docs/asset"), { recursive: true });
const browser = await chromium.launch();
let failed = false;
for (const name of names) {
  const glb = readFileSync(join(repo, `assets/build/${name}.glb`)).toString("base64");
  const result = await build({
    root: kit,
    configFile: false,
    logLevel: "warn",
    define: { __MODEL__: JSON.stringify(`data:model/gltf-binary;base64,${glb}`) },
    build: {
      write: false,
      modulePreload: false,
      rolldownOptions: { input: join(kit, "src/viewer.ts"), output: { format: "iife" } },
    },
  });
  const code = (Array.isArray(result) ? result[0] : result).output[0].code;
  const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:480px;height:480px;overflow:hidden}</style><body><script>${code.replaceAll(/<\/script/gi, "<\\/script")}</script>`;
  await page.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      headers: { "content-security-policy": CSP },
      body: html,
    }),
  );
  await page.goto("http://app.test/");
  await page.waitForFunction(() => window.viewer, null, { timeout: 30_000 });
  const clips = await page.evaluate(() => window.viewer.clips);
  const shots = [
    ["front", 0, 0.25],
    ["angle", 40, 0.35],
    ["back", 150, 0.35],
    ...clips.map((clip) => [clip, 20, 0.25, clip, 0.25]),
  ];
  for (const [label, angle, lift, clip, at] of shots) {
    await page.evaluate((args) => window.viewer.show(...args), [angle, lift, clip, at]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(repo, `docs/asset/${name}-${label}.png`) });
  }
  console.log(`${name}: ${shots.length} ảnh${clips.length ? `, cử động ${clips.join(", ")}` : ""}`);
  if (errors.length) {
    failed = true;
    console.error(errors.join("\n"));
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
