import type { Metadata } from "next";
import { fakeParam } from "@/dev/fake";
import { parseFilters, type SearchParams } from "@/features/catalog/filters";
import type { ListState } from "@/features/catalog/market-results";
import { MarketView } from "@/features/catalog/market-view";
import { marketItems } from "@/mock";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Chợ ứng dụng và học liệu" };

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const state = fakeParam(params.tt) as ListState;
  return <MarketView items={marketItems()} filters={parseFilters(params)} state={state} />;
}
