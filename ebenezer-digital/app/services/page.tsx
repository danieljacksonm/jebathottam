import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { loadMessages } from "@/lib/i18n/load-messages";
import { SERVICE_LANDINGS } from "@/lib/services-catalog";
import { getLocalizedService } from "@/lib/i18n/localize-service";
import { friendCopy, friendPackages } from "@/lib/i18n/friend-plan";
import ServicesPageClient from "./ServicesPageClient";

export default function ServicesPage() {
  const locale = resolveRequestLocale();
  const messages = loadMessages(locale);
  const services = SERVICE_LANDINGS.map(
    // Locales without service translations yet (e.g. es/fr) fall back to the English copy instead of crashing.
    (s) => getLocalizedService(s.slug, locale) ?? s
  );

  const plan = friendCopy(locale);
  return (
    <ServicesPageClient
      services={services}
      sections={messages.sections}
      studio={messages.studio}
      plan={plan}
      packages={friendPackages(locale)}
    />
  );
}
