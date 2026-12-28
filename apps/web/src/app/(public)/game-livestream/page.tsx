import type { Metadata } from "next";
import { ItemGrid } from "@/features/catalog/item-grid";
import { publishedItems } from "@/mock";
import { Wrap } from "@/ui/layout";

export const metadata: Metadata = { title: "Game cho livestream" };

export default function LivestreamPage() {
  return (
    <Wrap>
      <div className="dautrang">
        <h1>Game cho livestream</h1>
        <p>Dành cho người livestream trên TikTok, để riêng khỏi chợ của thầy cô.</p>
      </div>
      <h2 className="sr">Danh sách game</h2>
      <ItemGrid items={publishedItems().filter((item) => item.type === "livestream")} />
    </Wrap>
  );
}
