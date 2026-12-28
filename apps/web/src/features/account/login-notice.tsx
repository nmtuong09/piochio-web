"use client";

import { Button, LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";

/** Hai trường hợp không đăng nhập được: mở trong Facebook, Zalo; hoặc email chưa được mở. */
export function LoginNotice({ reason }: { reason: "nhung" | "ngoai" }) {
  if (reason === "ngoai") {
    return (
      <div className="bao d" role="alert">
        <h3 aria-level={2}>Email này chưa đăng nhập được</h3>
        <p>
          Trang chưa mở đăng nhập cho thầy cô. Mọi ứng dụng và học liệu hiện dùng được không cần tài
          khoản.
        </p>
        <LinkButton href="/cho" style={{ marginTop: 12 }}>
          Về chợ
        </LinkButton>
      </div>
    );
  }
  const copy = () =>
    navigator.clipboard?.writeText(`${location.origin}/dang-nhap`).then(
      () => showToast("Đã chép link"),
      () => showToast("Chưa chép được, thầy cô chép link trên thanh địa chỉ."),
    );
  return (
    <div className="bao v" role="alert">
      <h3 aria-level={2}>Mở bằng trình duyệt để đăng nhập</h3>
      <p>
        Google không cho đăng nhập trong ứng dụng này. Bấm menu ở góc màn hình, chọn mở bằng trình
        duyệt.
      </p>
      <Button variant="outline" style={{ marginTop: 12 }} onClick={copy}>
        Chép link trang này
      </Button>
    </div>
  );
}
