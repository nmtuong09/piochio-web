import { SiteShell } from "@/app/_shell/site-shell";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";

export default function NotFound() {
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
