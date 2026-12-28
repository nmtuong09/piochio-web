import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/app/viewer";
import { HiddenItem, ItemDetail } from "@/features/catalog/item-detail";
import { relatedItems } from "@/features/catalog/related";
import { ItemReviews } from "@/features/community/item-reviews";
import { findItem, findPost, marketItems, publishedExperiments } from "@/mock";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = findItem((await params).slug);
  return item?.status === "published" ? { title: item.title, description: item.summary } : {};
}

export default async function ItemPage({ params }: Props) {
  const { slug } = await params;
  const item = findItem(slug);
  const viewer = await getViewer();
  // Nháp chỉ thành viên nhóm xem trước được.
  if (!item || (item.status === "draft" && viewer.kind !== "member")) notFound();
  const related = relatedItems(item, marketItems());
  if (item.status === "hidden") return <HiddenItem related={related} />;
  const guide = item.guide ? findPost(item.guide) : undefined;
  return (
    <ItemDetail
      item={item}
      experiments={publishedExperiments().filter((experiment) => experiment.item === slug)}
      guide={guide?.status === "published" ? guide : undefined}
      related={related}
      reviews={
        <ItemReviews
          slug={slug}
          itemTitle={item.title}
          isApp={item.type !== "material"}
          viewer={viewer}
        />
      }
    />
  );
}
