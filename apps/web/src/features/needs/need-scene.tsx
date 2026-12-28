import { nv, svg, vo } from "@/art/mau/nhanvat.js";
import { StaticSvg } from "@/art/static-svg";

/** Thầy giáo và bạn Vở bên cạnh biểu mẫu. */
export function NeedScene() {
  const markup = svg(
    "0 0 280 190",
    nv("thay", 84, 194, 1.12, { ao: "var(--vang)", tp: [44, -104] }) + vo(200, 190, 1.3),
  );
  return <StaticSvg markup={markup} />;
}
