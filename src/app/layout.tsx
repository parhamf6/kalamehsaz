import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { SITE_AUTHOR, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

import "./globals.css";
import "./styles/solver.css";
import "./styles/results.css";

const vazirmatn = localFont({
  src: "./fonts/Vazirmatn-Variable.woff2",
  display: "swap",
  variable: "--font-vazirmatn",
  weight: "100 900",
  fallback: ["Tahoma", "Arial", "sans-serif"],
});

const description = SITE_DESCRIPTION;
const pageTitle = `${SITE_NAME} | واژه‌ساز و حل وردل فارسی`;

export const metadata: Metadata = {
  title: {
    default: pageTitle,
    template: `%s | ${SITE_NAME}`,
  },
  description,
  applicationName: SITE_NAME,
  keywords: [
    "کلمه ساز",
    "کلمه‌ساز",
    "واژه ساز",
    "واژه‌ساز",
    "ساخت کلمه",
    "وردل فارسی",
    "حل وردل",
    "حل‌کننده وردل",
    "واژه‌یاب",
    "پیدا کردن کلمه",
    "کلمات پنج حرفی",
    "واژه‌نامه فارسی",
    "بازی حدس کلمه",
    "حدس کلمه",
  ],
  authors: [{ name: SITE_AUTHOR.name, url: SITE_AUTHOR.url }],
  creator: SITE_AUTHOR.name,
  category: "games",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: SITE_NAME,
    title: pageTitle,
    description,
  },
  twitter: {
    card: "summary",
    title: pageTitle,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a1511",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <a className="skip-link" href="#solver">
          رفتن به حل‌کننده
        </a>
        {children}
      </body>
    </html>
  );
}
