"use client";

import { ErrorView } from "@/app/_shell/error-view";
import "@/styles/globals.css";

/** Lưới đỡ cuối: khung chung của trang cũng hỏng. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="vi">
      <body>
        <title>Chưa mở được trang · Piochio</title>
        <main>
          <ErrorView retry={retry} />
        </main>
      </body>
    </html>
  );
}
