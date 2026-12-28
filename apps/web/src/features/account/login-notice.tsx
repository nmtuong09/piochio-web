"use client";

import { copyText } from "@/lib/copy";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";

/** Mở trong Facebook, Zalo: Google không cho đăng nhập ở đó. */
export function LoginNotice() {
  const copy = async () =>
    showToast(
      (await copyText(location.href))
        ? "Đã chép link"
        : "Chưa chép được, thầy cô chép link trên thanh địa chỉ.",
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
