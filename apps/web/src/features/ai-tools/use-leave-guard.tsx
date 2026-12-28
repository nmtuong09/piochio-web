"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";

/**
 * Nhắc lưu khi rời trang mà bản soạn chưa tải về (FR-MSB-03, FR-DE-03). Đóng thẻ, tải lại: hộp hỏi
 * của trình duyệt. Bấm link trong trang: hộp hỏi của trang.
 */
export function useLeaveGuard(unsaved: boolean) {
  const [target, setTarget] = useState<string>();
  const router = useRouter();
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      const plain = !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0;
      if (!link?.href || !plain || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const to = new URL(link.href);
      // Link nhảy trong cùng trang thì không mất gì.
      if (to.origin !== location.origin || (to.pathname === location.pathname && to.hash)) return;
      event.preventDefault();
      event.stopPropagation();
      setTarget(to.pathname + to.search + to.hash);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);
  return (
    <Dialog
      open={target !== undefined}
      onClose={() => setTarget(undefined)}
      title="Rời trang mà chưa tải bản này?"
    >
      <p>Trang không lưu bản soạn. Thầy cô rời đi thì bản này mất.</p>
      <div className="hang">
        <Button onClick={() => setTarget(undefined)}>Ở lại</Button>
        <Button variant="outline" onClick={() => target && router.push(target)}>
          Rời trang
        </Button>
      </div>
    </Dialog>
  );
}
