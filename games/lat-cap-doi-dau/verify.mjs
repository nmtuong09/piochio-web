// Chơi hết một trận bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { verify } from "../../packages/game-kit/verify.mjs";

const { pairs } = JSON.parse(readFileSync(new URL("src/pairs.json", import.meta.url)));

await verify("lat-cap-doi-dau", async ({ page, frame, check, snap, noSideScroll }) => {
  await frame.getByRole("button", { name: "Bắt đầu" }).press("Enter");
  const cards = frame.locator(".bai button");
  check((await cards.count()) === 12, "mười hai thẻ");
  // Lật lần lượt để biết chữ từng thẻ; gặp hai thẻ lệch thì úp lại.
  const texts = [];
  for (let i = 0; i < 12; i += 2) {
    await cards.nth(i).press("Enter");
    texts[i] = await cards.nth(i).textContent();
    await cards.nth(i + 1).press("Enter");
    if (!(await frame.locator(".xong").count()))
      texts[i + 1] = await cards.nth(i + 1).textContent();
    const again = frame.getByRole("button", { name: "Úp lại, đổi lượt" });
    if (await again.count()) await again.press("Enter");
  }
  await snap("2-lat-the");
  await noSideScroll(" khi lật thẻ");
  for (const [first, second] of pairs) {
    const a = texts.indexOf(first);
    const b = texts.indexOf(second);
    if (a < 0 || b < 0) continue;
    if (await frame.locator(".xong").count()) break;
    if ((await cards.nth(a).getAttribute("class")).includes("xong-the")) continue;
    await cards.nth(a).press("Enter");
    await cards.nth(b).press("Enter");
  }
  check(/thắng!|Hòa nhau!/.test(await frame.locator(".xong h2").textContent()), "xong trận");
  check((await frame.locator(".xephang tbody tr").count()) === 2, "bảng xếp hạng hai đội");
  await snap("3-xep-hang");
  await noSideScroll(" ở bảng xếp hạng");
  await page.keyboard.press("Enter");
  check(await frame.getByRole("button", { name: "Bắt đầu" }).isVisible(), "trận mới");
});
