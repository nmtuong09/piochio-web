"use client";

import { useEffect } from "react";
import { markUsed } from "@/lib/record-use";

export function UsedMarker({ slug }: { slug: string }) {
  useEffect(() => markUsed(slug), [slug]);
  return null;
}
