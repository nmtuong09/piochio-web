// Dựng hết các màn bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { verify } from "../../packages/game-kit/verify.mjs";

const { levels } = JSON.parse(readFileSync(new URL("src/levels.json", import.meta.url)));

await verify("kien-truc-su-do-goc", async ({ page, frame, check, snap, noSideScroll }) => {
  const slider = frame.getByRole("slider");
  const build = frame.getByRole("button", { name: "Dựng", exact: true });
  await build.press("Enter");
  check((await frame.locator(".phanhoi").textContent()).includes("mở rộng"), "chưa đủ thì gợi ý");
  for (const [i, level] of levels.entries()) {
    await slider.press("Home");
    for (let step = 0; step < Math.floor(level.min / 10); step++) {
      await frame.getByRole("button", { name: "+10°" }).press("Enter");
    }
    for (let step = 0; step < level.min % 10; step++) await slider.press("ArrowRight");
    check(
      (await frame.locator(".so-do").textContent()).startsWith(`${level.min}°`),
      `màn ${i + 1}: chỉnh được`,
    );
    await build.press("Enter");
    if (i === 0) {
      await snap("2-dat-goc-vuong");
      await noSideScroll(" khi đạt");
    }
    await page.keyboard.press("Enter");
  }
  check((await frame.locator("h2").textContent()).startsWith("Đã dựng đủ"), "xong hết màn");
  await snap("3-xong");
  await page.keyboard.press("Enter");
  check((await frame.locator(".diem").textContent()).startsWith("Màn 1 trên"), "chơi lại từ đầu");
});
