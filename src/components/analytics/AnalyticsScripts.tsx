import Script from "next/script";
import { REJECTED_JS } from "@/lib/analytics/consent";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

/**
 * Loads GA4, Google Ads, Meta Pixel and Microsoft Clarity — each only if
 * its env var is configured, so the site behaves identically with none of
 * them set (local dev, or before the client hands over real IDs). See
 * .env.example for what to set and README/DEPLOYMENT for where to get
 * each ID. None of them start for a visitor who rejected cookies.
 */
export default function AnalyticsScripts({ metaPixelId }: { metaPixelId?: string | null }) {
  const META_PIXEL_ID = metaPixelId;
  const gtagIds = [GA4_ID, GOOGLE_ADS_ID].filter(
    (id): id is string => Boolean(id),
  );

  return (
    <>
      {gtagIds.length > 0 && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}`}
            strategy="afterInteractive"
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              if (!${REJECTED_JS}) {
              var gtag = function(){dataLayer.push(arguments);};
              window.gtag = gtag;
              gtag('js', new Date());
              ${gtagIds.map((id) => `gtag('config', '${id}', { send_page_view: false });`).join("\n              ")}
              }
            `}
          </Script>
        </>
      )}

      {META_PIXEL_ID && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            if (!${REJECTED_JS}) {
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            window.__capitresPixelId = '${META_PIXEL_ID}';
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
            }
          `}
        </Script>
      )}
      {META_PIXEL_ID && (
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`} />
        </noscript>
      )}

      {CLARITY_ID && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`
            if (!${REJECTED_JS}) (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${CLARITY_ID}");
          `}
        </Script>
      )}
    </>
  );
}
