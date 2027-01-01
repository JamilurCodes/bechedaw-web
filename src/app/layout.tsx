import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AssistantWidget from "@/components/AssistantWidget";
import MotionProvider from "@/components/MotionProvider";
import { ToastProvider } from "@/components/toast";

const siteUrl = process.env.BETTER_AUTH_URL || "https://bechedaw-web-ruddy.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
  title: {
    default: "Bechedaw.com — Buy and sell pre-owned goods in your community",
    template: "%s · Bechedaw.com",
  },
  description:
    "Bechedaw.com is a community marketplace to buy and sell pre-owned goods from verified sellers — moderated listings, secure card payments and an AI shopping assistant.",
  keywords: ["Bechedaw", "marketplace", "buy and sell", "pre-owned", "second-hand", "community"],
  openGraph: {
    title: "Bechedaw.com — Community Buy & Sell Marketplace",
    description: "Quality pre-owned goods from verified sellers, with secure payments and moderated listings.",
    siteName: "Bechedaw.com",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f5f57",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <MotionProvider>
          <ToastProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <AssistantWidget />
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
