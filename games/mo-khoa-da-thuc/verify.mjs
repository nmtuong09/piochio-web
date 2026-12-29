// Mở hết các khóa bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { verify } from "../../packages/game-kit/verify.mjs";

const { locks } = JSON.parse(readFileSync(new URL("src/locks.json", import.meta.url)));

await verify("mo-khoa-da-thuc", async ({ page, frame, check, snap, noSideScroll }) => {
  const card = (text) => frame.getByRole("button", { name: text, exact: true });
  await card(locks[0][1][2]).press("Enter");
  check(
    (await frame.locator(".phanhoi").textContent()).startsWith("Chưa phải"),
    "chọn sai có gợi ý",
  );
  for (const [i, [, steps]] of locks.entries()) {
    for (const step of steps) await card(step).press("Enter");
    if (i === 0) {
      await snap("2-mo-khoa");
      await noSideScroll(" khi mở khóa");
    }
    await page.keyboard.press("Enter");
  }
  check((await frame.locator("h2").textContent()) === `Đã mở ${locks.length} khóa`, "mở hết");
  await snap("3-xong");
  await page.keyboard.press("Enter");
  check((await frame.locator(".diem").textContent()).startsWith("Khóa 1 trên"), "chơi lại từ đầu");
});
