import Link from "next/link";
import { FooterWave } from "@/art/footer-wave";
import { Logo } from "@/art/icon";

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
      <footer className="chan">
        <div className="w">
          <div>
            <Link href="/" className="logo">
              <Logo />
              Piochio
            </Link>
            <p className="phu" style={{ maxWidth: "30em" }}>
              Trò chơi, thí nghiệm, học liệu và công cụ AI cho giáo viên, do nhóm Piochio làm và
              chọn.
            </p>
          </div>
          <ul>
            <li>
              <Link href="/gioi-thieu">Giới thiệu</Link>
            </li>
            <li>
              <Link href="/dieu-khoan">Điều khoản sử dụng</Link>
            </li>
            <li>
              <Link href="/du-lieu-ca-nhan">Dữ liệu cá nhân</Link>
            </li>
          </ul>
          <div>
            <p className="dam">Liên hệ</p>
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            <p className="phu nho">Báo nội dung vi phạm qua email này.</p>
            {showTeamLink && (
              <Link href="/dang-nhap" className="nho">
                Dành cho nhóm
              </Link>
            )}
          </div>
        </div>
      </footer>
    </>
  );
}
