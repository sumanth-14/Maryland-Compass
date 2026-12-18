import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { PAGE_DESCRIPTION } from "@/components/landing/copy";
import "./globals.css";

// Atkinson Hyperlegible was designed for low-vision readers, so it carries all body text.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Maryland Compass",
  description: PAGE_DESCRIPTION,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffc82e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} h-full antialiased`}>
      <body className="min-h-dvh flex flex-col bg-white text-ink">{children}
        <Analytics />
      </body>
    </html>
  );
}
