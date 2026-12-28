/** Bình luận và đánh giá giả của bản mẫu. */
import data from "./community.json";

export type MockComment = {
  id: number;
  name: string;
  text: string;
  date: string;
  mine?: boolean;
  hidden?: boolean;
};

export type MockRating = { name: string; stars: number; text: string; mine?: boolean };

type Raw = {
  comments: Record<string, { n: string; t: string; d: string }[] | undefined>;
  ratings: Record<string, { n: string; s: number; t: string }[] | undefined>;
};

const raw: Raw = data;

export const commentsFor = (slug: string): MockComment[] =>
  (raw.comments[slug] ?? []).map((c, id) => ({ id, name: c.n, text: c.t, date: c.d }));

export const ratingsFor = (slug: string): MockRating[] =>
  (raw.ratings[slug] ?? []).map((r) => ({ name: r.n, stars: r.s, text: r.t }));
