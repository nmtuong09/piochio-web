import type { Metadata, Viewport } from "next";
import { Baloo_2, Be_Vietnam_Pro, Playpen_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "@/styles/globals.css";

const baloo = Baloo_2({
  subsets: ["vietnamese", "latin"],
  weight: ["700", "800"],
  variable: "--font-baloo",
});
const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "600", "800"],
  variable: "--font-be-vietnam",
});
const playpen = Playpen_Sans({
  subsets: ["vietnamese", "latin"],
  weight: "500",
  variable: "--font-playpen",
});

export const metadata: Metadata = {
  title: { default: "Piochio", template: "%s · Piochio" },
  description: "Trò chơi, thí nghiệm, học liệu và công cụ AI cho giáo viên Việt Nam.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${baloo.variable} ${beVietnam.variable} ${playpen.variable}`}>
      <body>{children}</body>
    </html>
  );
}
