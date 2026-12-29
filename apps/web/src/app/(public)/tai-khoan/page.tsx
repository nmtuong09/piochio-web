import { listFavorites } from "@piochio/adapters";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getActor, getSession, getViewer } from "@/app/viewer";
import { fakeParam } from "@/dev/fake";
import { readPublicEnv } from "@/env";
import { DeleteAccount, SignOut } from "@/features/account/account-actions";
import { FilmList } from "@/features/account/film-list";
import { CreditBox } from "@/features/ai-tools/credit-box";
import { ai } from "@/server/ai";
import { server } from "@/server/context";
import { video } from "@/server/video";
import { LinkButton } from "@/ui/button";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tt?: string }>;
}) {
  const viewer = await getViewer();
  const { account } = await getSession();
  if (viewer.kind === "guest" || !account) redirect("/dang-nhap?quay=%2Ftai-khoan");
  const found = await ai().credits(await getActor());
  const credits = found.ok ? found.value : undefined;
  const state = fakeParam((await searchParams).tt);
  const films = video();
  const favorites = await listFavorites(server().db, await getActor());
  const mine = films.enabled && state !== "trong" ? await films.list(account.id) : [];
  return (
    <div className="w">
      <div className="hep">
        <div className="dautrang">
          <h1 tabIndex={-1}>Tài khoản</h1>
          {/* Email dài không có chỗ ngắt nên phải cho xuống dòng giữa chữ. */}
          <p style={{ overflowWrap: "anywhere" }}>
            {account.name}, {account.email}
          </p>
        </div>
        {credits && (
          <CreditBox credits={credits.left} total={credits.total} resetAt={credits.resetAt} />
        )}
        <div className="hang" style={{ marginTop: 32 }}>
          <LinkButton href="/bai-cua-toi">Bài của tôi</LinkButton>
          <SignOut />
        </div>
        <section style={{ marginTop: 44 }}>
          <h2>Mục yêu thích</h2>
          {favorites.length === 0 ? (
            <p className="phu" style={{ marginTop: 6 }}>
              Chưa có mục nào. Bấm "Lưu vào yêu thích" ở trang của một mục trên chợ.
            </p>
          ) : (
            <ul className="viec" style={{ marginTop: 14 }}>
              {favorites.map((one) => (
                <li key={one.slug}>
                  <Link href={`/cho/${one.slug}`}>{one.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {films.enabled && (
          <FilmList
            films={mine.filter((film) => !["failed", "cancelled"].includes(film.status))}
            now={server().clock.now().getTime()}
          />
        )}
        {viewer.kind === "teacher" ? (
          <DeleteAccount contactEmail={readPublicEnv().CONTACT_EMAIL} />
        ) : (
          <p className="phu" style={{ marginTop: 44 }}>
            Tài khoản thành viên nhóm không tự xóa được. Nhờ người phụ trách kỹ thuật gỡ quyền thành
            viên trước.
          </p>
        )}
      </div>
    </div>
  );
}
