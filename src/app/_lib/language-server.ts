import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isValidLocale, LANGUAGE_COOKIE, type Language } from "./i18n";

export async function getLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LANGUAGE_COOKIE)?.value;
  return value && isValidLocale(value) ? value : DEFAULT_LOCALE;
}
