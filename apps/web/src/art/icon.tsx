import { ic, LOGO } from "./mau/art.js";
import { StaticSvg } from "./static-svg";

export type IconName = "menu" | "loc" | "phat" | "tai" | "chia" | "lui" | "to";

export function Icon({ name }: { name: IconName }) {
  return <StaticSvg markup={ic(name)} />;
}

export function Logo() {
  return <StaticSvg markup={LOGO} />;
}
