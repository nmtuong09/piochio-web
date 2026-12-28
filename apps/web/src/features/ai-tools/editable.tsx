"use client";

import { type ElementType, useState } from "react";

/**
 * Đoạn chữ bấm vào để sửa. Chỉ nhận chữ thuần. React giữ nguyên chữ ban đầu để con trỏ
 * không nhảy khi đang gõ; giá trị mới đi ra qua `onChange`.
 */
export function Editable({
  as: Tag = "p",
  value,
  label,
  onChange,
  className,
  style,
}: {
  as?: ElementType;
  value: string;
  label: string;
  onChange: (value: string) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [initial] = useState(value);
  // Tiêu đề giữ nguyên vai tiêu đề: ô sửa là span bên trong.
  const heading = typeof Tag === "string" && /^h[1-6]$/.test(Tag);
  const Box = heading ? "span" : Tag;
  const field = (
    <Box
      className={heading ? undefined : className}
      style={heading ? undefined : style}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      onInput={(event: React.FormEvent<HTMLElement>) =>
        onChange(event.currentTarget.textContent ?? "")
      }
    >
      {initial}
    </Box>
  );
  if (!heading) return field;
  return (
    <Tag className={className} style={style}>
      {field}
    </Tag>
  );
}
