import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Đổi một file Word hoặc PowerPoint trong thư mục tạm thành `vao.pdf` cạnh nó. */
type Convert = (input: string, dir: string) => Promise<unknown>;

const libreOffice: Convert = (input, dir) =>
  run(
    "soffice",
    [
      // Mỗi lần một hồ sơ riêng, để không dính cấu hình của lần trước.
      `-env:UserInstallation=${pathToFileURL(join(dir, "ho-so")).href}`,
      "--headless",
      "--convert-to",
      "pdf",
      "--outdir",
      dir,
      input,
    ],
    { timeout: 90_000 },
  );

/**
 * Bản PDF để xem file Word, PowerPoint ngay trên trang. Đổi một lần rồi giữ trong `cacheDir`.
 * Trả `null` khi không đổi được (máy chưa có LibreOffice, file hỏng): người dùng vẫn tải về được.
 */
export function officePreview(cacheDir: string, convert: Convert = libreOffice) {
  // Mỗi lúc chỉ đổi một file: LibreOffice tốn bộ nhớ.
  let queue: Promise<unknown> = Promise.resolve();

  async function make(target: string, source: () => Promise<Uint8Array | null>, ext: string) {
    const ready = await read(target);
    if (ready) return ready;
    const bytes = await source();
    if (!bytes) return null;
    const dir = await mkdtemp(join(tmpdir(), "xem-"));
    try {
      const input = join(dir, `vao.${ext}`);
      await writeFile(input, bytes);
      await convert(input, dir);
      const pdf = await read(join(dir, "vao.pdf"));
      if (!pdf) return null;
      await mkdir(dirname(target), { recursive: true });
      // Ghi ra tên tạm rồi đổi tên, để không ai đọc phải file dở.
      await writeFile(`${target}.tam`, pdf);
      await rename(`${target}.tam`, target);
      return pdf;
    } catch {
      return null;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  return (
    id: string,
    ext: "docx" | "pptx",
    source: () => Promise<Uint8Array | null>,
  ): Promise<Uint8Array | null> => {
    const next = queue.then(() => make(join(cacheDir, `${id}.pdf`), source, ext));
    queue = next.catch(() => null);
    return next;
  };
}

async function read(path: string) {
  try {
    return await readFile(path);
  } catch {
    return null;
  }
}
