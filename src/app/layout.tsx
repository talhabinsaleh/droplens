import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-head", subsets: ["latin"] });
const body = Geist({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://droplens-7n1.pages.dev"),
  title: { default: "DropLens: find the clicks Google's AI Overviews took", template: "%s · DropLens" },
  description: "Connect Search Console and see which keywords lost clicks to Google's AI Overviews, with a client-ready report. By Talha Labs.",
  openGraph: { images: ["/og.png"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
