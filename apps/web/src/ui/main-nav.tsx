"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/cho", label: "Chợ" },
  { href: "/cong-cu", label: "Công cụ AI" },
  { href: "/blog", label: "Blog" },
  { href: "/gui-nhu-cau", label: "Gửi nhu cầu" },
];

/** Menu chính. Màn hẹp thì gập lại sau một nút; nút này đứng cuối đầu trang. */
export function MainNav({ showAiTools }: { showAiTools: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav
        id="menu"
        aria-label="Menu chính"
        className={`gap-0.5 sm:static sm:flex sm:flex-1 sm:flex-row sm:border-0 sm:p-0 max-sm:absolute max-sm:inset-x-0 max-sm:top-full max-sm:flex-col max-sm:border-b-2 max-sm:border-ink max-sm:bg-white max-sm:px-4.5 max-sm:pt-2 max-sm:pb-4 ${open ? "flex" : "hidden"}`}
      >
        {links
          .filter((link) => showAiTools || link.href !== "/cong-cu")
          .map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname.startsWith(link.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
              className="rounded-full px-3.5 py-2.5 font-display text-[17px] font-semibold whitespace-nowrap no-underline hover:bg-paper-soft aria-[current=page]:bg-action-tint aria-[current=page]:text-action max-sm:py-3.5 max-sm:text-lg sm:max-md:px-2.5 sm:max-md:text-[15px]"
            >
              {link.label}
            </Link>
          ))}
      </nav>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => setOpen(!open)}
        className="order-last grid size-11 shrink-0 cursor-pointer place-items-center sm:hidden"
      >
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="size-6.5 fill-none stroke-current stroke-2"
        >
          <path d="M3 6h14M3 10h14M3 14h14" />
        </svg>
      </button>
    </>
  );
}
