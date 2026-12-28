"use client";

import { useEffect } from "react";
import { markUsed } from "./mark-used";

export function UsedMarker({ slug }: { slug: string }) {
  useEffect(() => markUsed(slug), [slug]);
  return null;
}
