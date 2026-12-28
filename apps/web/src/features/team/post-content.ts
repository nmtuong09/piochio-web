/** Đổi nội dung mẫu (dòng chữ có dấu * và -) thành JSON của trình soạn. */
const text = (value: string) => ({ type: "text", text: value });
const paragraph = (value: string) => ({ type: "paragraph", content: [text(value)] });

export function bodyDocument(lines: string[]): Record<string, unknown> {
  const content = lines.map((line) => {
    if (line.startsWith("*")) {
      return { type: "heading", attrs: { level: 2 }, content: [text(line.slice(1))] };
    }
    if (line.startsWith("-")) {
      const rows = line.slice(1).split("|");
      return {
        type: "orderedList",
        content: rows.map((row) => ({ type: "listItem", content: [paragraph(row)] })),
      };
    }
    return paragraph(line);
  });
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}
