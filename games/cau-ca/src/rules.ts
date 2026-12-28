// Tách vần của một tiếng, để kiểm mỗi câu có đúng một con cá đúng.

const INITIALS =
  /^(ngh|ch|gh|gi|kh|ng|nh|ph|qu|th|tr|b|c|d|đ|g|h|k|l|m|n|p|q|r|s|t|v|x)(?=[\p{L}])/u;
/** Huyền, ngã, sắc, hỏi, nặng. Dấu mũ, dấu trăng, dấu móc là một phần của chữ. */
const TONES = /[\u0300\u0303\u0301\u0309\u0323]/g;

export function rimeOf(word: string): string {
  const plain = word.toLocaleLowerCase("vi").normalize("NFD").replace(TONES, "").normalize("NFC");
  return plain.replace(INITIALS, "");
}
