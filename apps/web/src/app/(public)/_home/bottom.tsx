import { Audience, Mascot } from "@/art/figures";
import { toPostCard } from "@/features/blog/post-view";
import { BoatTeaser } from "@/features/player/boat-teaser";
import { publishedPosts } from "@/mock";
import { quizzes } from "@/mock/quizzes";
import { LinkButton } from "@/ui/button";
import { PostCard } from "@/ui/cards";
import { Wrap } from "@/ui/layout";

export function TryQuestion() {
  const question = quizzes.thuyen[0];
  if (!question) return null;
  return (
    <section className="dai">
      <Wrap>
        <div>
          <h2>Thử một câu nhé!</h2>
          <p className="lead">
            Trả lời đúng thì thuyền đỏ vượt lên. Cả lớp chơi chung trên máy chiếu, hoặc mỗi bạn một
            máy.
          </p>
          <div className="ban">
            <Mascot pose="vui" />
          </div>
        </div>
        <BoatTeaser question={question} href="/cho/dua-thuyen-hang-dang-thuc/mo" />
      </Wrap>
    </section>
  );
}

const AUDIENCES = [
  {
    theme: "th",
    who: "co",
    title: "Thầy cô",
    text: "Chọn game hợp bài, chiếu lên lớp hoặc gửi link cho học sinh.",
  },
  {
    theme: "pt",
    who: "hs",
    title: "Học sinh",
    text: "Mở link là chơi. Không phải khai tên, lớp hay tạo tài khoản.",
  },
  {
    theme: "cs",
    who: "ph",
    title: "Phụ huynh",
    text: "Xem trước ai làm, con học được gì và có dùng AI không.",
  },
] as const;

export function AudienceAndNews({ hidePosts }: { hidePosts: boolean }) {
  const [lead, ...rest] = publishedPosts().slice(0, 3);
  return (
    <Wrap>
      <section className="khoi">
        <div className="hang">
          <h2>Dành cho ai?</h2>
        </div>
        <div className="ai3">
          {AUDIENCES.map((audience) => (
            <div key={audience.who} className={audience.theme}>
              <h3>{audience.title}</h3>
              <p>{audience.text}</p>
              <Audience who={audience.who} />
            </div>
          ))}
        </div>
      </section>
      {!hidePosts && lead && (
        <section className="khoi">
          <div className="hang giua">
            <h2>Mới trên blog</h2>
            <LinkButton href="/blog" variant="outline">
              Xem tất cả bài
            </LinkButton>
          </div>
          <div className="blog3">
            <PostCard post={toPostCard(lead)} size="lon" />
            <div className="cot">
              {rest.map((post) => (
                <PostCard key={post.slug} post={toPostCard(post)} size="ngang" />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="khoi">
        <div className="bangden">
          <div>
            <h2>Chưa thấy thứ mình cần?</h2>
            <p>Kể cho nhóm nhé. Ý nào nhiều thầy cô nhắc tới thì làm trước.</p>
            <LinkButton href="/gui-nhu-cau" variant="yellow" size="large">
              Gửi nhu cầu
            </LinkButton>
          </div>
          <ul className="phan tay">
            <li>
              Game ôn bảng tuần hoàn cho cả lớp<small>KHTN, THCS</small>
            </li>
            <li>
              Tranh truyện khổ lớn về gia đình<small>Ngôn ngữ, Mầm non</small>
            </li>
            <li>
              Đề 15 phút phần phân thức<small>Toán, THCS</small>
            </li>
          </ul>
        </div>
      </section>
    </Wrap>
  );
}
