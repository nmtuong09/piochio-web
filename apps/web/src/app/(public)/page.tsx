import { fakeParam } from "@/dev/fake";
import type { SearchParams } from "@/features/catalog/filters";
import { marketItems } from "@/mock";
import { AiBand } from "./_home/ai-band";
import { AudienceAndNews, TryQuestion } from "./_home/bottom";
import { GradesAndTop, Hero } from "./_home/hero";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <>
      <Hero />
      <GradesAndTop items={marketItems()} />
      <AiBand />
      <TryQuestion />
      <AudienceAndNews hidePosts={fakeParam(params.tt) === "trong"} />
    </>
  );
}
