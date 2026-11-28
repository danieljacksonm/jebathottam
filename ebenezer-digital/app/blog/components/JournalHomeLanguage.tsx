"use client";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { CHROME_LOCALES } from "@/lib/i18n/site-chrome";

export function JournalHomeLanguage() {
  return <LanguageSwitcher compact variant="light" locales={CHROME_LOCALES} />;
}
