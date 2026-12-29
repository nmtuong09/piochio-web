"use client";

import { DRAFT_PREFIX } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendAccount } from "@/lib/send-account";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { showToast } from "@/ui/toast";

/** Đóng phiên trên máy chủ. Trả false khi chưa đóng được. */
async function closeSession() {
  try {
    const response = await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Xóa nháp trên máy rồi về trang chủ. */
function useLeave() {
  const router = useRouter();
  return (message: string) => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(DRAFT_PREFIX)) localStorage.removeItem(key);
      }
    } catch {}
    router.push("/");
    router.refresh();
    showToast(message);
  };
}

export function SignOut() {
  const leave = useLeave();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const signOut = async () => {
    setFailed(false);
    setSending(true);
    const closed = await closeSession();
    setSending(false);
    if (closed) return leave("Đã đăng xuất");
    setFailed(true);
  };
  return (
    <>
      <Button variant="outline" aria-busy={sending} disabled={sending} onClick={signOut}>
        Đăng xuất
      </Button>
      {/* Giữ trên trang, không báo thoáng qua: máy dùng chung mà tưởng đã đăng xuất thì nguy hiểm. */}
      {failed && (
        <p className="loi" role="alert" style={{ marginTop: 12 }}>
          Chưa đăng xuất được, tài khoản vẫn đang mở trên máy này. Thầy cô kiểm tra mạng rồi bấm
          lại.
        </p>
      )}
    </>
  );
}

export function DeleteAccount({ contactEmail }: { contactEmail: string }) {
  const leave = useLeave();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const remove = async () => {
    setSending(true);
    const failed = await sendAccount("/api/account");
    setSending(false);
    if (failed) return showToast(failed);
    // Phiên đã mất cùng tài khoản; bước này chỉ gỡ cookie, không được cũng không sao.
    await closeSession();
    leave("Đã xóa tài khoản");
  };
  return (
    <section style={{ marginTop: 44, borderTop: "2px solid var(--muc)", paddingTop: 22 }}>
      <h2>Xóa tài khoản</h2>
      <p style={{ margin: "10px 0" }}>
        Mất hẳn: tên, email, lời xác nhận, số lượt AI, bài đã lưu, mục yêu thích và phim đã làm.
      </p>
      <p style={{ marginBottom: 10 }}>
        Vẫn còn: bình luận, đánh giá và báo cáo đã gửi, nhưng không còn tên thầy cô.
      </p>
      <p style={{ marginBottom: 18, overflowWrap: "anywhere" }}>
        Email thầy cô ghi ở trang Gửi nhu cầu không nằm trong tài khoản nên không xóa theo. Muốn xóa
        thì viết tới {contactEmail}.
      </p>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Xóa tài khoản
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Xóa tài khoản này?">
        <p>Không khôi phục được. Tên, email, bài đã lưu và số lượt AI bị xóa ngay.</p>
        <div className="hang">
          <Button variant="danger" aria-busy={sending} disabled={sending} onClick={remove}>
            Xóa tài khoản
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Giữ lại
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
