import { AdminShortcut } from "@/components/site/admin-shortcut";
import { Navbar, Footer } from "@/components/site/chrome";
import { Splash, SPLASH_BOOT } from "@/components/site/splash";
import { ViewTracker } from "@/components/site/view-tracker";
import { LanguageProvider } from "@/lib/i18n";
import { headers } from "next/headers";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      {/* hides the opening screen before first paint when it was already shown this session */}
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SPLASH_BOOT }} />
      <Splash />
      <LanguageProvider>
        <AdminShortcut />
        <ViewTracker />
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
      </LanguageProvider>
    </>
  );
}
