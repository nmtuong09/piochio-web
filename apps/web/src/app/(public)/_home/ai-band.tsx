import Link from "next/link";
import { Art } from "@/art/art";
import { LabMascot } from "@/art/figures";
import { aiToolCards } from "@/mock/ai-tools";
import { getExperiments, getToolItems } from "@/server/catalog";
import { LinkButton } from "@/ui/button";
import { ToolCard } from "@/ui/cards";
import { Wrap } from "@/ui/layout";

/** Bốn công cụ theo thứ tự cố định, chỉ hiện cái đã đăng; kèm phòng thí nghiệm. */
export async function AiBand() {
  const [published, allExperiments] = await Promise.all([getToolItems(), getExperiments()]);
  const tools = aiToolCards.flatMap((card) => {
    const item = published.find((one) => one.toolKey === card.toolKey);
    return item ? [{ ...card, item }] : [];
  });
  const experiments = allExperiments.length;
  const labs = published.filter((item) => item.appGroup === "lab").slice(0, 2);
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
          {tools.map(({ toolKey, name, input, output, theme, item }) => (
            <ToolCard
              key={toolKey}
              href={`/cho/${item.slug}`}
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
              {labs.map((item) => (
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
