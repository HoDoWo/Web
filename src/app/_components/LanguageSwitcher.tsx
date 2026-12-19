"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  isValidLocale,
  LANGUAGES,
  LANGUAGE_COOKIE,
  languageFromCookieHeader,
  t,
  type Language,
} from "../_lib/i18n";
import { FlagIcon } from "./FlagIcon";

function subscribeToNothing() {
  return () => {};
}

function persistLanguage(code: Language) {
  document.cookie = `${LANGUAGE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
  try {
    window.localStorage.setItem(LANGUAGE_COOKIE, code);
  } catch {
    // ignore unavailable storage
  }
}

export function useCookieLanguage(): Language {
  const mounted = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  if (!mounted || typeof document === "undefined") return "en";
  return languageFromCookieHeader(document.cookie);
}

type LanguageSwitcherProps = {
  currentLocale?: Language;
  className?: string;
};

export function LanguageSwitcher({ currentLocale, className = "" }: LanguageSwitcherProps) {
  const router = useRouter();
  const cookieLocale = useCookieLanguage();
  const [selected, setSelected] = useState<Language | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeLocale = currentLocale ?? selected ?? cookieLocale;
  const activeLanguage = LANGUAGES.find((l) => l.code === activeLocale) ?? LANGUAGES[0];

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const selectLanguage = (code: Language) => {
    setSelected(code);
    setIsOpen(false);
    if (!isValidLocale(code)) return;
    persistLanguage(code);
    router.refresh();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className={`flex items-center gap-1 rounded-lg p-2 font-label-sm text-label-sm text-on-surface hover:bg-surface-container transition-colors ${className}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t(activeLocale, "header.changeLanguage")}
        title={t(activeLocale, "header.changeLanguage")}
      >
        <FlagIcon code={activeLanguage.flagCode} />
        <span translate="no" className="material-symbols-outlined text-[16px]">expand_more</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1 w-44 origin-top-right rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg">
          <ul className="py-1" role="listbox" aria-label={t(activeLocale, "header.changeLanguage")}>
            {LANGUAGES.map((lang) => {
              const isActive = lang.code === activeLocale;
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    onClick={() => selectLanguage(lang.code)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left font-label-sm text-label-sm transition-colors hover:bg-surface-container ${
                      isActive ? "font-semibold text-primary" : "text-on-surface"
                    }`}
                    role="option"
                    aria-selected={isActive}
                    lang={lang.code}
                  >
                    <FlagIcon code={lang.flagCode} />
                    <span className="flex-1">{lang.label}</span>
                    {isActive && <span translate="no" className="material-symbols-outlined text-[16px]">check</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
