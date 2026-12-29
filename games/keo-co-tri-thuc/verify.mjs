// Đấu hai trận bằng bàn phím trong khung khóa: node verify.mjs [thư mục ảnh]
import { readFileSync } from "node:fs";
import { verify } from "../../packages/game-kit/verify.mjs";

const { sets } = JSON.parse(readFileSync(new URL("src/sets.json", import.meta.url)));
const questions = sets["Toán 8: đa thức"];

await verify("keo-co-tri-thuc", async ({ page, frame, check, snap, noSideScroll }) => {
  const choose = (team, text) =>
    frame.getByRole("button", { name: `${team}: ${text}`, exact: true });
  const start = frame.getByRole("button", { name: "Bắt đầu" });
  await start.press("Enter");
  const [, choices, right] = questions[0];
  await choose("Đội Hổ", choices[(right + 1) % 4]).press("Enter");
  check(
    (await frame.locator(".phanhoi").textContent()).includes("còn cơ hội"),
    "sai thì đội kia còn",
  );
  check(await choose("Đội Hổ", choices[right]).isDisabled(), "đội sai phải chờ");
  await choose("Đội Rồng", choices[right]).press("Enter");
  await snap("2-tra-loi");
  await noSideScroll(" khi trả lời");
  await page.keyboard.press("Enter");
  for (let i = 1; i < 4; i++) {
    const [, options, answer] = questions[i];
    await choose("Đội Rồng", options[answer]).press("Enter");
    await page.keyboard.press("Enter");
  }
  check((await frame.locator(".xong h2").textContent()) === "Đội Rồng thắng!", "kéo đủ bốn nấc");
  check((await frame.locator(".xephang tbody tr").count()) === 2, "bảng có hai đội");
  await snap("3-xep-hang");
  await noSideScroll(" ở bảng xếp hạng");
  await page.keyboard.press("Enter");
  check(await start.isVisible(), "về màn chọn đội, giữ bảng xếp hạng");
  check((await frame.locator(".xephang tbody tr").count()) === 2, "bảng còn nguyên");
});
