import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { Snowfall } from "@/components/Snowfall";
import { ru } from "@/lib/i18n/ru";
import "./globals.css";

export const metadata: Metadata = {
  title: ru.appName,
  description: ru.tagline,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#EEF2FA] selection:text-[#1B3573]">
        <Snowfall variant="subtle" />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
