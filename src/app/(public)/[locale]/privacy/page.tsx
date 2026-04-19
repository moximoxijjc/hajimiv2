import LandingHeader from "@/components/home/LandingHeader";
import { Link } from "@tanstack/react-router";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";

type Props = {
  params: { locale: string };
};

export default function PrivacyPage({ params: { locale } }: Props) {
  const t = locale === "en" ? enMessages.privacy : zhMessages.privacy;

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
            <h2 className="text-2xl font-semibold mb-4">{t("dataCollection.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("dataCollection.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("dataCollection.items.0")}</li>
              <li>{t("dataCollection.items.1")}</li>
              <li>{t("dataCollection.items.2")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("dataUsage.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("dataUsage.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("dataUsage.items.0")}</li>
              <li>{t("dataUsage.items.1")}</li>
              <li>{t("dataUsage.items.2")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("dataStorage.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("dataStorage.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("aiProcessing.title")}</h2>
            <div className="bg-secondary/20 border border-border rounded-lg p-6 mb-4">
              <p className="text-foreground font-medium mb-2">{t("aiProcessing.notice")}</p>
              <p className="text-muted-foreground leading-relaxed">{t("aiProcessing.content")}</p>
            </div>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("aiProcessing.items.0")}</li>
              <li>{t("aiProcessing.items.1")}</li>
              <li>{t("aiProcessing.items.2")}</li>
              <li>{t("aiProcessing.items.3")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("thirdParty.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("thirdParty.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("thirdParty.items.0")}</li>
              <li>{t("thirdParty.items.1")}</li>
              <li>{t("thirdParty.items.2")}</li>
              <li>{t("thirdParty.items.3")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("userRights.title")}</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">{t("userRights.content")}</p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>{t("userRights.items.0")}</li>
              <li>{t("userRights.items.1")}</li>
              <li>{t("userRights.items.2")}</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("security.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("security.content")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">{t("updates.title")}</h2>
            <p className="text-muted-foreground leading-relaxed">{t("updates.content")}</p>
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
