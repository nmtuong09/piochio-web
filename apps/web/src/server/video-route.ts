/** Phần chung của các API phim: công tắc tắt thì như không có đường dẫn. */
import "server-only";
import { err } from "@piochio/core";
import { z } from "zod";
import { video } from "./video";

export const jobParams = z.object({ id: z.uuid() });

export function withVideo<T>(run: (films: ReturnType<typeof video>) => T) {
  const films = video();
  return films.enabled ? run(films) : err({ code: "NOT_FOUND" as const });
}
