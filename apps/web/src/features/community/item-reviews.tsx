"use client";

import type { RatingInput } from "@piochio/contracts";
import { useState } from "react";
import { type MockRating, ratingsFor } from "@/mock/community-feedback";
import type { Viewer } from "@/ui/viewer";
import { RatingButton } from "./rating-button";
import { ReportLink } from "./report-link";

const stars = (count: number) => "★".repeat(count) + "☆".repeat(5 - count);

function Summary({ ratings }: { ratings: MockRating[] }) {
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
  slug,
  itemTitle,
  isApp,
  viewer,
}: {
  slug: string;
  itemTitle: string;
  isApp: boolean;
  viewer: Viewer;
}) {
  const [ratings, setRatings] = useState(() => ratingsFor(slug));
  // Mỗi thầy cô một đánh giá: gửi lại thì thay cái cũ.
  const send = ({ stars: count, text }: RatingInput) => {
    const mine = { name: "Cô Hạnh [mẫu]", stars: count, text, mine: true };
    setRatings((list) =>
      list.some((r) => r.mine) ? list.map((r) => (r.mine ? mine : r)) : [mine, ...list],
    );
  };
  return (
    <>
      <h2>Đánh giá</h2>
      <Summary ratings={ratings} />
      <RatingButton slug={slug} itemTitle={itemTitle} isApp={isApp} viewer={viewer} onSend={send} />
      <ul className="danhgia" style={{ padding: 0 }}>
        {ratings.map((rating) => (
          <li key={`${rating.name}-${rating.mine ?? false}`}>
            <span className="sao" role="img" aria-label={`${rating.stars} trên 5 sao`}>
              {stars(rating.stars)}
            </span>{" "}
            <b>{rating.name}</b>
            {rating.text && <p>{rating.text}</p>}
          </li>
        ))}
      </ul>
      <ReportLink viewer={viewer} subject={itemTitle} label="Báo cáo mục này" />
    </>
  );
}
