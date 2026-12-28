import { canSeeItem } from "@piochio/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActor, getViewer } from "@/app/viewer";
import { HiddenItem, ItemDetail } from "@/features/catalog/item-detail";
import { ItemReviews } from "@/features/community/item-reviews";
import { getItem, getItemExperiments, getRelated } from "@/server/catalog";
import { reviewViews } from "@/server/community-views";
import { shareMeta } from "@/server/share-meta";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getItem((await params).slug);
  if (found?.item.status !== "published") return {};
  const { slug, title, summary, art } = found.item;
  return shareMeta({ path: `/cho/${slug}`, title, description: summary, image: art });
}

export default async function ItemPage({ params }: Props) {
  const { slug } = await params;
  const found = await getItem(slug);
  const viewer = await getViewer();
  if (!found || !canSeeItem(found.item.status, viewer)) notFound();
  const { item, guide } = found;
  const related = await getRelated(item);
  if (item.status === "hidden") return <HiddenItem related={related} />;
  return (
    <ItemDetail
      item={item}
      experiments={await getItemExperiments(item.id)}
      guide={guide}
      related={related}
      reviews={
        <ItemReviews
          {...(await reviewViews(item.id, await getActor()))}
          itemId={item.id}
          slug={slug}
          itemTitle={item.title}
          isApp={item.type !== "material"}
          viewer={viewer}
        />
      }
    />
  );
}
