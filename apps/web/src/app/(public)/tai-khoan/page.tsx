import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, getViewer } from "@/app/viewer";
import { fakeParam } from "@/dev/fake";
import { isProduction, readPublicEnv } from "@/env";
import { DeleteAccount, SignOut } from "@/features/account/account-actions";
import { FilmList } from "@/features/account/film-list";
import { CreditBox } from "@/features/ai-tools/credit-box";
import { mockFilms } from "@/mock/account";
import { server } from "@/server/context";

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
  const state = fakeParam((await searchParams).tt);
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
        <CreditBox
          credits={viewer.kind === "teacher" ? viewer.creditsLeft : server().env.AI_WEEKLY_CREDITS}
        />
        <div style={{ marginTop: 32 }}>
          <SignOut />
        </div>
        {/* Phim thật có từ G9; tới lúc đó bản chạy thật không hiện phim mẫu. */}
        <FilmList films={isProduction || state === "trong" ? [] : mockFilms} />
        {viewer.kind === "teacher" ? (
          <DeleteAccount contactEmail={readPublicEnv().CONTACT_EMAIL} />
        ) : (
          <p className="phu" style={{ marginTop: 44 }}>
            Tài khoản thành viên nhóm không tự xóa được. Nhờ người code gỡ quyền thành viên trước.
          </p>
        )}
      </div>
    </div>
  );
}
