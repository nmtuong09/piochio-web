import { GRADES, gradeTheme, PUBLISH_STATUSES, PURPOSES } from "@piochio/contracts";
import type { ReactNode } from "react";
import { Art } from "@/art/art";
import type { Item } from "@/data/types";
import { buttonVariants } from "@/ui/button-variants";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { ShareButton } from "@/ui/share-button";
import { ItemAction } from "./item-action";
import { ItemGallery } from "./item-gallery";
import { kindLabel, subjectLabels, usageLabel } from "./item-view";

function trail(item: Item) {
  const root =
    item.type === "livestream"
      ? { label: "Game livestream", href: "/game-livestream" }
      : item.appGroup === "lab"
        ? { label: "Phòng thí nghiệm", href: "/cong-cu?phan=tn" }
        : item.appGroup === "ai_tool"
          ? { label: "Công cụ AI", href: "/cong-cu" }
          : { label: "Chợ", href: "/cho" };
  const grade = item.grades[0];
  return [
    root,
    ...(grade ? [{ label: GRADES[grade], href: `/cho?cap=${grade}` }] : []),
    { label: item.title },
  ];
}

function useNote(item: Item) {
  if (item.type === "material") {
    return item.file
      ? `File ${item.file.kind}, ${item.file.size}. Tải không cần tài khoản.`
      : "Tải không cần tài khoản.";
  }
  if (item.toolKey === "video") return "Cần đăng nhập. Mỗi thầy cô làm được 1 phim mỗi tuần.";
  if (item.appGroup === "ai_tool") return "Cần đăng nhập. Mỗi lần soạn dùng một lượt AI.";
  return "Chạy ngay trên web, không cần tài khoản.";
}

function Facts({ item }: { item: Item }) {
  const rows: [string, string][] = item.grades.length
    ? [
        ["Cấp học", item.grades.map((code) => GRADES[code]).join(", ")],
        [item.subjects.length ? "Môn" : "Lĩnh vực", subjectLabels(item).join(", ")],
        ["Dùng để", item.purposes.map((code) => PURPOSES[code]).join(", ")],
      ]
    : [["Dành cho", "Người livestream"]];
  return (
    <div className="nhanvo">
      <dl>
        {[...rows, ["Người làm", item.author]].map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd className="tay">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ItemHead({ item, favorite }: { item: Item; favorite?: ReactNode }) {
  const isApp = item.type !== "material";
  return (
    <div className={`ctnen ${gradeTheme(item.grades)}`}>
      <Wrap>
        <Breadcrumb trail={trail(item)} />
        <div className="ct">
          <ItemGallery
            use={{ id: item.id, slug: item.slug }}
            cover={<Art name={item.art} alt={`Ảnh minh họa ${item.title}`} />}
            pictures={item.images.map((image) => ({
              name: image,
              large: <Art name={image} alt={`Ảnh minh họa ${item.title}`} />,
              small: <Art name={image} />,
            }))}
            openHref={isApp ? `/cho/${item.slug}/mo` : null}
            openLabel={`${item.appGroup === "ai_tool" ? "Mở" : "Chơi"} ${item.title}`}
          />
          <div className="tin">
            <div className="hang">
              <span className="dam">{kindLabel(item)}</span>
              {item.betaSubject !== null && <span className="nhanthu">Bản thử</span>}
              {(item.hasAiContent || item.callsAi) && (
                <span className="nhanai">
                  {item.appGroup === "ai_tool" ? "Gọi AI khi dùng" : "Có nội dung AI"}
                </span>
              )}
              {item.status === "draft" && (
                <span className="tt draft">{PUBLISH_STATUSES.draft}</span>
              )}
            </div>
            <h1>{item.title}</h1>
            <p className="mota">{item.summary}</p>
            <Facts item={item} />
            <div className="hang">
              <ItemAction item={item} />
              <ShareButton path={`/cho/${item.slug}`} content={{ item_id: item.id }} />
              {/* Chỉ PDF xem được ngay trên trình duyệt; Word, PowerPoint thì phải tải. */}
              {item.type === "material" && item.file?.kind === "PDF" && (
                <a
                  className={buttonVariants({ variant: "outline", size: "large" })}
                  href={`/api/items/${item.id}/download?xem=1`}
                  target="_blank"
                  rel="noopener"
                >
                  Xem trước
                </a>
              )}
              {favorite}
            </div>
            <p className="phu nho" style={{ marginTop: 14 }}>
              {useNote(item)}
              {item.useCount > 0 && ` ${usageLabel(item.useCount)}.`}
            </p>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
