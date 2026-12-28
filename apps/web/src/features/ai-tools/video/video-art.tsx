import { StaticSvg } from "../../../art/static-svg";
import art from "../../../art/video-art.json";

/** Tranh mẫu của kiểu hình và của từng cảnh, lấy từ bản giao diện mẫu. */
export const StyleArt = ({ code }: { code: string }) => (
  <StaticSvg markup={(art.styles as Record<string, string>)[code] ?? ""} />
);
export const SceneArt = ({ index }: { index: number }) => (
  <StaticSvg markup={art.scenes[index] ?? ""} />
);
