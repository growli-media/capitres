import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import Footer from "@/components/layout/Footer";
import { SOCIAL } from "@/lib/site";
import { HUB_ICONS, HUB_LANGS, HUB_LANG_LABEL, type HubLang } from "@/lib/ig/hub";
import { getHubConfig } from "@/lib/ig/store";

/** Rebuilt at most once a minute; saving in the dashboard refreshes it right away. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Capitres — links",
  robots: { index: false, follow: false },
};

/** The page behind the link in the Instagram bio. It covers the site's header and footer (a focus page) and
 * brings back the site footer at the bottom. Logo → Instagram; language switch on top. */
export default async function InstagramHubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const lang = locale as HubLang;
  const hub = await getHubConfig();
  const rtl = lang !== "en";
  const href = (h: string) => (h.startsWith("http") ? h : `/${locale}${h === "/" ? "" : h}`);

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="fixed inset-0 z-[300] overflow-y-auto bg-[#0b0a09] text-white">
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-5">
        <div className="flex items-center justify-between">
          <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer" aria-label="Capitres on Instagram">
            <Image src="/brand/logo-white.svg" alt="Capitres" width={867} height={99} priority className="h-4 w-auto" />
          </a>
          <nav aria-label="Language" className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1 backdrop-blur-md">
            {HUB_LANGS.map((l) => (
              <a
                key={l}
                href={`/${l}/ig`}
                hrefLang={l}
                aria-current={l === lang ? "true" : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${l === lang ? "bg-white text-[#0b0a09]" : "text-white/70 hover:text-white"}`}
              >
                {HUB_LANG_LABEL[l]}
              </a>
            ))}
          </nav>
        </div>

        <header className="mt-10 text-center">
          <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer" aria-label="Open Capitres on Instagram" className="mx-auto block w-fit">
            <span className="block rounded-full p-[3px] shadow-[0_20px_50px_-15px_rgba(225,48,108,0.55)]" style={{ background: "linear-gradient(45deg,#f9b233,#e1306c 45%,#833ab4)" }}>
              <span className="block rounded-full bg-[#0b0a09] p-[3px]">
                <span className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-[#1c1b1a] to-[#0b0a09]">
                  <Image src="/brand/capitres-c-mark.svg" alt="" width={603} height={472} className="h-auto w-16" />
                </span>
              </span>
            </span>
          </a>
          <p className="mt-5 inline-flex items-center gap-1.5 text-lg font-bold">
            capitres
            {hub.verified && <svg viewBox="0 0 24 24" className="h-5 w-5" aria-label="Verified">
              <path fill="#3897f0" d="M12 1.6l2.6 1.8 3.2-.1 1.1 3 2.6 1.9-.9 3.1.9 3.1-2.6 1.9-1.1 3-3.2-.1L12 22.4l-2.6-1.8-3.2.1-1.1-3L2.5 15.8l.9-3.1-.9-3.1 2.6-1.9 1.1-3 3.2.1z" />
              <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M7.8 12.4l2.9 2.8 5.6-5.8" />
            </svg>}
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-white/60">{hub.tagline[lang] || hub.tagline.en}</p>
        </header>

        <ul className="mt-8 space-y-3 pb-14">
          {hub.links.filter((l) => !l.hidden && l.title[lang]).map((l) => {
            const Icon = l.icon === "brand" || l.icon === "custom" ? null : HUB_ICONS[l.icon];
            return (
              <li key={l.id}>
                <a
                  href={href(l.href)}
                  className={`flex items-center gap-4 rounded-2xl border px-4 py-3.5 transition-transform hover:scale-[1.01] ${
                    l.primary ? "border-white bg-white text-[#0b0a09]" : "border-white/15 bg-white/[0.06] text-white backdrop-blur-md hover:bg-white/10"
                  }`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${l.primary ? "bg-[#0b0a09] text-white" : "bg-white/10"}`}>
                    {l.icon === "custom" && l.customImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.customImage} alt="" className="h-[22px] w-[22px] rounded-md object-cover" />
                    ) : Icon ? <Icon size={22} /> : <Image src="/brand/capitres-c-mark.svg" alt="" width={603} height={472} className="h-auto w-6" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] leading-tight font-semibold">{l.title[lang]}</span>
                    {l.text[lang] && <span className={`block text-xs ${l.primary ? "text-[#0b0a09]/60" : "text-white/55"}`}>{l.text[lang]}</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
      <Footer />
    </div>
  );
}
