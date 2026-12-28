"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { recordUse } from "./record-use";

/** Liên kết mở ứng dụng: bấm thì tính một lượt dùng. */
export function UseLink({
  use,
  ...props
}: ComponentProps<typeof Link> & { use: { id: string; slug: string } }) {
  return <Link {...props} onClick={() => recordUse(use)} />;
}
