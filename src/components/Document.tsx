import { Inter } from "next/font/google";
import { ReactNode } from "react";
import { getDirection, isRTL, type Locale } from "@/i18n/config";

const inter = Inter({
  subsets: ["latin"],
});

type Props = {
  children: ReactNode;
  locale: string;
  bodyClassName?: string;
};

export default function Document({ children, locale, bodyClassName }: Props) {
  const direction = getDirection(locale as Locale);
  const rtl = isRTL(locale as Locale);
  
  return (
    <html 
      className={inter.className} 
      lang={locale} 
      dir={direction}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" href="/favicon.ico?v=2" />
      </head>
      <body className={`${bodyClassName || ""} ${rtl ? "rtl" : "ltr"}`}>{children}</body>
    </html>
  );
}
