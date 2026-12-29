// Làm cả hai thí nghiệm bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

await verify("phong-thi-nghiem-anh-sang", async ({ page, frame, check, snap, noSideScroll }) => {
  const reading = (name) =>
    frame.locator(`.ketqua dt:text-is("${name}") + dd`).textContent({ timeout: 40_000 });
  const run = async (guess) => {
    await frame.locator(".dudoan button", { hasText: guess }).first().focus();
    await page.keyboard.press("Enter");
    await frame.locator(".chay").focus();
    await page.keyboard.press("Space");
    await frame.locator(".ketqua dl").waitFor({ timeout: 40_000 });
  };
  await run("Đi cao hơn sao");
  check((await reading("Góc phản xạ")) === "30°", "góc phản xạ bằng góc tới");
  check((await frame.locator(".ketqua b").textContent()) === "Dự đoán đúng!", "30° đi cao hơn 50°");
  await snap("2-sao");
  await noSideScroll(" ở trúng sao");
  await frame.locator(".chon button", { hasText: "Mặt nhẵn" }).focus();
  await page.keyboard.press("Enter");
  await frame.locator(".dudoan button", { hasText: "Không còn" }).waitFor();
  await run("Không còn");
  check((await reading("Tia 1 lệch đường thẳng đứng")) === "55°", "35 + 2 × 10");
  check((await reading("Tia 2 lệch đường thẳng đứng")) === "15°", "35 − 2 × 10");
  await snap("3-nham");
  await noSideScroll(" ở mặt nhám");
});
