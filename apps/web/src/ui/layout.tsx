import Link from "next/link";
import type { ReactNode } from "react";

/** Khung nội dung rộng tối đa 1160px (lớp `.w` của bản mẫu). */
export function Wrap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`w ${className}`.trim()}>{children}</div>;
}

export function Breadcrumb({ trail }: { trail: { label: string; href?: string }[] }) {
  return (
    <nav className="vun" aria-label="Đường dẫn">
      {trail.map((step, index) => (
        <span key={step.label}>
          {index > 0 && " › "}
          {step.href ? <Link href={step.href}>{step.label}</Link> : step.label}
        </span>
      ))}
    </nav>
  );
}
