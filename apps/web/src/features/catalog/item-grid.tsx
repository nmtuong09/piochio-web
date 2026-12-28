import type { Item } from "@/mock";
import { ItemCard } from "@/ui/cards";
import { toItemCard } from "./item-view";

export function ItemGrid({ items }: { items: Item[] }) {
  return (
    <div className="luoi">
      {items.map((item) => (
        <ItemCard key={item.slug} item={toItemCard(item)} />
      ))}
    </div>
  );
}
