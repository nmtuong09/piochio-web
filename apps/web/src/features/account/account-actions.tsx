"use client";

import { DRAFT_PREFIX } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { showToast } from "@/ui/toast";

/** Đăng xuất giả: xóa nháp trên máy và cookie vai thử. */
function useLeave(roleCookie: string) {
  const router = useRouter();
  return (message: string) => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(DRAFT_PREFIX)) localStorage.removeItem(key);
      }
    } catch {}
    // biome-ignore lint/suspicious/noDocumentCookie: cookie vai thử, Cookie Store API chưa đủ trình duyệt
    document.cookie = `${roleCookie}=khach; path=/`;
    router.push("/");
    router.refresh();
    showToast(message);
  };
}

export function SignOut({ roleCookie }: { roleCookie: string }) {
  const leave = useLeave(roleCookie);
  return (
    <Button variant="outline" onClick={() => leave("Đã đăng xuất")}>
      Đăng xuất
    </Button>
  );
}

export function DeleteAccount({ roleCookie }: { roleCookie: string }) {
  const leave = useLeave(roleCookie);
  const [open, setOpen] = useState(false);
  return (
    <section style={{ marginTop: 44, borderTop: "2px solid var(--muc)", paddingTop: 22 }}>
      <h2>Xóa tài khoản</h2>
      <p style={{ margin: "10px 0" }}>Mất hẳn: tên, email, lời xác nhận và số lượt AI.</p>
      <p style={{ marginBottom: 18 }}>
        Vẫn còn: bình luận, đánh giá và báo cáo đã gửi, nhưng không còn tên thầy cô.
      </p>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Xóa tài khoản
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Xóa tài khoản này?">
        <p>Không khôi phục được. Tên, email và số lượt AI bị xóa ngay.</p>
        <div className="hang">
          <Button variant="danger" onClick={() => leave("Đã xóa tài khoản")}>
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
