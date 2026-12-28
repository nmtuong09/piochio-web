"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTeam } from "./store";

export function TeamNav() {
  const pathname = usePathname();
  const { needs, reports } = useTeam();
  const links = [
    { href: "/nhom", label: "Nhu cầu", count: needs.filter((need) => !need.seen).length },
    { href: "/nhom/bao-cao", label: "Báo cáo", count: reports.filter((r) => !r.decision).length },
    { href: "/nhom/muc", label: "Mục trên chợ", count: 0 },
    { href: "/nhom/bai", label: "Bài blog", count: 0 },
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
