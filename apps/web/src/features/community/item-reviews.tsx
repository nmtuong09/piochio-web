"use client";

import type { Viewer } from "@/ui/viewer";
import { RatingButton } from "./rating-button";
import { ReportLink } from "./report-link";

const stars = (count: number) => "★".repeat(count) + "☆".repeat(5 - count);

export type RatingView = {
  id: string;
  name: string;
  stars: number;
  text: string;
  mine: boolean;
};

function Summary({ ratings }: { ratings: RatingView[] }) {
  if (ratings.length < 3) return <p className="phu">Chưa đủ đánh giá để hiện điểm.</p>;
  const average = ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length;
  return (
    <p className="hang">
      <b style={{ fontSize: 30 }}>
        {average.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
      </b>
      <span className="sao" aria-hidden="true">
        {stars(Math.round(average))}
      </span>
      <span className="phu">{ratings.length} đánh giá</span>
    </p>
  );
}

/** Khối "Đánh giá" và "Báo cáo mục này" ở trang chi tiết. */
export function ItemReviews({
  itemId,
  slug,
  itemTitle,
  isApp,
  viewer,
  ratings,
  used,
}: {
  itemId: string;
  slug: string;
  itemTitle: string;
  isApp: boolean;
  viewer: Viewer;
  ratings: RatingView[];
  used: boolean;
}) {
  const mine = ratings.find((rating) => rating.mine);
  return (
    <>
      <h2>Đánh giá</h2>
      <Summary ratings={ratings} />
      <RatingButton
        itemId={itemId}
        slug={slug}
        itemTitle={itemTitle}
        isApp={isApp}
        viewer={viewer}
        used={used}
        mine={mine && { stars: mine.stars, text: mine.text }}
      />
      <ul className="danhgia" style={{ padding: 0 }}>
        {ratings.map((rating) => (
          <li key={rating.id}>
            <span className="sao" role="img" aria-label={`${rating.stars} trên 5 sao`}>
              {stars(rating.stars)}
            </span>{" "}
            <b>{rating.name}</b>
            {rating.text && <p>{rating.text}</p>}
          </li>
        ))}
      </ul>
      <ReportLink viewer={viewer} target={{ itemId }} subject={itemTitle} label="Báo cáo mục này" />
    </>
  );
}
