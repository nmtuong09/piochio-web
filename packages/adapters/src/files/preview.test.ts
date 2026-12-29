import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { officePreview } from "./preview.ts";

let cache = "";
beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), "thu-xem-"));
});
afterAll(async () => {
  await rm(cache, { recursive: true, force: true });
});

const source = async () => new TextEncoder().encode("noi dung");

describe("officePreview", () => {
  it("đổi một lần rồi dùng lại bản đã giữ", async () => {
    const convert = vi.fn(async (input: string, dir: string) => {
      await writeFile(join(dir, "vao.pdf"), `%PDF ${await readFile(input, "utf8")}`);
    });
    const preview = officePreview(cache, convert);
    const [first, second] = await Promise.all([
      preview("a", "docx", source),
      preview("a", "docx", source),
    ]);
    expect(new TextDecoder().decode(first ?? undefined)).toBe("%PDF noi dung");
    expect(second).toEqual(first);
    expect(convert).toHaveBeenCalledTimes(1);
  });

  it("trả null khi không đổi được, lần sau thử lại", async () => {
    const convert = vi.fn(async () => {
      throw new Error("ENOENT");
    });
    const preview = officePreview(cache, convert);
    expect(await preview("b", "pptx", source)).toBeNull();
    expect(await preview("b", "pptx", source)).toBeNull();
    expect(convert).toHaveBeenCalledTimes(2);
  });
});
