/** Lý do chưa đăng nhập được, theo mã máy chủ trả về. */
export const PROBLEMS: Record<string, string> = {
  NO_CONSENT: "Lần đầu đăng nhập, thầy cô đánh dấu ô đồng ý điều khoản rồi thử lại.",
  NO_TEACHER: "Tài khoản giáo viên cần đánh dấu cả hai ô. Thầy cô đánh dấu rồi thử lại.",
  NOT_MEMBER: "Trang đang chạy thử, chỉ thành viên nhóm Piochio đăng nhập được.",
};

/** Thêm `moi=1` để trang đích ghi sự kiện đăng ký. */
export function withNewMark(path: string) {
  const [before = "", hash] = path.split("#");
  const marked = `${before}${before.includes("?") ? "&" : "?"}moi=1`;
  return hash === undefined ? marked : `${marked}#${hash}`;
}
