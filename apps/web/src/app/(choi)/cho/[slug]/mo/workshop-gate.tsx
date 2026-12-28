import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";

export function WorkshopGate() {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <EmptyState
          level={1}
          pose="vui"
          title="Đăng nhập để mở Xưởng game"
          text="Xưởng dùng AI để chọn trò theo lời cô gõ, nên cần tài khoản để đếm lượt."
        >
          <LinkButton href="/dang-nhap" size="large">
            Đăng nhập
          </LinkButton>
          <LinkButton href="/cho/cho-ban-an" variant="outline" size="large">
            Chơi trò có sẵn
          </LinkButton>
        </EmptyState>
      </div>
    </Wrap>
  );
}
