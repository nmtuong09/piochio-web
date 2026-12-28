/**
 * Dựng một chuỗi `<svg>…</svg>` của bản mẫu thành phần tử svg thật, không thêm thẻ bọc
 * (CSS bản mẫu chọn theo `.khung > svg`). Chỉ dùng cho tranh tĩnh của mình.
 */
const SVG = /^<svg([^>]*)>([\s\S]*)<\/svg>$/;
const ATTRIBUTE = /([\w-]+)="([^"]*)"/g;
const PROP_NAMES: Record<string, string> = {
  class: "className",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
};

export function StaticSvg({ markup }: { markup: string }) {
  const match = SVG.exec(markup.trim());
  if (!match) return null;
  const props: Record<string, string> = {};
  for (const [, name = "", value = ""] of (match[1] ?? "").matchAll(ATTRIBUTE)) {
    if (value) props[PROP_NAMES[name] ?? name] = value;
  }
  // biome-ignore lint/security/noDangerouslySetInnerHtml: tranh tĩnh viết trong repo, không có dữ liệu người dùng
  return <svg {...props} dangerouslySetInnerHTML={{ __html: match[2] ?? "" }} />;
}
