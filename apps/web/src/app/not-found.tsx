import { headers } from "next/headers";
import { SiteShell } from "@/app/_shell/site-shell";
import { HiddenItem } from "@/features/catalog/item-detail";
import { HIDDEN_SLUG_HEADER } from "@/lib/hidden-slug";
import { getItem, getRelated } from "@/server/catalog";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";

export default async function NotFound() {
  const slug = (await headers()).get(HIDDEN_SLUG_HEADER);
  const found = slug ? await getItem(slug) : null;
  if (found?.item.status === "hidden") {
    return (
      <SiteShell>
        <HiddenItem related={await getRelated(found.item)} />
      </SiteShell>
    );
  }
  return (
    <SiteShell>
      <div style={{ paddingTop: 44 }}>
        <Wrap>
          <EmptyState
            level={1}
            title="Không tìm thấy trang này"
            text="Link có thể đã đổi hoặc gõ thiếu."
          >
            <LinkButton href="/cho">Về chợ</LinkButton>
            <LinkButton href="/" variant="outline">
              Trang chủ
            </LinkButton>
          </EmptyState>
        </Wrap>
      </div>
    </SiteShell>
  );
}
