import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
});
const devanagari = localFont({
  src: "./fonts/noto-sans-devanagari.woff2",
  variable: "--font-devanagari",
  weight: "100 900",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
  title: { default: "BoloForm — Understand the form you fill", template: "%s · BoloForm" },
  description: "Speak in Hindi or Hinglish and practice filling a sample scholarship form with plain-language guidance.",
  applicationName: "BoloForm",
  icons: { icon: "/icon.svg" },
  openGraph: {
    type: "website",
    title: "BoloForm — Bolo, form bhar jaayega.",
    description: "Speak in Hindi or Hinglish. Watch a sample form fill itself, with every field explained.",
    images: ["/opengraph-image"],
  },
  twitter: { card: "summary_large_image", title: "BoloForm — Bolo, form bhar jaayega.", images: ["/opengraph-image"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
