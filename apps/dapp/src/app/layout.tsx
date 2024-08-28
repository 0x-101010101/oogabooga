import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/providers";
import { Analytics } from "@vercel/analytics/next";
import { Toaster } from "@/components/ui/toaster";
import { ReactNode } from "react";
import type { Metadata } from "next";
import GoogleAnalytics from "@/components/google-analytics/google-analytics";
import NotificationBanner from "@/components/notification-banner/notification-banner";
import { CONFIG } from "@/config/env";
import { Header } from "@/components/header/header";
import Footer from "@/components/footer/footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ooga Booga",
  description: "Berachain’s Native Liquidity Aggregator",
  metadataBase: new URL(CONFIG.OB_URL),
  openGraph: {
    description: "Berachain’s Native Liquidity Aggregator",
    title: "Ooga Booga",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Ooga Booga",
      },
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    description: "Berachain’s Native Liquidity Aggregator",
    title: "Ooga Booga",
    images: ["/social-preview.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <GoogleAnalytics />
      <body className={inter.className}>
        <Providers>
          <div className="flex flex-col min-h-screen min-w-[320px] bg-[#151515]">
            <NotificationBanner />
            <Header />
            <div
              className="flex flex-1 justify-center items-center"
              style={{ background: `url('/pattern.png') repeat black` }}
            >
              {children}
            </div>
            <Footer />
          </div>
          <Toaster />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
