"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/art/icon";

const links = [
  { href: "/cho", label: "Chợ" },
  { href: "/cong-cu", label: "Công cụ AI" },
  { href: "/blog", label: "Blog" },
  { href: "/gui-nhu-cau", label: "Gửi nhu cầu" },
];

/** Menu chính. Màn hẹp thì gập lại sau một nút; nút này đứng cuối đầu trang. */
export function MainNav({
  showAiTools,
  aiPaths,
}: {
  showAiTools: boolean;
  /** Trang mục nằm dưới /cho nhưng thuộc mục Công cụ AI (công cụ và thí nghiệm). */
  aiPaths: string[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const inAi = aiPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const section = inAi ? "/cong-cu" : pathname;
  return (
    <>
      <nav id="menu" aria-label="Menu chính" className={open ? "mo2" : undefined}>
        {links
          .filter((link) => showAiTools || link.href !== "/cong-cu")
          .map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={section.startsWith(link.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
      </nav>
      <button
        type="button"
        className="nutmenu"
        aria-expanded={open}
        aria-controls="menu"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => setOpen(!open)}
      >
        <span style={{ width: 26 }}>
          <Icon name="menu" />
        </span>
      </button>
    </>
  );
}
