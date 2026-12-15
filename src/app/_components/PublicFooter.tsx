import Link from "next/link";

type PublicFooterProps = {
  currentPath?: "ai-ar-repair" | "marketplace" | "seller";
};

export function PublicFooter({ currentPath }: PublicFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full bg-surface-container-low py-space-xl">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-md px-margin-desktop md:flex-row">
        <div className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
          © {year} Howdowo Precision Diagnostics. All rights reserved.
        </div>
        <div className="flex flex-wrap items-center justify-center gap-space-lg font-body-sm text-body-sm text-on-surface-variant">
          <Link
            className="transition-colors hover:text-on-surface"
            href="/ai-ar-repair"
            aria-current={currentPath === "ai-ar-repair" ? "page" : undefined}
          >
            AI &amp; AR Repair
          </Link>
          <Link
            className="transition-colors hover:text-on-surface"
            href="/marketplace"
            aria-current={currentPath === "marketplace" ? "page" : undefined}
          >
            Marketplace
          </Link>
          <Link
            className="transition-colors hover:text-on-surface"
            href="/seller"
            aria-current={currentPath === "seller" ? "page" : undefined}
          >
            Seller Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
