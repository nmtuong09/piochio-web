/** Trạng thái giả để xem từng màn như bản mẫu (`?tt=loi`). Bản chạy thật bỏ qua. */
import { isProduction } from "@/env";

export function fakeParam(value: string | string[] | undefined): string | undefined {
  if (isProduction) return undefined;
  return Array.isArray(value) ? value[0] : value;
}
