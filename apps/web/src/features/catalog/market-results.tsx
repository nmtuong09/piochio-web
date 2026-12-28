import Link from "next/link";
import type { Item } from "@/data/types";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { CardSkeletonGrid } from "@/ui/skeleton";
import { type Filters, marketHref } from "./filters";
import { ItemGrid } from "./item-grid";

export type ListState = "tai" | "loi" | "trong" | undefined;

export function MarketResults({
  rows,
  total,
  pages,
  current,
  filters,
  state,
}: {
  rows: Item[];
  total: number;
  pages: number;
  current: number;
  filters: Filters;
  state: ListState;
}) {
  if (state === "tai") return <CardSkeletonGrid label="Đang tải danh sách" />;
  if (state === "loi") {
    return (
      <EmptyState
        title="Chưa tải được danh sách"
        text="Mạng có thể đang chập chờn. Thầy cô thử lại nhé."
      >
        <LinkButton href="/cho">Thử lại</LinkButton>
      </EmptyState>
    );
  }
  if (state === "trong") {
    return (
      <EmptyState title="Chợ chưa có mục nào" text="Thầy cô cần gì, kể cho nhóm nhé.">
        <LinkButton href="/gui-nhu-cau">Gửi nhu cầu</LinkButton>
      </EmptyState>
    );
  }
  if (total === 0) {
    return (
      <EmptyState
        title="Chưa có mục nào khớp"
        text="Thầy cô bỏ bớt bộ lọc, hoặc kể cho nhóm thứ mình cần."
      >
        <LinkButton href="/cho">Xóa bộ lọc</LinkButton>
        <LinkButton href="/gui-nhu-cau" variant="outline">
          Gửi nhu cầu
        </LinkButton>
      </EmptyState>
    );
  }
  return (
    <>
      <h2 className="sr">Danh sách mục</h2>
      <ItemGrid items={rows} />
      {pages > 1 && (
        <nav className="trang" aria-label="Phân trang">
          {Array.from({ length: pages }, (_, i) => i + 1).map((page) => (
            <Link
              key={page}
              href={marketHref({ ...filters, trang: page })}
              aria-current={page === current ? "page" : undefined}
              aria-label={`Trang ${page}`}
            >
              {page}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
