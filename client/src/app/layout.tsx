import type { Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import Script from "next/script";
import dynamic from "next/dynamic";
import { GoogleAnalytics, GoogleTagManager } from '@next/third-parties/google';
import Preloader from "@/components/ui/preloader";
import { FB_PIXEL_ID } from "@/utils/fbpixel";

const ContentProtection = dynamic(
  () => import("@/components/content-protection"),
  { ssr: false }
);

const Toaster = dynamic(
  () => import("sonner").then((m) => ({ default: m.Toaster })),
  { ssr: false }
);

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

const manrope = Manrope({
  display: "swap",
  preload: true,
  subsets: ["latin", "cyrillic"],
  weight: ["400", "700"],
  adjustFontFallback: true,
});

/**
 * Root layout `headers()`/`cookies()` çağırmır — bütün sayt statik qabığı router önbellekində daha yaxşı işləyir,
 * keçidlər daha tez RSC faylı əldə edir. `lang` URL-dən `beforeInteractive` skriptdə (və HtmlLangSync-də) təyin olunur.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="az" suppressHydrationWarning>
      <head>

        {/* Yalnız lazımi prefetch */}
        <link rel="dns-prefetch" href="https://img.youtube.com" />
      </head>
      <GoogleTagManager gtmId="GTM-K3WBZ7F2" />
      <body
        className={`${manrope.className} scroll-smooth antialiased max-w-full bg-white`}
      >
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-K3WBZ7F2"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          ></iframe>
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <Preloader />
        <Script
          id="sync-html-lang-from-path"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var p=location.pathname.split('/').filter(Boolean);var l=p[0]==='ru'?'ru':'az';document.documentElement.setAttribute('lang',l);}catch(e){}})();",
          }}
        />
        <ContentProtection />
        {children}
        <Toaster />
        <Script
          id="meta-pixel-queue"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                if (window.fbq) return;
                function fbq(method, event, params, options) {
                  // Legacy GTM-K3WBZ7F2 tags 14 and 17 send unkeyed Leads.
                  if (method === "track" && event === "Lead" && !options && params &&
                      (params.content_name === "WhatsApp Click" || params.content_name === "form_submit")) return;
                  if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
                  else fbq.queue.push(arguments);
                }
                window.fbq = window._fbq = fbq;
                fbq.push = fbq;
                fbq.loaded = true;
                fbq.version = "2.0";
                fbq.queue = [];
                fbq("init", "${FB_PIXEL_ID}");
                fbq("track", "PageView");
              })();
            `,
          }}
        />
        <Script
          id="meta-pixel"
          strategy="lazyOnload"
          src="https://connect.facebook.net/en_US/fbevents.js"
        />
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            alt=""
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
          />
        </noscript>
        <GoogleAnalytics gaId="G-8PKPCDFDSF" />
      </body>
    </html>
  );
}
