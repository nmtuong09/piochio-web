import Link from "next/link";
import { Art } from "@/art/art";
import { type Experiment, findItem, type Item } from "@/mock";

const WORKSHOP = ["cho-ban-an", "goi-ban-len-thuyen", "nhay-tung-o"];

/** Sản phẩm thật chạy ở giai đoạn sau: tạm hiện ảnh chụp, hoặc ba trò của Xưởng game. */
export function PhotoView({ item, experiment }: { item: Item; experiment?: Experiment }) {
  if (item.toolKey === "game-workshop") {
    return (
      <div className="san sanh">
        <div className="xuong3">
          <h2>Đếm 5 quả táo cùng siêu nhân</h2>
          <p>Ba trò cùng luyện đếm, mỗi trò một cách chơi</p>
          <div>
            {WORKSHOP.flatMap((slug) => findItem(slug) ?? []).map((game) => (
              <Link key={game.slug} href={`/cho/${game.slug}/mo`}>
                <Art name={game.photo ?? game.art} />
                <b>{game.title}</b>
              </Link>
            ))}
          </div>
          <Art name="x-nhanvat" />
        </div>
      </div>
    );
  }
  const name = experiment?.name ?? item.title;
  const photo = experiment ? experiment.photo : item.photo;
  return (
    <div className="san sanh">
      <div className="anhthat">
        {experiment && !experiment.photo ? (
          <div className="vetam">
            <Art name={experiment.art} alt={experiment.name} />
            <h2>{experiment.question}</h2>
          </div>
        ) : (
          <Art name={photo ?? item.art} alt={`Ảnh chụp ${name}`} />
        )}
      </div>
      <p className="ghi">
        {experiment && !experiment.photo
          ? "Hình minh họa, chưa có ảnh chụp thí nghiệm này."
          : "Ảnh chụp sản phẩm của nhóm."}{" "}
        Bản thật sẽ chạy trong khung này.
      </p>
    </div>
  );
}
