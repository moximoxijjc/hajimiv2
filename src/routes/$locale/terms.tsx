import { createFileRoute, notFound } from "@tanstack/react-router";
import TermsPage from "@/app/(public)/[locale]/terms/page";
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

function getTermsSeo(locale: Locale) {
  const messages = locale === "en" ? enMessages : zhMessages;
  const title = messages.terms.title;
  const description = messages.terms.description;
  const canonical = `${SEO_BASE_URL}/${locale}/terms`;

  return {
    title,
    description,
    canonical
  };
}

export const Route = createFileRoute("/$locale/terms")({
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const seo = getTermsSeo(locale);

    return {
      meta: [
        { title: seo.title },
        { name: "description", content: seo.description },
        { name: "robots", content: "index,follow" }
      ],
      links: [{ rel: "canonical", href: seo.canonical }]
    };
  },
  component: TermsRouteComponent
});

function TermsRouteComponent() {
  const { locale } = Route.useParams();

  if (!locales.includes(locale as (typeof locales)[number])) {
    notFound();
  }

  return <TermsPage params={{ locale }} />;
}
