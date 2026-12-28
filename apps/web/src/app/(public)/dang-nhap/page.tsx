import type { Metadata } from "next";
import { Art } from "@/art/art";
import { fakeParam } from "@/dev/fake";
import { LoginForm } from "@/features/account/login-form";
import { LoginNotice } from "@/features/account/login-notice";
import { server } from "@/server/context";
import { Wrap } from "@/ui/layout";
import { devSignIn, googleSignIn } from "./actions";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ tt?: string | string[]; loi?: string }>;
}) {
  const query = await searchParams;
  const state = fakeParam(query.tt);
  return (
    <Wrap>
      <div className="dn">
        <div>
          <h1>Đăng nhập</h1>
          <p className="phu" style={{ margin: "10px 0 20px" }}>
            Cần tài khoản khi dùng công cụ AI, bình luận hoặc báo cáo. Dùng game và tải học liệu thì
            không cần.
          </p>
          {state === "nhung" || state === "ngoai" ? (
            <LoginNotice reason={state} />
          ) : (
            <LoginForm
              google={googleSignIn}
              dev={server().env.DEV_LOGIN ? devSignIn : undefined}
              failed={Boolean(query.loi)}
            />
          )}
        </div>
        <div className="tranh">
          <Art name="lop-hoc" />
        </div>
      </div>
    </Wrap>
  );
}
