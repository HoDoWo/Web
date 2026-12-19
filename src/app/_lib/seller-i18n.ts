"use client";

import { useCallback } from "react";
import { useCookieLanguage } from "../_components/LanguageSwitcher";
import type { Language } from "./i18n";
import CA from "./seller-locales/ca";
import DE from "./seller-locales/de";
import ES from "./seller-locales/es";
import FR from "./seller-locales/fr";
import IT from "./seller-locales/it";

/**
 * Seller Central translations.
 *
 * The English text is the key, so the pages stay readable and any text that
 * is not translated yet simply shows in English. Values can contain
 * placeholders such as {count}, filled from `vars`.
 */
export type SellerVars = Record<string, string | number>;
export type SellerT = (text: string, vars?: SellerVars) => string;

const SELLER_TRANSLATIONS: Record<Exclude<Language, "en">, Record<string, string>> = {
  es: ES,
  ca: CA,
  de: DE,
  fr: FR,
  it: IT,
};

function fill(template: string, vars?: SellerVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

export function translateSeller(lang: Language, text: string, vars?: SellerVars): string {
  const table = lang === "en" ? undefined : SELLER_TRANSLATIONS[lang];
  return fill(table?.[text] ?? text, vars);
}

/** Returns `tr(text, vars?)` for the language saved in the hodowo-lang cookie. */
export function useSellerT(): SellerT {
  const lang = useCookieLanguage();
  return useCallback((text: string, vars?: SellerVars) => translateSeller(lang, text, vars), [lang]);
}
