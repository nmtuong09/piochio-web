"use client";

import { Button, LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";

/** Trang hỏng giữa chừng, ví dụ mất kết nối database. */
export function ErrorView({ retry }: { retry: () => void }) {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }} role="alert">
        <EmptyState
          level={1}
          title="Chưa mở được trang này"
          text="Trang đang có lỗi. Thầy cô thử lại sau ít phút."
        >
          <Button onClick={retry}>Thử lại</Button>
          <LinkButton href="/" variant="outline">
            Trang chủ
          </LinkButton>
        </EmptyState>
      </div>
    </Wrap>
  );
}
