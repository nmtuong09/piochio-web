"use client";

import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { LinkButton } from "@/ui/button";

const LOGIN = "/dang-nhap";
const loginHref = (pathname: string, search = "") => {
  // Đang ở trang đăng nhập thì giữ trang cần quay lại đã có, không quay lại chính trang này.
  const back = pathname === LOGIN ? new URLSearchParams(search).get("quay") : pathname + search;
  return back ? `${LOGIN}?quay=${encodeURIComponent(back)}` : LOGIN;
};

/** Link tới trang đăng nhập, nhớ trang đang xem để quay lại (FR-TK-01). */
export function LoginLink({
  children = "Đăng nhập",
  ...props
}: Omit<ComponentProps<typeof LinkButton>, "href">) {
  const pathname = usePathname();
  const router = useRouter();
  // Phần sau dấu "?" chỉ đọc lúc bấm.
  const go = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    router.push(loginHref(location.pathname, location.search));
  };
  return (
    <LinkButton {...props} href={loginHref(pathname)} onClick={go}>
      {children}
    </LinkButton>
  );
}
