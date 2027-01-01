import type { Metadata } from "next";
import { Alexandria, Amiri, Marcellus } from "next/font/google";
import { Footer } from "@/components/Footer";
import { SITE_URL } from "@/lib/seo";
import { KEY } from "@/lib/storage-key";
import "./globals.css";

const marcellus = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-marcellus" });
// Only Latin is preloaded: Arabic text uses Amiri, and preloading competes with the first photo
const alexandria = Alexandria({ subsets: ["latin"], variable: "--font-alexandria" });
// Not preloaded: 107 KB that would compete with the first photo
const amiri = Amiri({
  weight: "400",
  subsets: ["arabic"],
  variable: "--font-amiri",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "MasrTrail", template: "%s | MasrTrail" },
  description: "Discover Egypt, one place at a time.",
};

// Runs before the first paint, so a chosen theme never flashes
const themeScript = `try{var t=JSON.parse(localStorage.getItem("${KEY}")).prefs.theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Only in Vercel's own builds: their scripts exist on no other host. Imported here, not at
  // the top, so that other builds do not ship the code either.
  const [analytics, speed] = process.env.VERCEL
    ? await Promise.all([import("@vercel/analytics/next"), import("@vercel/speed-insights/next")])
    : [];

  return (
    <html
      lang="en"
      className={`${marcellus.variable} ${alexandria.variable} ${amiri.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-50 bg-gold px-4 py-3 font-medium text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        {children}
        <Footer />
        {analytics && <analytics.Analytics />}
        {speed && <speed.SpeedInsights />}
      </body>
    </html>
  );
}
