import type { Metadata } from "next";
import { ItemGrid } from "@/features/catalog/item-grid";
import { getLivestreamItems } from "@/server/catalog";
import { Wrap } from "@/ui/layout";

export const metadata: Metadata = { title: "Game cho livestream" };

export const instant = false;

export default async function LivestreamPage() {
  const items = await getLivestreamItems();
  return (
    <Wrap>
      <div className="dautrang">
        <h1>Game cho livestream</h1>
        <p>Dành cho người livestream trên TikTok, để riêng khỏi chợ của thầy cô.</p>
      </div>
      <h2 className="sr">Danh sách game</h2>
      <ItemGrid items={items} />
    </Wrap>
  );
}
