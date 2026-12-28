// Chơi hết Bạn bè hình khối bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

const ROUNDS = [0, 1, 2, 1, 0, 2];

await verify("ban-be-hinh-khoi", async ({ page, frame, check, snap, focused, noSideScroll }) => {
  const feedback = () => frame.locator(".phanhoi").textContent();
  await page.keyboard.press("Tab");
  check((await focused()) === "Khối vuông", "Tab đầu tiên vào khối đầu");
  // Chạm sai ở lượt đầu rồi chạm đúng.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  check((await feedback()).startsWith("Gần đúng"), "chạm sai thì được thử lại");
  await page.keyboard.press("Shift+Tab");
  for (const [round, shape] of ROUNDS.entries()) {
    const asked = await frame.locator(".diem").textContent();
    check(asked === `Lượt ${round + 1} trên ${ROUNDS.length}`, `đang ở lượt ${round + 1}`);
    const at = ["Khối vuông", "Khối cầu", "Khối trụ"].indexOf(await focused());
    for (let n = at; n < shape; n++) await page.keyboard.press("Tab");
    for (let n = at; n > shape; n--) await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    check((await feedback()).startsWith("Đúng rồi"), `lượt ${round + 1}: đúng`);
    if (round === 0) {
      await snap("2-tra-loi");
      await noSideScroll(" sau khi trả lời");
    }
    await frame.waitForFunction(
      (text) => !document.querySelector("#bang").textContent.includes(text),
      "Đúng rồi",
    );
  }
  check((await frame.locator("h2").textContent()) === "Bé giỏi quá!", "xong game");
  check((await focused()) === "Chơi lại", "con trỏ ở Chơi lại");
  await snap("3-xong");
  await page.keyboard.press("Enter");
  check((await frame.locator(".diem").textContent()) === "Lượt 1 trên 6", "chơi lại từ đầu");
});
