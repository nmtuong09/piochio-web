/** Chuẩn hóa chữ để tìm: bỏ dấu, đ thành d, viết thường, gộp khoảng trắng (kế hoạch 6.1). */
export const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Giá trị cột `search_text`: tên và mô tả ngắn. */
export const searchText = (title: string, summary: string): string => plain(`${title} ${summary}`);

export const isQueryTooShort = (q: string): boolean => q.length > 0 && plain(q).length < 2;

/** Các từ phải cùng có mặt. Từ khóa dưới 2 ký tự thì coi như không tìm. */
export function queryWords(q: string): string[] {
  const text = plain(q);
  return text.length > 1 ? text.split(" ") : [];
}
