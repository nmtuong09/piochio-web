import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/app/viewer";
import { fakeParam } from "@/dev/fake";
import { DeleteAccount, SignOut } from "@/features/account/account-actions";
import { FilmList } from "@/features/account/film-list";
import { CreditBox } from "@/features/ai-tools/credit-box";
import { mockAccount, mockFilms } from "@/mock/account";
import { WEEKLY_CREDITS } from "@/mock/ai-results";
import { DEV_ROLE_COOKIE } from "@/server/session";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tt?: string }>;
}) {
  const viewer = await getViewer();
  if (viewer.kind === "guest") redirect("/dang-nhap");
  const state = fakeParam((await searchParams).tt);
  return (
    <div className="w">
      <div className="hep">
        <div className="dautrang">
          <h1 tabIndex={-1}>Tài khoản</h1>
          <p>
            {mockAccount.name}, {mockAccount.email}
          </p>
        </div>
        <CreditBox credits={viewer.kind === "teacher" ? viewer.creditsLeft : WEEKLY_CREDITS - 1} />
        <div style={{ marginTop: 32 }}>
          <SignOut roleCookie={DEV_ROLE_COOKIE} />
        </div>
        <FilmList films={state === "trong" ? [] : mockFilms} />
        <DeleteAccount roleCookie={DEV_ROLE_COOKIE} />
      </div>
    </div>
  );
}
