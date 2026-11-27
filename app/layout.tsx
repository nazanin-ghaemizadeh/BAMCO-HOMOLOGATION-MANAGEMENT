import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "سامانه مدیریت همولوگیشن | خودروسازان بم",
  description: "مدیریت مقررات، تأیید نوع و تغییرات مهندسی خودرو",
  icons: { icon: "/assets/mark.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
