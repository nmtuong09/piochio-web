import { POST_CATEGORIES } from "@piochio/contracts";
import Link from "next/link";
import { LinkButton } from "@/ui/button";
import { PostCard, type PostCardData } from "@/ui/cards";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";

export function BlogList({
  posts,
  category,
}: {
  posts: PostCardData[];
  category: string | undefined;
}) {
  const [first, ...rest] = posts;
  return (
    <Wrap>
      <div className="dautrang">
        <h1>Blog</h1>
        <p>Cách dùng từng game, kinh nghiệm dạy học với AI và tin của nhóm.</p>
      </div>
      <nav className="nut3" aria-label="Chuyên mục">
        <Link href="/blog" aria-current={category ? undefined : "page"}>
          Tất cả
        </Link>
        {Object.entries(POST_CATEGORIES).map(([code, label]) => (
          <Link
            key={code}
            href={`/blog?cm=${code}`}
            aria-current={category === code ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {first ? (
        <>
          <h2 className="sr">Danh sách bài</h2>
          <div className="blog3">
            <PostCard post={first} size="lon" />
            <div className="cot">
              {rest.slice(0, 2).map((post) => (
                <PostCard key={post.href} post={post} size="ngang" />
              ))}
            </div>
          </div>
          {rest.length > 2 && (
            <div className="luoi" style={{ marginTop: 44 }}>
              {rest.slice(2).map((post) => (
                <PostCard key={post.href} post={post} />
              ))}
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="Chuyên mục này chưa có bài"
          text="Nhóm đang viết. Thầy cô xem chuyên mục khác nhé."
        >
          <LinkButton href="/blog">Xem tất cả bài</LinkButton>
        </EmptyState>
      )}
    </Wrap>
  );
}
