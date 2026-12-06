import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FeedbackProvider } from "@/components/ui/feedback";
import { ThemeApplier } from "@/components/site/theme-applier";
import { DataProvider } from "@/lib/data/provider";
import { getPublicSnapshot } from "@/lib/server/content";

export const metadata: Metadata = {
  // Used to build absolute links for share previews (Open Graph / X). Override with NEXT_PUBLIC_SITE_URL when deploying elsewhere.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.pmlkqk.com.pk"),
  title: { default: "Pakistan Muslim League (KQK) — Awam Ka Pakistan, Hum Sab Ka Pakistan", template: "%s | PML (KQK)" },
  description: "Official digital platform of Pakistan Muslim League (KQK): leadership, history, vision, news, media, social channels and membership.",
  icons: { icon: [{ url: "/brand/favicon.png", type: "image/png" }], apple: "/brand/apple-touch-icon.png" },
  openGraph: { type: "website", siteName: "Pakistan Muslim League (KQK)", images: ["/brand/logo.png"] },
  authors: [{ name: "Syed Muhammad Tayyab", url: "https://syed-m-tayyab-portfolio.netlify.app/" }],
};

// every page is rendered per request: it carries live content and a fresh security nonce
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#0a3d1f", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // live content from the database (cached, and refreshed the moment an admin saves)
  const snapshot = await getPublicSnapshot();
  // suppressHydrationWarning: the opening-screen script sets a class on <html> before React loads,
  // so the server HTML and the browser's <html> attributes differ on purpose.
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;900&family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@400;500;600;700&family=Noto+Nastaliq+Urdu&display=swap"
        />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded focus:bg-gold focus:px-4 focus:py-2 focus:font-sans focus:text-deep">
          Skip to content
        </a>
        <DataProvider snapshot={snapshot}>
          <FeedbackProvider>
            <ThemeApplier />
            {children}
          </FeedbackProvider>
        </DataProvider>
      </body>
    </html>
  );
}
