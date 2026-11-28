import en from "@/data/i18n/host-pages/en.json";
import ta from "@/data/i18n/host-pages/ta.json";
import hi from "@/data/i18n/host-pages/hi.json";
import ml from "@/data/i18n/host-pages/ml.json";
import te from "@/data/i18n/host-pages/te.json";
import kn from "@/data/i18n/host-pages/kn.json";
import ar from "@/data/i18n/host-pages/ar.json";
import fr from "@/data/i18n/host-pages/fr.json";
import de from "@/data/i18n/host-pages/de.json";
import es from "@/data/i18n/host-pages/es.json";
import id from "@/data/i18n/host-pages/id.json";
import pt from "@/data/i18n/host-pages/pt.json";
import tr from "@/data/i18n/host-pages/tr.json";
import ru from "@/data/i18n/host-pages/ru.json";

export type HostPages = typeof en;

const PACKS: Record<string, HostPages> = {
  en,
  ta: ta as HostPages,
  hi: hi as HostPages,
  ml: ml as HostPages,
  te: te as HostPages,
  kn: kn as HostPages,
  ar: ar as HostPages,
  fr: fr as HostPages,
  de: de as HostPages,
  es: es as HostPages,
  id: id as HostPages,
  pt: pt as HostPages,
  tr: tr as HostPages,
  ru: ru as HostPages,
};

/** English fills any key a locale file has not translated yet. */
export function getHostPages(locale: string): HostPages {
  const pack = PACKS[locale];
  if (!pack || locale === "en") return en;
  return {
    info: {
      ...en.info,
      ...pack.info,
      about: {
        ...((en.info as { about?: Record<string, string> }).about || {}),
        ...((pack.info as { about?: Record<string, string> } | undefined)?.about || {}),
      },
    } as HostPages["info"],
    journal: { ...en.journal, ...pack.journal },
    news: { ...en.news, ...pack.news },
    channels: { ...en.channels, ...pack.channels },
  };
}
