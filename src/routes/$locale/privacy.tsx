import { createFileRoute, notFound } from "@tanstack/react-router";
import PrivacyPage from "@/app/(public)/[locale]/privacy/page";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";

const SEO_BASE_URL = "https://magicv.art";

function resolveLocale(rawLocale: string): Locale {
  if (locales.includes(rawLocale as Locale)) {
    return rawLocale as Locale;
  }
  return defaultLocale;
}

function getPrivacySeo(locale: Locale) {
  const messages = locale === "en" ? enMessages : zhMessages;
  const title = messages.privacy.title;
  const description = messages.privacy.description;
  const canonical = `${SEO_BASE_URL}/${locale}/privacy`;

  return {
    title,
    description,
    canonical
  };
}

export const Route = createFileRoute("/$locale/privacy")({
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const seo = getPrivacySeo(locale);

    return {
      meta: [
        { title: seo.title },
        { name: "description", content: seo.description },
        { name: "robots", content: "index,follow" }
      ],
      links: [{ rel: "canonical", href: seo.canonical }]
    };
  },
  component: PrivacyRouteComponent
});

function PrivacyRouteComponent() {
  const { locale } = Route.useParams();

  if (!locales.includes(locale as (typeof locales)[number])) {
    notFound();
  }

  return <PrivacyPage params={{ locale }} />;
}
