import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/app/viewer";
import { HiddenItem, ItemDetail } from "@/features/catalog/item-detail";
import { ItemReviews } from "@/features/community/item-reviews";
import { getExperiments, getItem, getRelated } from "@/server/catalog";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getItem((await params).slug);
  if (found?.item.status !== "published") return {};
  return { title: found.item.title, description: found.item.summary };
}

export default async function ItemPage({ params }: Props) {
  const { slug } = await params;
  const found = await getItem(slug);
  const viewer = await getViewer();
  // Nháp chỉ thành viên nhóm xem trước được.
  if (!found || (found.item.status === "draft" && viewer.kind !== "member")) notFound();
  const { item, guide } = found;
  const related = await getRelated(item);
  if (item.status === "hidden") return <HiddenItem related={related} />;
  const experiments = await getExperiments();
  return (
    <ItemDetail
      item={item}
      experiments={experiments.filter((experiment) => experiment.item === slug)}
      guide={guide}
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
