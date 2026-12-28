import Link from "next/link";
import { Art } from "@/art/art";
import { LabMascot } from "@/art/figures";
import { findItem, publishedExperiments } from "@/mock";
import { aiToolCards } from "@/mock/ai-tools";
import { LinkButton } from "@/ui/button";
import { ToolCard } from "@/ui/cards";
import { Wrap } from "@/ui/layout";

const LAB_HIGHLIGHTS = ["phong-thi-nghiem-luc", "phong-thi-nghiem-dia-hinh"];

/** Bốn công cụ theo thứ tự cố định, chỉ hiện cái đã đăng; kèm phòng thí nghiệm. */
export function AiBand() {
  const tools = aiToolCards.flatMap((card) => {
    const item = findItem(card.slug);
    return item?.status === "published" ? [{ ...card, item }] : [];
  });
  const experiments = publishedExperiments().length;
  if (tools.length === 0 && experiments === 0) return null;
  return (
    <section className="khoiCC">
      <Wrap>
        <div className="hang giua">
          <div>
            <h2>Để AI làm giúp bản đầu</h2>
            <p>Thầy cô nói mình cần gì, nhận bản nháp, rồi sửa theo ý mình.</p>
          </div>
          <LinkButton href="/cong-cu" variant="yellow">
            Xem công cụ AI
          </LinkButton>
        </div>
        <div className="luoi cc4">
          {tools.map(({ slug, name, input, output, theme, item }) => (
            <ToolCard
              key={slug}
              href={`/cho/${slug}`}
              title={name}
              input={input}
              output={output}
              theme={theme}
              art={item.art}
              isTrial={item.betaSubject !== null}
            />
          ))}
        </div>
        {experiments > 0 && (
          <div className="tnnho">
            <div className="dautn">
              <div>
                <h3>Phòng thí nghiệm</h3>
                <p>Học sinh đoán trước, rồi kéo, xoay, đổi số xem điều gì xảy ra.</p>
                <LinkButton href="/cong-cu?phan=tn" variant="yellow">
                  Xem {experiments} thí nghiệm
                </LinkButton>
              </div>
              <LabMascot />
            </div>
            <div className="haitn">
              {LAB_HIGHLIGHTS.flatMap((slug) => findItem(slug) ?? []).map((item) => (
                <Link key={item.slug} href={`/cho/${item.slug}`}>
                  <div>
                    <Art name={item.art} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </Wrap>
    </section>
  );
}
