import Link from "next/link";
import { t } from "../_lib/i18n";
import { getLanguage } from "../_lib/language-server";

type PublicFooterProps = {
  currentPath?: "ai-ar-repair" | "marketplace" | "seller";
};

export async function PublicFooter({ currentPath }: PublicFooterProps) {
  const lang = await getLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="w-full bg-surface-container-low py-space-xl">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-md px-margin-desktop md:flex-row">
        <div className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
          {t(lang, "footer.copyright").replace("{year}", String(year))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-space-lg font-body-sm text-body-sm text-on-surface-variant">
          <Link
            className="transition-colors hover:text-on-surface"
            href="/ai-ar-repair"
            aria-current={currentPath === "ai-ar-repair" ? "page" : undefined}
          >
            {t(lang, "header.aiArRepair")}
          </Link>
          <Link
            className="transition-colors hover:text-on-surface"
            href="/marketplace"
            aria-current={currentPath === "marketplace" ? "page" : undefined}
          >
            {t(lang, "header.marketplace")}
          </Link>
          <Link
            className="transition-colors hover:text-on-surface"
            href="/seller"
            aria-current={currentPath === "seller" ? "page" : undefined}
          >
            {t(lang, "header.sellerPortal")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
