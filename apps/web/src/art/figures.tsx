import { capArt } from "./mau/art.js";
import { aiNV, banVo, canhLon, capNV, dauNV, nv, svg } from "./mau/nhanvat.js";
import { StaticSvg } from "./static-svg";

const labMascot = () =>
  svg(
    "-64 -156 150 160",
    nv("cs", 0, 0, 1.05, { khan: 0, kinh: 1, tt: [-40, -100], tp: [26, -52] }),
  );

/** Nhân vật và cảnh vẽ lớn của bản mẫu. */
export const HeroScene = () => <StaticSvg markup={canhLon()} />;
export const GradeScene = ({ grade }: { grade: string }) => (
  <StaticSvg markup={capArt[grade] ?? ""} />
);
export const GradeFriends = ({ grade }: { grade: string }) => (
  <StaticSvg markup={capNV[grade]?.() ?? ""} />
);
export const GradeFace = ({ grade }: { grade: string }) => <StaticSvg markup={dauNV(grade)} />;
export const Audience = ({ who }: { who: "co" | "hs" | "ph" }) => (
  <StaticSvg markup={aiNV[who]()} />
);
export const Mascot = ({ pose = "nghi", className }: { pose?: string; className?: string }) => (
  <StaticSvg markup={banVo(pose, className)} />
);
export const LabMascot = () => <StaticSvg markup={labMascot()} />;
