"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TeamNav({
  unseenNeeds,
  openReports,
  isAdmin,
}: {
  unseenNeeds: number;
  openReports: number;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const links = [
    { href: "/nhom", label: "Nhu cầu", count: unseenNeeds },
    { href: "/nhom/bao-cao", label: "Báo cáo", count: openReports },
    { href: "/nhom/hoc-lieu", label: "Học liệu", count: 0 },
    { href: "/nhom/muc", label: "Game và ứng dụng", count: 0 },
    { href: "/nhom/bai", label: "Bài blog", count: 0 },
    ...(isAdmin
      ? [
          { href: "/nhom/quan-tri", label: "Tổng quan", count: 0 },
          { href: "/nhom/tai-khoan", label: "Tài khoản", count: 0 },
          { href: "/nhom/thanh-vien", label: "Thành viên", count: 0 },
          { href: "/nhom/tinh-nang", label: "Tính năng", count: 0 },
        ]
      : []),
  ];
  return (
    <aside aria-label="Khu của nhóm">
      {links.map(({ href, label, count }) => {
        const current = href === "/nhom" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            {label}
            {count > 0 && <span className="so">{count}</span>}
          </Link>
        );
      })}
    </aside>
  );
}
