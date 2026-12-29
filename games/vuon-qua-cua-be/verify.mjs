// Chơi hết mười lượt bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

const ROUNDS = [2, 3, 1, 4, 5, 6, 8, 7, 9, 10];

await verify("vuon-qua-cua-be", async ({ page, frame, check, snap, noSideScroll }) => {
  const apple = (i) => frame.getByRole("button", { name: `Quả táo ${i + 1}`, exact: true });
  const finish = frame.getByRole("button", { name: "Xong rồi", exact: true });
  await apple(0).press("Enter");
  await finish.press("Enter");
  check((await frame.locator(".phanhoi").textContent()).startsWith("Còn thiếu"), "thiếu thì nhắc");
  await apple(0).press("Enter");
  for (const [i, n] of ROUNDS.entries()) {
    for (let k = 0; k < n; k++) await apple(k).press("Enter");
    await finish.press("Enter");
    check(
      (await frame.locator(".phanhoi").textContent()).startsWith("Đúng rồi"),
      `lượt ${i + 1}: đếm đủ ${n}`,
    );
    if (i === 0) {
      await snap("2-dem-du");
      await noSideScroll(" khi đếm đủ");
    }
    await page.keyboard.press("Enter");
  }
  check((await frame.locator("h2").textContent()).startsWith("Bé đếm được"), "xong mười lượt");
  await snap("3-xong");
  await page.keyboard.press("Enter");
  check((await frame.locator(".diem").textContent()).startsWith("Lượt 1 trên"), "chơi lại từ đầu");
});
