import Link from "next/link";
import { buttonVariants } from "@/ui/button-variants";

export default function NotFound() {
  return (
    <main className="page-width py-20 text-center">
      <h1>Không tìm thấy trang này</h1>
      <p className="mt-3 text-ink-soft">
        Đường dẫn có thể đã đổi. Thầy cô quay về trang chủ rồi tìm lại nhé.
      </p>
      <Link href="/" className={`${buttonVariants()} mt-6`}>
        Về trang chủ
      </Link>
    </main>
  );
}
