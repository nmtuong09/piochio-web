import { fakeParam } from "@/dev/fake";
import type { SearchParams } from "@/features/catalog/filters";
import { getPostCards } from "@/server/blog";
import { getLivestreamItems, getMarket, getPublishedItems } from "@/server/catalog";
import { AiBand } from "./_home/ai-band";
import { AudienceAndNews, TryQuestion } from "./_home/bottom";
import { GradesAndTop, Hero } from "./_home/hero";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { rows: top, facets } = await getMarket({}, { current: 1, size: 6 });
  const posts = fakeParam(params.tt) === "trong" ? [] : await getPostCards({ limit: 3 });
  const hasLivestream = (await getLivestreamItems()).length > 0;
  const [boat] = await getPublishedItems(["dua-thuyen-hang-dang-thuc"]);
  return (
    <>
      <Hero />
      <GradesAndTop facets={facets} top={top} hasLivestream={hasLivestream} />
      <AiBand />
      <TryQuestion href={boat && `/cho/${boat.slug}/mo`} />
      <AudienceAndNews posts={posts} />
    </>
  );
}
