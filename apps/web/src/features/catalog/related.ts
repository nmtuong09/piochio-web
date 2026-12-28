import type { Item } from "@/mock";

/** Ba mục cùng cấp và cùng môn hoặc lĩnh vực, dùng nhiều đứng trước. */
export function relatedItems(item: Item, candidates: Item[]): Item[] {
  const topics = (one: Item): string[] => [...one.subjects, ...one.areas];
  return candidates
    .filter(
      (other) =>
        other.slug !== item.slug &&
        other.grades.some((grade) => item.grades.includes(grade)) &&
        topics(other).some((topic) => topics(item).includes(topic)),
    )
    .sort((a, b) => b.useCount - a.useCount)
    .slice(0, 3);
}
