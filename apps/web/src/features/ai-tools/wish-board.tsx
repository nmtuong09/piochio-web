import { nv, svg, vo } from "@/art/mau/nhanvat.js";
import { StaticSvg } from "@/art/static-svg";
import { LinkButton } from "@/ui/button";
import { Wrap } from "@/ui/layout";

const scene = () =>
  svg(
    "0 0 280 170",
    nv("thay", 80, 176, 1.05, { ao: "var(--vang)", tp: [42, -104] }) + vo(200, 166, 1.15),
  );

export function WishBoard() {
  return (
    <Wrap>
      <section className="khoi">
        <div className="bangden">
          <div>
            <h2>Thầy cô muốn AI làm giúp việc gì nữa?</h2>
            <p>
              Làm slide, chấm bài, hay việc nào đang mất nhiều giờ nhất. Nhóm xem hết rồi chọn việc
              làm tiếp.
            </p>
            <LinkButton href="/gui-nhu-cau" variant="yellow" size="large">
              Gửi nhu cầu
            </LinkButton>
          </div>
          <StaticSvg markup={scene()} />
        </div>
      </section>
    </Wrap>
  );
}
