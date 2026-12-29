import Link from "next/link";
import { Mascot } from "@/art/figures";
import type { Item } from "@/data/types";
import { aiToolCards } from "@/mock/ai-tools";
import { ToolCard } from "@/ui/cards";
import { Wrap } from "@/ui/layout";

const LAB_HREF = "/cong-cu?phan=tn#phan-tn";
const published = (items: Item[]) =>
  aiToolCards.flatMap((card) => {
    const item = items.find((one) => one.toolKey === card.toolKey);
    return item ? [{ ...card, item }] : [];
  });

export const hasAiTools = (items: Item[]) => published(items).length > 0;

function Card({ tool }: { tool: ReturnType<typeof published>[number] }) {
  return (
    <ToolCard
      href={`/cho/${tool.item.slug}`}
      title={tool.name}
      input={tool.input}
      output={tool.output}
      theme={tool.theme}
      art={tool.item.art}
      isTrial={tool.item.betaSubject !== null}
    />
  );
}

/** Đầu trang Công cụ AI và thẻ các công cụ, phòng thí nghiệm đứng thứ ba (D-13). */
export function ToolHub({ experiments, items }: { experiments: number; items: Item[] }) {
  const all = published(items);
  const film = all.find((tool) => tool.toolKey === "video");
  const tools = all.filter((tool) => tool !== film);
  const beforeLab = tools.filter((tool) => tool.toolKey !== "game-workshop");
  const afterLab = tools.filter((tool) => tool.toolKey === "game-workshop");
  const jump = (list: typeof tools) =>
    list.map((tool) => (
      <Link key={tool.toolKey} href={`/cho/${tool.item.slug}/mo`}>
        {tool.name}
      </Link>
    ));
  return (
    <>
      <section className="dauCC">
        <Wrap>
          <div>
            <h1 tabIndex={-1}>Công cụ AI</h1>
            <p>Thầy cô nói mình cần gì, AI làm bản đầu, thầy cô sửa rồi mang đi dạy.</p>
            <nav className="nhaycc" aria-label="Các công cụ">
              {jump(beforeLab)}
              {experiments > 0 && <Link href={LAB_HREF}>Phòng thí nghiệm</Link>}
              {jump(film ? [...afterLab, film] : afterLab)}
            </nav>
          </div>
          <Mascot pose="vui" />
        </Wrap>
      </section>
      <Wrap>
        <h2 className="sr">Các công cụ</h2>
        <div className="luoi cc4">
          {beforeLab.map((tool) => (
            <Card key={tool.toolKey} tool={tool} />
          ))}
          {experiments > 0 && (
            <ToolCard
              href={LAB_HREF}
              title="Phòng thí nghiệm"
              inputLabel="Thầy cô chọn"
              input="Môn và câu hỏi muốn thử"
              output="Thí nghiệm mở được ngay"
              action={`Xem ${experiments} thí nghiệm`}
              theme="lv"
              art="tam-van"
            />
          )}
          {afterLab.map((tool) => (
            <Card key={tool.toolKey} tool={tool} />
          ))}
        </div>
        {film && (
          <div className="ccphim">
            <Card tool={film} />
          </div>
        )}
        <p className="ghicc">
          <Link href="/cau-lenh">Câu lệnh AI mẫu</Link> ·{" "}
          <Link href="/soan-mam-non">Soạn kế hoạch hoạt động mầm non</Link>
        </p>
        <p className="phu ghicc">
          Phòng thí nghiệm mở là dùng. Các công cụ còn lại cần đăng nhập để đếm lượt.
        </p>
      </Wrap>
    </>
  );
}
