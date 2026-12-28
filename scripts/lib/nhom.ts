/** Dùng chung cho các script đi trên trang: tệp mẫu để tải lên, worker tạm, dọn mục thử. */
import { type ChildProcess, spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import process from "node:process";

export const PNG = {
  name: "anh.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAABAAAAAKCAIAAAAy3EnLAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAFUlEQVQYlWMQSjxJEmIY1ZA4JEMJAJ4OxYEF3AB+AAAAAElFTkSuQmCC",
    "base64",
  ),
};

export const htmlGame = (text: string) => ({
  name: "game.html",
  mimeType: "text/html",
  buffer: Buffer.from(`<!doctype html><html lang="vi"><head><meta charset="utf-8"></head>
<body><h1>${text}</h1></body></html>`),
});

/** Chạy worker thật, trả về khi nó sẵn sàng nhận việc. */
export function startWorker(): Promise<ChildProcess> {
  const worker = spawn(process.execPath, ["--env-file=.env", "apps/worker/src/index.ts"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  return new Promise((resolve, reject) => {
    worker.once("exit", (code) => reject(new Error(`Worker dừng, mã ${code}`)));
    worker.stdout?.on("data", (chunk) => {
      if (String(chunk).includes("Worker đang chạy")) resolve(worker);
    });
  });
}

export function emails(dataDir: string): string[] {
  try {
    const dir = `${dataDir}/outbox`;
    return readdirSync(dir).map((name) => readFileSync(`${dir}/${name}`, "utf8"));
  } catch {
    return [];
  }
}

type Query = (text: string, values?: unknown[]) => Promise<unknown>;

/** Xóa mục và bài thử theo tiền tố tên, kèm file đã tải lên cho chúng. */
export async function removeTestItems(query: Query, prefix: string) {
  await query("delete from posts where title like $1", [`${prefix}%`]);
  await query("delete from items where title like $1", [`${prefix}%`]);
  await query(
    `delete from files f where f.storage_key like 'tai-len/%'
       and not exists (select 1 from item_images i where i.file_id = f.id)
       and not exists (select 1 from items i where i.file_id = f.id)
       and not exists (select 1 from posts p where p.cover_file_id = f.id)
       and not exists (select 1 from post_files p where p.file_id = f.id)`,
  );
}
