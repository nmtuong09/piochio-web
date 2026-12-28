import type { ReactNode } from "react";
import { Mascot } from "@/art/figures";

/** Trạng thái trống hoặc lỗi: nhân vật vở, câu giải thích và nút đi tiếp. */
export function EmptyState({
  title,
  text,
  children,
  pose = "nghi",
  level = 2,
}: {
  title: string;
  text: string;
  children?: ReactNode;
  pose?: "nghi" | "vui";
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="trong">
      <Mascot pose={pose} className="banvo" />
      <Heading>{title}</Heading>
      <p>{text}</p>
      <div className="hang">{children}</div>
    </div>
  );
}
