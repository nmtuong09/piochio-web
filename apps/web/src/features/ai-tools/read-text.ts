/** Đọc chữ trong tệp Word (.docx) hoặc .txt ngay trên máy, không thêm thư viện. */

/** Loại tệp đọc được chữ. */
export const READABLE = ".docx,.txt,.md";
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const u16 = (view: DataView, at: number) => view.getUint16(at, true);
const u32 = (view: DataView, at: number) => view.getUint32(at, true);

/** Lấy một tệp con trong gói zip, đi theo mục lục ở cuối gói. */
async function unzip(buffer: ArrayBuffer, wanted: string): Promise<string | null> {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && u32(view, end) !== 0x06054b50) end--;
  if (end < 0) return null;
  const decoder = new TextDecoder();
  let at = u32(view, end + 16);
  for (let i = 0; i < u16(view, end + 10); i++) {
    const nameLength = u16(view, at + 28);
    const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
    if (name === wanted) {
      const local = u32(view, at + 42);
      const start = local + 30 + u16(view, local + 26) + u16(view, local + 28);
      const data = new Uint8Array(buffer, start, u32(view, at + 20));
      if (u16(view, at + 10) === 0) return decoder.decode(data);
      const inflated = new Blob([data])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(inflated).text();
    }
    at += 46 + nameLength + u16(view, at + 30) + u16(view, at + 32);
  }
  return null;
}

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

/** Chữ trong `word/document.xml`: mỗi đoạn một dòng. */
export function wordText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br\/>|<\/w:p>/g, "\n")
    .replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<[^>]+>/g, "$1")
    .replace(/&(lt|gt|amp|quot|apos);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** `null` là không đọc được: sai loại, hỏng, hoặc không có chữ. */
export async function readText(name: string, data: Blob): Promise<string | null> {
  try {
    const lower = name.toLowerCase();
    if (lower.endsWith(".txt") || lower.endsWith(".md")) return (await data.text()).trim() || null;
    if (!lower.endsWith(".docx")) return null;
    const xml = await unzip(await data.arrayBuffer(), "word/document.xml");
    return (xml && wordText(xml)) || null;
  } catch {
    return null;
  }
}
