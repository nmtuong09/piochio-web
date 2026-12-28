import type { Metadata } from "next";
import { connection } from "next/server";
import { fakeParam } from "@/dev/fake";
import { PAGE_SIZE, parseFilters, type SearchParams } from "@/features/catalog/filters";
import type { ListState } from "@/features/catalog/market-results";
import { MarketView } from "@/features/catalog/market-view";
import { getMarket } from "@/server/catalog";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Chợ ứng dụng và học liệu" };

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  let state = fakeParam(params.tt) as ListState;
  await connection();
  let market: Awaited<ReturnType<typeof getMarket>> = {
    rows: [],
    facets: [],
    total: 0,
    pages: 1,
    current: 1,
  };
  try {
    market = await getMarket(filters, { current: filters.trang, size: PAGE_SIZE });
    if (market.facets.length === 0) state ??= "trong";
  } catch (error) {
    console.error("Không đọc được chợ:", error instanceof Error ? error.name : error);
    state = "loi";
  }
  return <MarketView {...market} filters={filters} state={state} />;
}
