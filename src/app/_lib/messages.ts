import en from "../../messages/en.json";
import es from "../../messages/es.json";
import ca from "../../messages/ca.json";
import de from "../../messages/de.json";
import fr from "../../messages/fr.json";
import it from "../../messages/it.json";
import type { Language } from "./i18n";

export type Messages = typeof en;

const catalogs: Record<Language, Messages> = {
  en,
  es: es as Messages,
  ca: ca as Messages,
  de: de as Messages,
  fr: fr as Messages,
  it: it as Messages,
};

export function getMessages(lang: Language): Messages {
  return catalogs[lang] ?? catalogs.en;
}
