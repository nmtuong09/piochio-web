"use client";

import { Button, LinkButton } from "@/ui/button";
import { BodyDialog } from "./body-dialog";

/** Khách bấm việc cần tài khoản thì được mời đăng nhập. */
export function LoginDialog({
  open,
  onClose,
  action,
}: {
  open: boolean;
  onClose: () => void;
  action: string;
}) {
  return (
    <BodyDialog open={open} onClose={onClose} title={`Đăng nhập để ${action}`}>
      <p>Thầy cô đăng nhập bằng tài khoản Google, xong sẽ quay lại đúng trang này.</p>
      <div className="hang">
        <LinkButton href="/dang-nhap">Đăng nhập</LinkButton>
        <Button variant="outline" onClick={onClose}>
          Để sau
        </Button>
      </div>
    </BodyDialog>
  );
}
