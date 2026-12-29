import type { ReactNode } from "react";
import type { Experiment, Item, Post } from "@/data/types";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";
import { ItemAction } from "./item-action";
import { ItemBody } from "./item-body";
import { ItemGrid } from "./item-grid";
import { ItemHead } from "./item-head";

function Related({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <section className="khoi">
      <div className="hang">
        <h2>Có thể thầy cô cần</h2>
      </div>
      <ItemGrid items={items} />
    </section>
  );
}

export function HiddenItem({ related }: { related: Item[] }) {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <EmptyState
          level={1}
          title="Mục này không còn trên chợ"
          text="Nhóm đã gỡ mục này. Thầy cô xem thử vài mục cùng loại bên dưới."
        >
          <LinkButton href="/cho">Về chợ</LinkButton>
        </EmptyState>
      </div>
      <Related items={related} />
    </Wrap>
  );
}

export function ItemDetail({
  item,
  experiments,
  guide,
  related,
  reviews,
  favorite,
  preview,
}: {
  preview?: ReactNode;
  item: Item;
  experiments: Experiment[];
  guide: Pick<Post, "slug" | "title"> | undefined;
  related: Item[];
  reviews: ReactNode;
  favorite?: ReactNode;
}) {
  return (
    <>
      <ItemHead item={item} favorite={favorite} />
      <Wrap className="codinh">
        <div className="than">
          <ItemBody item={item} experiments={experiments} guide={guide} preview={preview} />
          {reviews}
        </div>
        {item.type !== "livestream" && <Related items={related} />}
        <div className="dinh">
          <ItemAction item={item} wide />
        </div>
      </Wrap>
    </>
  );
}
