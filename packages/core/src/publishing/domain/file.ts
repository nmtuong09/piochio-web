/** Loại file xét bằng nội dung, không tin đuôi file (kế hoạch 7.3). Không nhận SVG, file có macro. */
export type UploadKind = "image" | "document" | "app_html";
export type Sniffed = { kind: UploadKind; mime: string; extension: string };

export const UPLOAD_LIMITS: Record<UploadKind, number> = {
  image: 2 * 1024 * 1024,
  document: 20 * 1024 * 1024,
  app_html: 20 * 1024 * 1024,
};

const OFFICE = {
  "word/": {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extension: "docx",
  },
  "ppt/": {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: "pptx",
  },
} as const;

const startsWith = (bytes: Uint8Array, head: number[], at = 0) =>
  head.every((byte, index) => bytes[at + index] === byte);

/** Tên các file trong ZIP, đọc từ mục lục ở cuối file. */
function zipNames(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = new TextDecoder();
  // Dấu kết thúc mục lục nằm trong 64 KB cuối.
  for (let end = bytes.length - 22; end >= Math.max(0, bytes.length - 65_557); end -= 1) {
    if (view.getUint32(end, true) !== 0x06054b50) continue;
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const names: string[] = [];
    for (let i = 0; i < count; i += 1) {
      if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) return [];
      const length = view.getUint16(at + 28, true);
      names.push(text.decode(bytes.subarray(at + 46, at + 46 + length)));
      at += 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return names;
  }
  return [];
}

export function sniffFile(bytes: Uint8Array): Sniffed | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { kind: "image", mime: "image/jpeg", extension: "jpg" };
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: "image", mime: "image/png", extension: "png" };
  }
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [87, 69, 66, 80], 8)) {
    return { kind: "image", mime: "image/webp", extension: "webp" };
  }
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { kind: "document", mime: "application/pdf", extension: "pdf" };
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    const names = zipNames(bytes);
    if (!names.includes("[Content_Types].xml")) return null;
    if (names.some((name) => name.toLowerCase().endsWith("vbaproject.bin"))) return null;
    const folder = (["word/", "ppt/"] as const).find((f) => names.some((n) => n.startsWith(f)));
    return folder ? { kind: "document", ...OFFICE[folder] } : null;
  }
  const head = new TextDecoder()
    .decode(bytes.subarray(0, 4096))
    .replace(/^\uFEFF/, "")
    .replace(/^(\s|<!--[\s\S]*?-->)+/, "");
  if (/^(<!doctype html|<html)[\s>]/i.test(head)) {
    return { kind: "app_html", mime: "text/html", extension: "html" };
  }
  return null;
}
