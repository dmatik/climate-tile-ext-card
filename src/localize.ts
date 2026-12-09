import en from "./translations/en.json";
import he from "./translations/he.json";
import ru from "./translations/ru.json";
import type { HomeAssistant } from "./types";

export type LocalizeKey = keyof typeof en;

type SupportedLanguage = "en" | "he" | "ru";

const TRANSLATIONS: Record<SupportedLanguage, Record<LocalizeKey, string>> = {
  en,
  he,
  ru,
};

function getLanguage(hass?: HomeAssistant): string {
  const lang = hass?.locale?.language || "en";
  return lang.split("-")[0].toLowerCase();
}

function getFallback(key: LocalizeKey, hass?: HomeAssistant): string {
  const lang = getLanguage(hass);
  if (Object.prototype.hasOwnProperty.call(TRANSLATIONS, lang)) {
    return TRANSLATIONS[lang as SupportedLanguage][key];
  }
  return TRANSLATIONS.en[key];
}

function haLocalize(hass: HomeAssistant | undefined, key: string): string {
  const result = hass?.localize?.(key);
  return result && result !== key ? result : "";
}

/**
 * Resolves a localized label for an extension editor field or section.
 */
export function localizeField(
  hass: HomeAssistant | undefined,
  key: LocalizeKey
): string {
  return getFallback(key, hass);
}

/**
 * Appends the localized "(Optional)" suffix to a field label.
 */
export function withOptional(
  hass: HomeAssistant | undefined,
  label: string
): string {
  const optional = haLocalize(
    hass,
    "ui.panel.lovelace.editor.card.config.optional"
  );
  return `${label} (${optional || "Optional"})`;
}
