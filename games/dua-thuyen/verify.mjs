// Chơi hết Đua thuyền bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

await verify("dua-thuyen", async ({ page, frame, check, snap, focused, noSideScroll }) => {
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
});
