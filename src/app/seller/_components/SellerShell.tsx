"use client";

import Link from "next/link";
import { BrandMark } from "../../_components/BrandMark";
import { LanguageSwitcher, useCookieLanguage } from "../../_components/LanguageSwitcher";
import { t } from "../../_lib/i18n";

export type SellerCompany = {
  id: string;
  legal_name: string;
  short_name?: string;
  display_hub?: string;
  classification: string;
  classification_label: string;
  vat_id: string;
  phone: string;
  warehouse_location: string;
  partner_tier: number;
  verified: boolean;
};

export type SellerPerson = {
  id: string;
  company_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  status?: string;
  is_admin?: boolean;
  is_platform_admin?: boolean;
};

export type SellerView =
  | "overview"
  | "inventory"
  | "add-product"
  | "orders"
  | "analytics"
  | "approvals"
  | "company-review"
  | "company-profile"
  | "worker-profile";

const NAV_ITEMS: ReadonlyArray<{ view: SellerView; labelKey: string; icon: string; href: string }> = [
  { view: "overview", labelKey: "sellerNav.overview", icon: "dashboard", href: "/seller/dashboard?view=overview" },
  { view: "inventory", labelKey: "sellerNav.inventory", icon: "inventory_2", href: "/seller/dashboard?view=inventory" },
  { view: "add-product", labelKey: "sellerNav.add-product", icon: "add_circle", href: "/seller/add-product" },
  { view: "orders", labelKey: "sellerNav.orders", icon: "receipt_long", href: "/seller/dashboard?view=orders" },
  { view: "analytics", labelKey: "sellerNav.analytics", icon: "monitoring", href: "/seller/dashboard?view=analytics" },
  { view: "approvals", labelKey: "sellerNav.approvals", icon: "how_to_reg", href: "/seller/dashboard?view=approvals" },
  { view: "company-review", labelKey: "sellerNav.company-review", icon: "fact_check", href: "/seller/dashboard?view=company-review" },
  { view: "company-profile", labelKey: "sellerNav.company-profile", icon: "business", href: "/seller/dashboard?view=company-profile" },
  { view: "worker-profile", labelKey: "sellerNav.worker-profile", icon: "badge", href: "/seller/dashboard?view=worker-profile" },
];

const ACTIVE_NAV_CLASS =
  "flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]";
const INACTIVE_NAV_CLASS =
  "flex items-center justify-between px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors";

type SellerSidebarProps = {
  company: SellerCompany;
  seller: SellerPerson;
  activeView: SellerView;
  onSelectView?: (view: SellerView) => void;
  showBackToStore?: boolean;
  onSignOut: () => void;
};

export function SellerSidebar({
  company,
  seller,
  activeView,
  onSelectView,
  showBackToStore = false,
  onSignOut,
}: SellerSidebarProps) {
  const lang = useCookieLanguage();
  const tier = company.partner_tier || 3;
  const tierLabel =
    tier === 1
      ? "Tier 1 Partner (5% Fee)"
      : tier === 2
      ? "Tier 2 Partner (3% Fee)"
      : "Tier 3 Standard (1% Fee)";

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between">
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center gap-3 bg-surface-container-low">
          <BrandMark className="h-8 w-8" />
          <div className="flex flex-col">
            <span className="font-title-md text-title-md text-primary tracking-tight">Howdowo</span>
            <span className="font-label-sm text-label-sm text-secondary tracking-wider uppercase">
              Seller Central
            </span>
          </div>
        </div>

        {/* Partner Tier Card (Clickable to Company Profile) */}
        <div className="px-4 py-4">
          <button
            type="button"
            onClick={() => onSelectView?.("company-profile")}
            title="View Company Profile & Tier Details"
            className="w-full text-left px-3 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary-container/80 transition-colors flex items-center justify-between group"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <span className={`material-symbols-outlined text-sm ${tier === 1 ? "text-primary font-bold" : "text-secondary"}`}>
                {tier === 1 ? "verified" : "storefront"}
              </span>
              <div className="truncate">
                <p className="font-label-md text-label-md text-on-secondary-fixed truncate group-hover:underline">
                  {company.short_name || company.legal_name}
                </p>
                <span className="font-label-sm text-xs font-semibold text-on-secondary-container block">
                  {tierLabel}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-secondary text-base opacity-0 group-hover:opacity-100 transition-opacity">
              chevron_right
            </span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 px-3 mt-2 overflow-y-auto max-h-[calc(100vh-320px)]">
          {NAV_ITEMS.filter((item) => {
            if (item.view === "approvals") return seller.is_admin;
            if (item.view === "company-review") return seller.is_platform_admin;
            return true;
          }).map((item) => {
            const active = item.view === activeView;
            const isRestricted =
              tier === 3 && (item.view === "overview" || item.view === "analytics");
            const baseClass = active ? ACTIVE_NAV_CLASS : INACTIVE_NAV_CLASS;
            const content = (
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-xl">{item.icon}</span>
                <span>{t(lang, item.labelKey)}</span>
              </div>
            );

            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onSelectView?.(item.view)}
                aria-current={active ? "page" : undefined}
                className={`${baseClass} text-left`}
              >
                {content}
                {isRestricted && (
                  <span
                    className="material-symbols-outlined text-sm text-amber-500"
                    title="Restricted in Tier 3"
                  >
                    lock
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Store Link + Company / Worker Card (Clickable to Worker Profile) */}
      <div className="p-4 flex flex-col gap-3 bg-surface-container-low">
        {showBackToStore && (
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-label-md text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-sm">storefront</span>
            Back to Store
          </Link>
        )}
        <div className="flex items-center justify-between gap-2 px-2 pt-2">
          <button
            type="button"
            onClick={() => onSelectView?.("worker-profile")}
            title="View Worker Profile"
            className="flex items-center gap-3 min-w-0 text-left hover:opacity-80 transition-opacity group"
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md shrink-0">
              {seller.full_name.charAt(0)}
            </div>
            <div className="flex flex-col truncate">
              <span className="font-label-md text-label-md text-on-surface truncate group-hover:text-primary transition-colors">
                {seller.full_name}
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                {seller.role}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            className="p-1.5 rounded-lg text-secondary hover:text-error hover:bg-error-container/50 transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

type SellerTopBarProps = {
  seller: SellerPerson;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: () => void;
  onNotificationsClick: () => void;
  onQuickActionClick: () => void;
  onProfileClick?: () => void;
  avatarClassName?: string;
};

export function SellerTopBar({
  seller,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onNotificationsClick,
  onQuickActionClick,
  onProfileClick,
  avatarClassName = "bg-primary-container text-on-primary",
}: SellerTopBarProps) {
  const lang = useCookieLanguage();
  return (
    <header className="fixed top-0 left-64 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex items-center justify-between px-8">
      <form
        className="flex items-center w-96"
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit?.();
        }}
      >
        <div className="relative w-full flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-lg">search</span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder={t(lang, "topbar.search")}
            type="text"
            aria-label="Search products"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </form>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onNotificationsClick}
          title={t(lang, "topbar.notifications")}
          className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-xl">notifications</span>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
        </button>

        <LanguageSwitcher className="bg-surface-container/60 px-3 py-2 font-label-md text-label-md" />

        <button
          type="button"
          onClick={onProfileClick}
          className="flex items-center gap-3 pl-3 hover:opacity-80 transition-opacity text-left"
          title="View Worker Profile"
        >
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-label-md ${avatarClassName}`}>
            {seller.full_name.charAt(0)}
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="font-label-md text-label-md text-on-surface">{seller.full_name}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">{seller.role}</span>
          </div>
        </button>
      </div>
    </header>
  );
}

export function SellerLoadingScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="flex items-center gap-3 text-primary font-title-md">
        <span className="material-symbols-outlined animate-spin">progress_activity</span>
        {message}
      </div>
    </div>
  );
}
