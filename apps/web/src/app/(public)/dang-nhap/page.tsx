import { isInAppBrowser, safeBackPath } from "@piochio/contracts";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Art } from "@/art/art";
import { fakeParam } from "@/dev/fake";
import { LoginForm } from "@/features/account/login-form";
import { LoginNotice } from "@/features/account/login-notice";
import { server } from "@/server/context";
import { Wrap } from "@/ui/layout";
import { devSignIn, devTeacherSignIn, googleSignIn } from "./actions";
import { PROBLEMS } from "./problems";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Đăng nhập" };

const FAILED = "Chưa đăng nhập được. Thầy cô thử lại.";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ tt?: string | string[]; loi?: string; error?: string; quay?: string }>;
}) {
  const query = await searchParams;
  const state = fakeParam(query.tt);
  const inApp = state === "nhung" || isInAppBrowser((await headers()).get("user-agent") ?? "");
  const { DEV_LOGIN: dev, MEMBERS_ONLY: trial } = server().env;
  return (
    <Wrap>
      <div className="dn">
        <div>
          <h1>Đăng nhập</h1>
          <p className="phu" style={{ margin: "10px 0 20px" }}>
            {trial
              ? "Trang đang chạy thử. Thành viên nhóm Piochio đăng nhập để xem."
              : "Cần tài khoản khi dùng công cụ AI, bình luận hoặc báo cáo. Dùng game và tải học liệu thì không cần."}
          </p>
          {inApp ? (
            <LoginNotice />
          ) : (
            <LoginForm
              google={googleSignIn}
              dev={dev ? devSignIn : undefined}
              devTeacher={dev ? devTeacherSignIn : undefined}
              back={safeBackPath(query.quay)}
              problem={query.loi ? (PROBLEMS[query.error ?? ""] ?? FAILED) : ""}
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
