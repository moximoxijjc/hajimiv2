import LandingHeader from "@/components/home/LandingHeader";
import { Link } from "@tanstack/react-router";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";

type Props = {
  params: { locale: string };
};

export default function TermsPage({ params: { locale } }: Props) {
  const t = locale === "en" ? enMessages.terms : zhMessages.terms;

  return (
    <div className="relative bg-background min-h-screen">
      <LandingHeader />
      <main className="container mx-auto px-6 max-w-4xl py-16">
        <h1 className="text-4xl font-bold mb-8">{t("title")}</h1>
        <p className="text-muted-foreground mb-8">{t("lastUpdated")}</p>
        
        <div className="prose prose-neutral dark:prose-invert max-w-none">
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("intro.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("intro.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("acceptance.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("acceptance.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("usage.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("usage.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("usage.items.0")}</li>
              <li>{t("usage.items.1")}</li>
              <li>{t("usage.items.2")}</li>
              <li>{t("usage.items.3")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("aiServices.title")}</h2>
            <div className="bg-secondary/20 border border-border rounded-lg p-6 mb-4">
              <p className="text-foreground font-medium mb-2">{t("aiServices.notice")}</p>
              <p className="text-muted-foreground leading-relaxed">{t("aiServices.content")}</p>
            </div>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("aiServices.items.0")}</li>
              <li>{t("aiServices.items.1")}</li>
              <li>{t("aiServices.items.2")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("intellectualProperty.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("intellectualProperty.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("userContent.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("userContent.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("disclaimer.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("disclaimer.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("disclaimer.items.0")}</li>
              <li>{t("disclaimer.items.1")}</li>
              <li>{t("disclaimer.items.2")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("limitation.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("limitation.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("modifications.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("modifications.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("termination.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("termination.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("governingLaw.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("governingLaw.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("contact.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("contact.content")}</p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <Link 
            to="/$locale"
            params={{ locale }}
            className="text-primary hover:underline"
          >
            {t("backToHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
