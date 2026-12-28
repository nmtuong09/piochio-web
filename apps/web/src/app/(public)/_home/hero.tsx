import { GRADES, type Grade, gradeTheme } from "@piochio/contracts";
import Link from "next/link";
import { GradeScene, HeroScene } from "@/art/figures";
import type { Item } from "@/data/types";
import { ItemGrid } from "@/features/catalog/item-grid";
import { LinkButton } from "@/ui/button";
import { Wrap } from "@/ui/layout";

export function Hero() {
  return (
    <section className="hero">
      <Wrap>
        <h1>Hôm nay lớp mình chơi gì?</h1>
        <p>
          Game, thí nghiệm và học liệu mở là dùng, không cần tài khoản. Cần soạn bài thì có AI làm
          giúp bản đầu.
        </p>
        <search>
          <form className="timkiem" action="/cho" method="get">
            <label className="sr" htmlFor="q0">
              Tìm trong chợ
            </label>
            <input id="q0" type="search" name="q" placeholder="Hằng đẳng thức, hình khối…" />
            <button type="submit" className="nut">
              Tìm
            </button>
          </form>
        </search>
        <p className="thu">
          <Link href="/cho?q=phân số">phân số</Link>
          <Link href="/cho?q=thoi tiet">thời tiết</Link>
          <Link href="/cho?mon=anh">Tiếng Anh</Link>
        </p>
      </Wrap>
      <HeroScene />
    </section>
  );
}

export function GradesAndTop({
  facets,
  top,
  hasLivestream,
}: {
  facets: { grades: string[] }[];
  top: Item[];
  hasLivestream: boolean;
}) {
  const grades = (Object.keys(GRADES) as Grade[])
    .map((code) => ({ code, total: facets.filter((item) => item.grades.includes(code)).length }))
    .filter((grade) => grade.total > 0);
  return (
    <Wrap>
      <section className="khoi">
        <div className="hang">
          <h2>Thầy cô dạy cấp nào?</h2>
        </div>
        <div className="cap">
          {grades.map(({ code, total }) => (
            <Link key={code} className={gradeTheme([code])} href={`/cho?cap=${code}`}>
              <span>
                {GRADES[code]}
                <small>{total} mục</small>
              </span>
              <GradeScene grade={code} />
            </Link>
          ))}
        </div>
      </section>
      <section className="khoi">
        <div className="hang giua">
          <h2>Được dùng nhiều</h2>
          <LinkButton href="/cho" variant="outline">
            Xem cả chợ
          </LinkButton>
        </div>
        <ItemGrid items={top} />
        {hasLivestream && (
          <p className="phu">
            Khu riêng cho người livestream:{" "}
            <Link href="/game-livestream">Xem game cho livestream</Link>
          </p>
        )}
      </section>
    </Wrap>
  );
}
