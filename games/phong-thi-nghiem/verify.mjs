// Làm cả ba thí nghiệm bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

await verify("phong-thi-nghiem", async ({ page, frame, check, snap, focused, noSideScroll }) => {
  const reading = (name) =>
    frame.locator(`.ketqua dt:text-is("${name}") + dd`).textContent({ timeout: 40_000 });
  const tabTo = async (text) => {
    for (let i = 0; i < 20 && (await focused()) !== text; i++) await page.keyboard.press("Tab");
    check((await focused()) === text, `Tab tới được "${text}"`);
  };
  const run = async (guess) => {
    await frame.locator(".dudoan button", { hasText: guess }).focus();
    await page.keyboard.press("Enter");
    await frame.locator(".chay").focus();
    await page.keyboard.press("Space");
    await frame.locator(".ketqua dl").waitFor({ timeout: 40_000 });
  };
  await frame.locator(".chay").focus();
  await page.keyboard.press("Enter");
  check((await frame.locator(".ketqua dl").count()) === 0, "chưa dự đoán thì chưa chạy");
  await frame.locator("body").evaluate(() => document.activeElement.blur());
  await tabTo("Vật trượt xuống");
  await run("Vật trượt xuống");
  check((await reading("Gia tốc a")) === "3,2 m/s²", "mặt nghiêng: a = 3,2 m/s²");
  check(
    (await frame.locator(".ketqua b").textContent()) === "Dự đoán đúng!",
    "so dự đoán với kết quả",
  );
  await snap("2-nghieng");
  await noSideScroll(" ở mặt nghiêng");
  // Đổi một yếu tố bằng phím rồi chạy lại.
  await frame.locator('input[aria-label^="Độ dốc"]').focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press("ArrowLeft");
  check((await frame.locator(".ketqua dl").count()) === 0, "đổi số thì xóa kết quả cũ");
  await run("Vật trượt xuống");
  check((await reading("Gia tốc a")) === "0 m/s²", "dốc 5°: đứng yên");

  await frame.locator(".chon button", { hasText: "Tấm ván" }).focus();
  await page.keyboard.press("Enter");
  await frame.locator(".dudoan button", { hasText: "Gối trái" }).waitFor();
  await run("Gối trái");
  check((await reading("Gối trái đỡ")) === "425 N", "tấm ván: 425 N");
  check((await reading("Gối phải đỡ")) === "175 N", "tấm ván: 175 N");
  await snap("3-van");
  await noSideScroll(" ở tấm ván");

  await frame.locator(".chon button", { hasText: "Thả rơi" }).focus();
  await page.keyboard.press("Enter");
  await frame.locator(".dudoan button", { hasText: "Thấp hơn" }).waitFor();
  await frame.locator(".hanhdong input").focus();
  await page.keyboard.press("Space");
  const started = Date.now();
  await run("Thấp hơn");
  check((await reading("Nảy lần 1 cao")) === "1,28 m", "thả rơi: nảy 1,28 m");
  check((await reading("Vận tốc chạm đất")) === "6,26 m/s", "thả rơi: 6,26 m/s");
  const took = (Date.now() - started) / 1000;
  // Ba lần nảy mất khoảng 3 giây; chậm 4 lần thì hơn 10 giây. Không chuyển động thì hiện ngay.
  console.log(`    chạy chậm mất ${took.toFixed(1)} giây`);
  await snap("4-roi");
  await noSideScroll(" ở thả rơi");

  // Trang cha mở thẳng một thí nghiệm: không còn thanh chuyển.
  await page.evaluate(() =>
    document
      .querySelector("iframe")
      .contentWindow.postMessage({ type: "piochio:open", slug: "tam-van" }, "*"),
  );
  await frame.locator(".dudoan button", { hasText: "Gối phải" }).waitFor();
  check((await frame.locator(".chon").count()) === 0, "mở thẳng thí nghiệm theo slug");
});
