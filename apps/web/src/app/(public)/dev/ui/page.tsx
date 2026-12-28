import { POST_CATEGORIES } from "@piochio/contracts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isProduction } from "@/env";
import { toItemCard } from "@/features/catalog/item-view";
import { formatDate, marketItems, publishedExperiments, publishedPosts } from "@/mock";
import { LinkButton } from "@/ui/button";
import { ExperimentCard, ItemCard, PostCard, ToolCard } from "@/ui/cards";
import { EmptyState } from "@/ui/empty-state";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { CardSkeletonGrid } from "@/ui/skeleton";
import { Samples } from "./samples";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Thành phần" };

export default function UiPage() {
  if (isProduction) notFound();
  const [item] = marketItems();
  const [sample] = publishedPosts();
  const post = sample && {
    href: `/blog/${sample.slug}`,
    art: sample.art,
    category: POST_CATEGORIES[sample.category],
    title: sample.title,
    summary: sample.summary,
    date: formatDate(sample.publishedAt),
  };
  const [experiment] = publishedExperiments();
  return (
    <Wrap>
      <div className="dautrang">
        <h1>Thành phần</h1>
        <p>Chỉ có khi chạy trên máy. Đầu trang, chân trang là của chính trang này.</p>
      </div>
      <Breadcrumb trail={[{ label: "Chợ", href: "/cho" }, { label: "Đường dẫn" }]} />
      <Samples />
      <h2>Thẻ</h2>
      <div className="luoi">
        {item && <ItemCard item={toItemCard(item)} />}
        {post && <PostCard post={post} />}
        <ToolCard
          href="/cong-cu"
          theme="cs"
          art="soan-bai"
          title="Thẻ công cụ"
          input="Tên bài, môn, lớp"
          output="File Word"
        />
        {experiment && (
          <ExperimentCard
            href="/cong-cu?phan=tn"
            theme="ly"
            art={experiment.art}
            subject="Vật lí"
            question={experiment.question}
            name={experiment.name}
            adjustable={experiment.adjustable}
            grades="THCS"
            isTrial
          />
        )}
      </div>
      <h2>Đang tải</h2>
      <CardSkeletonGrid label="Đang tải danh sách" count={3} />
      <h2>Trống hoặc lỗi</h2>
      <EmptyState title="Chuyên mục này chưa có bài" text="Nhóm đang viết.">
        <LinkButton href="/blog">Xem tất cả bài</LinkButton>
      </EmptyState>
    </Wrap>
  );
}
