// Làm cả hai thí nghiệm bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

await verify("phong-thi-nghiem-da-thuc", async ({ page, frame, check, snap, noSideScroll }) => {
  const reading = (name) =>
    frame.locator(`.ketqua dt:text-is("${name}") + dd`).textContent({ timeout: 40_000 });
  const run = async (guess) => {
    await frame.locator(".dudoan button", { hasText: guess }).focus();
    await page.keyboard.press("Enter");
    await frame.locator(".chay").focus();
    await page.keyboard.press("Space");
    await frame.locator(".ketqua dl").waitFor({ timeout: 40_000 });
  };
  await run("(a − b) × (a + b)");
  check((await reading("a² − b²")) === "21 dm²", "a = 5, b = 2: 21");
  check((await reading("(a − b)(a + b)")) === "21 dm²", "ghép lại vẫn 21");
  await snap("2-hieu");
  await noSideScroll(" ở hiệu hai bình phương");
  await frame.locator(".chon button", { hasText: "Bình phương của tổng" }).focus();
  await page.keyboard.press("Enter");
  await frame.locator(".dudoan button", { hasText: "Lớn hơn" }).waitFor();
  await run("Lớn hơn");
  check((await reading("(a + b)²")) === "16 dm²", "(3 + 1)² = 16");
  check((await reading("Hai mảnh 2ab")) === "6 dm²", "2ab = 6");
  await snap("3-tong");
  await noSideScroll(" ở bình phương của tổng");
});
