import Link from "next/link";
import { FooterWave } from "@/art/footer-wave";
import { Logo } from "@/art/logo";

const link = "inline-block py-1.5 underline underline-offset-3";

export function Footer({
  contactEmail,
  showTeamLink,
}: {
  contactEmail: string;
  showTeamLink: boolean;
}) {
  return (
    <>
      <FooterWave />
      <footer className="bg-action-dark text-white [&_:focus-visible]:outline-accent">
        <div className="page-width grid gap-4.5 pt-10 pb-11 sm:grid-cols-[1.6fr_1fr_1fr] sm:gap-8">
          <div>
            <Link
              href="/"
              className="flex items-center gap-2 font-display text-[26px] font-extrabold no-underline sm:text-[30px]"
            >
              <Logo className="size-9 shrink-0" onDark />
              Piochio
            </Link>
            <p className="max-w-[30em]">
              Trò chơi, thí nghiệm, học liệu và công cụ AI cho giáo viên, do nhóm Piochio làm và
              chọn.
            </p>
          </div>
          <ul>
            <li>
              <Link href="/gioi-thieu" className={link}>
                Giới thiệu
              </Link>
            </li>
            <li>
              <Link href="/dieu-khoan" className={link}>
                Điều khoản sử dụng
              </Link>
            </li>
            <li>
              <Link href="/du-lieu-ca-nhan" className={link}>
                Dữ liệu cá nhân
              </Link>
            </li>
          </ul>
          <div>
            <p className="font-semibold">Liên hệ</p>
            <a href={`mailto:${contactEmail}`} className={`${link} break-all`}>
              {contactEmail}
            </a>
            <p className="text-sm">Báo nội dung vi phạm qua email này.</p>
            {showTeamLink && (
              <Link href="/dang-nhap" className={`${link} text-sm`}>
                Dành cho nhóm
              </Link>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}
