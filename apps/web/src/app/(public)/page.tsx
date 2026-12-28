import { fakeParam } from "@/dev/fake";
import type { SearchParams } from "@/features/catalog/filters";
import { getMarket } from "@/server/catalog";
import { AiBand } from "./_home/ai-band";
import { AudienceAndNews, TryQuestion } from "./_home/bottom";
import { GradesAndTop, Hero } from "./_home/hero";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { rows: top, facets } = await getMarket({}, { current: 1, size: 6 });
  return (
    <>
      <Hero />
      <GradesAndTop facets={facets} top={top} />
      <AiBand />
      <TryQuestion />
      <AudienceAndNews hidePosts={fakeParam(params.tt) === "trong"} />
    </>
  );
}
