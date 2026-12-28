import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";
import { LoginLink } from "@/ui/login-link";

export function WorkshopGate({ game }: { game?: string | undefined }) {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <EmptyState
          level={1}
          pose="vui"
          title="Đăng nhập để mở Xưởng game"
          text="Xưởng dùng AI để chọn trò theo lời cô gõ, nên cần tài khoản để đếm lượt."
        >
          <LoginLink size="large" />
          {game && (
            <LinkButton href={`/cho/${game}`} variant="outline" size="large">
              Chơi trò có sẵn
            </LinkButton>
          )}
        </EmptyState>
      </div>
    </Wrap>
  );
}
