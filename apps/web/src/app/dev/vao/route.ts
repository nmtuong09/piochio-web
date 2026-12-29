/** Chỉ để duyệt giao diện và kiểm luồng: đổi vai rồi mở đúng màn. Bản chạy thật trả 404. */
import { listMembers, SAMPLE_MEMBERS, SAMPLE_TEACHERS } from "@piochio/adapters";
import { type NextRequest, NextResponse } from "next/server";
import { isProduction } from "@/env";
import { server } from "@/server/context";
import { auth } from "@/server/session";

export async function GET(request: NextRequest) {
  if (isProduction) return new NextResponse(null, { status: 404 });
  // Đọc yêu cầu trước khi đọc cấu hình, để Next không dựng sẵn đường dẫn này lúc build.
  const { searchParams } = request.nextUrl;
  const { db, env } = server();
  if (!env.DEV_LOGIN) return new NextResponse(null, { status: 404 });
  const to = searchParams.get("to") ?? "/";
  const role = searchParams.get("vai") ?? "khach";
  // Chỉ chuyển tới đường dẫn trong trang này.
  const path = to.startsWith("/") && !to.startsWith("//") && !to.includes("\\") ? to : "/";

  // Vai nhóm và giáo viên là đăng nhập thử thật; khách thì đóng phiên.
  let email: string | undefined;
  if (role === "nhom" || role === "quantri") {
    const wanted = SAMPLE_MEMBERS.filter((one) => role === "nhom" || "isAdmin" in one);
    const samples = new Set(wanted.map((one) => one.email));
    email = (await listMembers(db)).find((one) => samples.has(one.email))?.email;
    if (!email) return new NextResponse("Chạy pnpm db:seed trước.", { status: 409 });
  } else if (role === "gv") {
    email = SAMPLE_TEACHERS[0].email;
  }
  const signedIn = email
    ? await auth().api.devSignIn({
        body: { email, consent: true, teacher: role === "gv" },
        headers: request.headers,
        asResponse: true,
      })
    : await auth().api.signOut({ headers: request.headers, asResponse: true });

  // Location tương đối để giữ nguyên tên máy đang mở (localhost hay 127.0.0.1).
  const response = new NextResponse(null, { status: 303, headers: { Location: encodeURI(path) } });
  for (const cookie of signedIn.headers.getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}
