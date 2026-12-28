/** Chỉ để duyệt giao diện: đặt vai giả rồi mở đúng màn. Bản chạy thật trả 404. */
import { type NextRequest, NextResponse } from "next/server";
import { DEV_ROLE_COOKIE } from "@/app/viewer";
import { isProduction } from "@/env";

export function GET(request: NextRequest) {
  if (isProduction) return new NextResponse(null, { status: 404 });
  const { searchParams } = request.nextUrl;
  const to = searchParams.get("to") ?? "/";
  const role = searchParams.get("vai") ?? "khach";
  // Chỉ chuyển tới đường dẫn trong trang này.
  const path = to.startsWith("/") && !to.startsWith("//") && !to.includes("\\") ? to : "/";
  // Location tương đối để giữ nguyên tên máy đang mở (localhost hay 127.0.0.1).
  const response = new NextResponse(null, { status: 303, headers: { Location: encodeURI(path) } });
  response.cookies.set(DEV_ROLE_COOKIE, role, { path: "/", sameSite: "lax" });
  return response;
}
