import { useLocale } from "@/i18n/compat/client";
import { isRTL, getDirection, type Locale } from "@/i18n/config";

export function useDirection() {
  const locale = useLocale();
  
  return {
    isRtl: isRTL(locale as Locale),
    direction: getDirection(locale as Locale),
    locale,
  };
}
