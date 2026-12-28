/** Nhận một file người trong nhóm tải lên: kiểm, nén ảnh, lưu vào kho và bảng `files`. */
import { createHash, randomUUID } from "node:crypto";
import { type Sniffed, sniffFile, UPLOAD_LIMITS, type UploadKind } from "@piochio/core";
import sharp from "sharp";
import type { Db } from "../db/client.ts";
import { files } from "../db/schema/index.ts";
import type { FileStore } from "./local-store.ts";

export type UploadError = "TOO_BIG" | "WRONG_TYPE";

/** Ghi lại ảnh thì thông tin vị trí chụp bị bỏ; `rotate` giữ đúng chiều trước khi bỏ. */
async function recompress(bytes: Uint8Array, { mime }: Sniffed) {
  const image = sharp(bytes, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
  if (mime === "image/png") return image.png({ compressionLevel: 9 }).toBuffer();
  if (mime === "image/webp") return image.webp({ quality: 82 }).toBuffer();
  return image.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

export async function saveUpload(
  db: Db,
  store: FileStore,
  upload: { bytes: Uint8Array; name: string; kind: UploadKind },
): Promise<{ id: string; name: string; size: number } | { error: UploadError }> {
  if (upload.bytes.byteLength > UPLOAD_LIMITS[upload.kind]) return { error: "TOO_BIG" };
  const found = sniffFile(upload.bytes);
  if (found?.kind !== upload.kind) return { error: "WRONG_TYPE" };

  let { bytes } = upload;
  if (found.kind === "image") {
    try {
      bytes = await recompress(bytes, found);
    } catch {
      return { error: "WRONG_TYPE" };
    }
  }
  const storageKey = `tai-len/${randomUUID()}.${found.extension}`;
  await store.put(storageKey, bytes);
  const name = upload.name.slice(-120) || `file.${found.extension}`;
  const [row] = await db
    .insert(files)
    .values({
      storageKey,
      kind: found.kind,
      originalName: name,
      mime: found.mime,
      sizeBytes: bytes.byteLength,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    })
    .returning({ id: files.id });
  if (!row) throw new Error("Không ghi được file");
  return { id: row.id, name, size: bytes.byteLength };
}
