import Link from "next/link";
import { t } from "../_lib/i18n";
import { getLanguage } from "../_lib/language-server";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";

type PublicHeaderProps = {
  currentPath?: "home" | "ai-ar-repair" | "marketplace" | "seller";
};

export async function PublicHeader({ currentPath = "home" }: PublicHeaderProps) {
  const lang = await getLanguage();
  const navItems = [
    { key: "home", label: t(lang, "header.home"), href: currentPath === "home" ? "#home" : "/" },
    { key: "ai-ar-repair", label: t(lang, "header.aiArRepair"), href: "/ai-ar-repair" },
    { key: "marketplace", label: t(lang, "header.marketplace"), href: "/marketplace" },
    { key: "seller", label: t(lang, "header.sellerPortal"), href: "/seller" },
  ] as const;

  const homeHref = currentPath === "home" ? "#home" : "/";
  const downloadHref = currentPath === "home" ? "#mobile-app" : "/#mobile-app";

  return (
    <header className="fixed left-0 right-0 top-0 z-50 bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-12">
        <Link className="flex items-center gap-3" href={homeHref} aria-label="HoDoWo home">
          <BrandMark className="h-10 w-10" />
          <span className="flex flex-col">
            <span translate="no" className="font-headline-md text-headline-md leading-tight tracking-tight text-primary">
              Howdowo
            </span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
              Diagnostic &amp; Parts
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-8 xl:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const isCurrent = currentPath === item.key;
            return (
              <Link
                key={item.key}
                className={`font-label-lg text-label-lg transition-colors ${
                  isCurrent
                    ? "text-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-4">
          <Link
            className="hidden items-center justify-center rounded-lg bg-surface-container px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high sm:inline-flex"
            href="/seller/login?tab=login"
          >
            {t(lang, "header.sellerLogin")}
          </Link>
          <Link
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 font-label-lg text-label-lg text-on-primary shadow-[0_2px_4px_-1px_rgba(38,0,140,0.2)] transition-all hover:bg-primary-container"
            href={downloadHref}
          >
            {t(lang, "header.downloadApp")}
          </Link>
          <LanguageSwitcher currentLocale={lang} />
        </div>
      </div>
    </header>
  );
}
