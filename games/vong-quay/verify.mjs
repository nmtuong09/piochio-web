// Gọi số bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { verify } from "../../packages/game-kit/verify.mjs";

await verify("vong-quay", async ({ page, frame, check, snap, focused, noSideScroll }) => {
  const number = () => frame.locator(".sogoi").textContent();
  const done = () =>
    frame.waitForFunction(() => /^\d+$/.test(document.querySelector(".sogoi").textContent));
  await page.keyboard.press("Tab");
  check((await focused()) === "Quay", "Tab đầu tiên vào nút Quay");
  await page.keyboard.press("Enter");
  await done();
  const first = Number(await number());
  check(first >= 1 && first <= 40, `quay ra số ${first} trong 1..40`);
  check((await focused()) === "Quay", "con trỏ vẫn ở nút Quay");
  await snap("2-da-quay");
  await noSideScroll(" sau khi quay");
  // Sĩ số 3, không gọi lại: ba lượt ra đủ 1, 2, 3 rồi khóa.
  await frame.locator("input[type=number]").fill("3");
  await page.keyboard.press("Tab");
  const seen = [];
  for (let i = 0; i < 3; i++) {
    await frame.locator(".quay").focus();
    await page.keyboard.press("Space");
    await done();
    seen.push(await number());
  }
  check(seen.sort().join() === "1,2,3", `gọi đủ cả lớp không trùng: ${seen.join()}`);
  check((await focused()) === "Đã gọi hết", "nút báo đã gọi hết");
  await page.keyboard.press("Enter");
  check((await number()) !== "…", "hết số thì không quay nữa");
  await snap("3-het");
  await frame.locator(".lai").focus();
  await page.keyboard.press("Enter");
  check((await number()) === "?", "gọi lại từ đầu");
  check((await focused()) === "Quay", "con trỏ về nút Quay");
});
