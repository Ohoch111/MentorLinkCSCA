import type { Metadata } from "next";
import "katex/dist/katex.min.css";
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
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
