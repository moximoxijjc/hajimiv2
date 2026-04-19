import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, Wand2, FileText, Shield } from "lucide-react";
import ScrollBackground from "./client/ScrollBackground";
import AnimatedFeature from "./client/AnimatedFeature";
import GoDashboard from "./GoDashboard";
import Image from "@/lib/image";

export default function HeroSection() {
  const t = useTranslations("home");

  return (
    <section className="relative min-h-[92vh] flex flex-col items-center justify-center pt-20 pb-16 overflow-hidden bg-background">
      <ScrollBackground />
      
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-primary/12 via-accent/8 to-transparent rounded-full blur-[120px] animate-glow-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-gradient-to-tl from-primary/8 via-accent/6 to-transparent rounded-full blur-[100px] animate-glow-pulse animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-r from-transparent via-primary/4 to-transparent blur-[80px]" />
        
        <div className="absolute top-20 right-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-float-gentle" />
        <div className="absolute bottom-40 left-20 w-48 h-48 bg-accent/5 rounded-full blur-3xl animate-float-gentle animation-delay-4000" />
      </div>

      <div className="container relative z-10 mx-auto px-6 max-w-5xl">
        <AnimatedFeature>
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/8 border border-primary/15 mb-8 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
              <span className="text-xs font-medium text-foreground/70 tracking-wide">{t("hero.badge")}</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-serif font-semibold tracking-tight leading-[1.1] mb-6">
              <span className="text-foreground/90">{t("hero.title")}</span>
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-xl mx-auto leading-relaxed">
              {t("hero.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-14">
            <GoDashboard>
              <Button
                size="lg"
                className="h-12 px-7 text-sm font-medium rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.98] transition-all duration-200 group relative overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {t("hero.cta")}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-white/10 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </Button>
            </GoDashboard>

            <GoDashboard type="templates">
              <Button
                variant="outline"
                size="lg"
                className="h-12 px-7 text-sm font-medium rounded-xl border-border/50 hover:bg-secondary/50 hover:border-border active:scale-[0.98] transition-all duration-200"
              >
                {t("hero.secondary")}
              </Button>
            </GoDashboard>
          </div>
        </AnimatedFeature>

        <AnimatedFeature delay={0.15}>
          <div className="grid grid-cols-3 gap-3 md:gap-4 max-w-lg mx-auto mb-14">
            {[
              { icon: Wand2, label: "AI 润色" },
              { icon: FileText, label: "多模板" },
              { icon: Shield, label: "隐私安全" },
            ].map((item, i) => (
              <div 
                key={i} 
                className="group flex flex-col items-center gap-2 p-3 rounded-xl bg-card/40 border border-border/30 hover:bg-card/60 hover:border-border/50 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
                  <item.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </AnimatedFeature>

        <AnimatedFeature delay={0.3}>
          <div className="relative px-2 sm:px-0">
            <div className="absolute -inset-4 bg-gradient-to-b from-primary/5 via-accent/3 to-transparent rounded-[2rem] blur-2xl -z-10 animate-pulse-soft" />
            <div className="relative rounded-2xl border border-border/30 bg-gradient-to-b from-card/60 to-card/30 p-2 sm:p-2.5 backdrop-blur-sm shadow-lg overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/2 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
              <Image
                src="/web-shot.png"
                alt="Resume Editor Preview"
                width={1200}
                height={800}
                className="rounded-xl shadow-sm group-hover:scale-[1.003] transition-transform duration-700"
                priority
              />
            </div>
          </div>
        </AnimatedFeature>
      </div>
    </section>
  );
}
