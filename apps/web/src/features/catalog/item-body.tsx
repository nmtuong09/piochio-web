import Link from "next/link";
import type { Experiment, Item, Post } from "@/data/types";
import { UseLink } from "@/lib/use-link";

function betaText(item: Item) {
  if (item.toolKey === "video") {
    return "Phim do AI dựng, thầy cô xem lại lời đọc và kiến thức trước khi chiếu.";
  }
  return `Chưa có giáo viên ${item.betaSubject} soát lại nội dung. Thầy cô xem trước khi dùng, đừng lấy kết quả để chấm điểm.`;
}

export function ItemBody({
  item,
  experiments,
  guide,
}: {
  item: Item;
  experiments: Experiment[];
  guide: Pick<Post, "slug" | "title"> | undefined;
}) {
  return (
    <>
      {item.betaSubject !== null && (
        <div className="bao v">
          <p>
            <b>Đây là bản thử.</b> {betaText(item)}
          </p>
        </div>
      )}
      {item.description.length > 0 && (
        <>
          <h2>Mục này có gì</h2>
          {item.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </>
      )}
      {experiments.length > 0 && (
        <>
          <h2>Các thí nghiệm</h2>
          <ul className="dstn">
            {experiments.map((experiment) => (
              <li key={experiment.id}>
                <UseLink use={item} href={`/cho/${item.slug}/mo?tn=${experiment.slug}`}>
                  {experiment.name}
                </UseLink>
                <span>{experiment.question}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {guide && (
        <>
          <h2>Hướng dẫn</h2>
          <p>
            <Link className="dam" href={`/blog/${guide.slug}`}>
              {guide.title}
            </Link>
          </p>
        </>
      )}
      <h2>Thông tin</h2>
      <p>
        Đăng ngày {item.publishedAt.split("-").reverse().join("/")}.{" "}
        {item.betaSubject !== null
          ? "Nội dung có AI hỗ trợ soạn."
          : "Mục đã có một thành viên khác xem lại trước khi đăng."}
        {(item.hasAiContent || item.callsAi) &&
          item.betaSubject === null &&
          " Một phần nội dung do AI tạo, thầy cô kiểm tra lại trước khi dùng."}
      </p>
    </>
  );
}
