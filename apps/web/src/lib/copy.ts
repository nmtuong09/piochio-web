/** Chép chữ vào bộ nhớ tạm. Trả false khi trình duyệt không cho. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyBySelection(text);
  }
}

/** Trình duyệt trong Facebook, Zalo thường thiếu `navigator.clipboard`: bôi đen rồi chép kiểu cũ. */
function copyBySelection(text: string): boolean {
  const focused = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;opacity:0";
  // Hộp thoại đang mở thì mọi thứ bên ngoài không nhận con trỏ.
  (focused?.closest("dialog") ?? document.body).append(field);
  field.focus();
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {}
  field.remove();
  if (focused instanceof HTMLElement) focused.focus();
  return copied;
}
