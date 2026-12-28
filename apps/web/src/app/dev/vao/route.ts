/** Chỉ để duyệt giao diện và kiểm luồng: đổi vai rồi mở đúng màn. Bản chạy thật trả 404. */
import { listMembers, SAMPLE_MEMBERS } from "@piochio/adapters";
import { type NextRequest, NextResponse } from "next/server";
import { isProduction } from "@/env";
import { server } from "@/server/context";
import { auth, DEV_ROLE_COOKIE } from "@/server/session";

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

  // Vai nhóm là đăng nhập thử thật; vai khác thì đóng phiên.
  let signedIn: Response;
  if (role === "nhom") {
    const emails = new Set(SAMPLE_MEMBERS.map((one) => one.email));
    const member = (await listMembers(db)).find((one) => emails.has(one.email));
    if (!member) return new NextResponse("Chạy pnpm db:seed trước.", { status: 409 });
    signedIn = await auth().api.devSignIn({
      body: { email: member.email, consent: true },
      headers: request.headers,
      asResponse: true,
    });
  } else {
    signedIn = await auth().api.signOut({ headers: request.headers, asResponse: true });
  }

  // Location tương đối để giữ nguyên tên máy đang mở (localhost hay 127.0.0.1).
  const response = new NextResponse(null, { status: 303, headers: { Location: encodeURI(path) } });
  for (const cookie of signedIn.headers.getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }
  response.cookies.set(DEV_ROLE_COOKIE, role, { path: "/", sameSite: "lax" });
  return response;
}
