import { findDownload, isFavorite } from "@piochio/adapters";
import { canSeeItem } from "@piochio/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActor, getViewer } from "@/app/viewer";
import { FavoriteButton } from "@/features/catalog/favorite-button";
import { HiddenItem, ItemDetail } from "@/features/catalog/item-detail";
import { ItemPreview } from "@/features/catalog/item-preview";
import { ItemReviews } from "@/features/community/item-reviews";
import { getItem, getItemExperiments, getRelated } from "@/server/catalog";
import { reviewViews } from "@/server/community-views";
import { server } from "@/server/context";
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
  const saved =
    viewer.kind === "guest" ? undefined : await isFavorite(server().db, await getActor(), item.id);
  // Học liệu chỉ có đường link thì không có file để xem.
  const file = item.type === "material" ? await findDownload(server().db, item.id) : undefined;
  return (
    <ItemDetail
      preview={file && <ItemPreview key={item.id} id={item.id} title={item.title} />}
      favorite={
        item.status === "published" && (
          <FavoriteButton key={item.id} itemId={item.id} slug={slug} saved={saved} />
        )
      }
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
