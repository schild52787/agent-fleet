import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/BottomNav";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agent Fleet",
  description: "Multi-Agent Autonomous Research System",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Agent Fleet",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f9fafb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-[#f9fafb] text-[#111827] antialiased">
        <main className="safe-bottom">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
