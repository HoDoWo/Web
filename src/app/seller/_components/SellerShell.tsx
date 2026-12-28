"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BrandMark } from "../../_components/BrandMark";
import { LanguageSwitcher, useCookieLanguage } from "../../_components/LanguageSwitcher";
import { t } from "../../_lib/i18n";
import { useSellerT } from "../../_lib/seller-i18n";
import {
  getTierPlan,
  resolveCompanyBenefits,
  sellerFeatureForView,
  type SellerBenefits,
} from "../../_lib/seller-tier-access";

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
  commission_pct?: number;
  benefits?: Partial<SellerBenefits>;
  features?: string[];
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
  const tr = useSellerT();
  const tier = getTierPlan(company.partner_tier).tier;
  const benefits = resolveCompanyBenefits(company);
  const tierLabel =
    tier === 1
      ? tr("Tier 1 Partner (5% Fee)")
      : tier === 2
      ? tr("Tier 2 Partner (3% Fee)")
      : tr("Tier 3 Standard (1% Fee)");

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between">
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center gap-3 bg-surface-container-low">
          <BrandMark className="h-8 w-8" />
          <div className="flex flex-col">
            <span translate="no" className="font-title-md text-title-md text-primary tracking-tight">Howdowo</span>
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
            title={tr("View Company Profile & Tier Details")}
            className="w-full text-left px-3 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary-container/80 transition-colors flex items-center justify-between group"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <span translate="no" className={`material-symbols-outlined text-sm ${tier === 1 ? "text-primary font-bold" : "text-secondary"}`}>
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
            <span translate="no" className="material-symbols-outlined text-secondary text-base opacity-0 group-hover:opacity-100 transition-opacity">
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
            const feature = sellerFeatureForView(item.view);
            const isRestricted = feature !== null && !benefits[feature];
            const baseClass = active ? ACTIVE_NAV_CLASS : INACTIVE_NAV_CLASS;
            const content = (
              <div className="flex items-center gap-3">
                <span translate="no" className="material-symbols-outlined text-xl">{item.icon}</span>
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
                  <span translate="no"
                    className="material-symbols-outlined text-sm text-amber-500"
                    title={tr("Restricted in Tier {tier}", { tier })}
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
            <span translate="no" className="material-symbols-outlined text-sm">storefront</span>
            {tr("Back to Store")}
          </Link>
        )}
        <div className="flex items-center justify-between gap-2 px-2 pt-2">
          <button
            type="button"
            onClick={() => onSelectView?.("worker-profile")}
            title={tr("View Worker Profile")}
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
            title={tr("Sign Out")}
            className="p-1.5 rounded-lg text-secondary hover:text-error hover:bg-error-container/50 transition-colors shrink-0"
          >
            <span translate="no" className="material-symbols-outlined text-lg">logout</span>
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
  /** Items shown in the bell menu. Opening the menu marks them as read. */
  notifications?: SellerNotification[];
  /** Optional extra callback, called every time the bell menu opens. */
  onNotificationsClick?: () => void;
  onQuickActionClick: () => void;
  onProfileClick?: () => void;
  avatarClassName?: string;
};

export type SellerNotification = {
  /**
   * Stable id. Put the value that matters in it (e.g. "low-stock-3"), so a
   * change shows the red dot again even if the user already read the old one.
   */
  id: string;
  icon: string;
  title: string;
  body?: string;
  tone?: "info" | "success" | "warning" | "error";
  onSelect?: () => void;
};

const SEEN_STORAGE_KEY = "hodowo-seller-notifications-seen";
const SEEN_CHANGE_EVENT = "hodowo-seller-notifications-seen-change";
const MAX_SEEN_IDS = 200;

function subscribeSeen(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SEEN_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SEEN_CHANGE_EVENT, onChange);
  };
}

function readSeenRaw(): string {
  try {
    return window.localStorage.getItem(SEEN_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parseSeen(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function markNotificationsSeen(ids: string[]) {
  const merged = Array.from(new Set([...parseSeen(readSeenRaw()), ...ids])).slice(-MAX_SEEN_IDS);
  try {
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Private mode or storage full: the dot simply comes back on reload.
  }
  window.dispatchEvent(new Event(SEEN_CHANGE_EVENT));
}

const TONE_CLASSES: Record<NonNullable<SellerNotification["tone"]>, string> = {
  info: "bg-primary-fixed text-primary",
  success: "bg-secondary-container text-on-secondary-container",
  warning: "bg-tertiary-fixed text-on-tertiary-fixed",
  error: "bg-error-container text-on-error-container",
};

function SellerNotificationsMenu({
  notifications,
  label,
  onOpen,
}: {
  notifications: SellerNotification[];
  label: string;
  onOpen?: () => void;
}) {
  const tr = useSellerT();
  const [isOpen, setIsOpen] = useState(false);
  const [freshIds, setFreshIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  // null on the server and during hydration, so the dot never flashes.
  const seenRaw = useSyncExternalStore(subscribeSeen, readSeenRaw, () => null);
  const seenIds = useMemo(() => (seenRaw === null ? null : new Set(parseSeen(seenRaw))), [seenRaw]);
  const unreadCount = seenIds === null ? 0 : notifications.filter((n) => !seenIds.has(n.id)).length;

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

  const toggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    // Remember which items were new at this opening, then mark all as read:
    // the red dot disappears as soon as the menu opens.
    setFreshIds(seenIds === null ? [] : notifications.filter((n) => !seenIds.has(n.id)).map((n) => n.id));
    markNotificationsSeen(notifications.map((n) => n.id));
    setIsOpen(true);
    onOpen?.();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        title={label}
        aria-label={unreadCount > 0 ? `${label} (${unreadCount})` : label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
      >
        <span translate="no" className="material-symbols-outlined text-xl">notifications</span>
        {unreadCount > 0 && (
          <span
            data-testid="notifications-dot"
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error ring-2 ring-surface-container-lowest"
          />
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full mt-2 w-80 max-h-[420px] overflow-y-auto rounded-xl bg-surface-container-lowest shadow-[0_12px_32px_rgba(0,0,0,0.14)] ring-1 ring-outline-variant/40 z-50"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/30">
            <span className="font-title-sm text-title-sm text-on-surface">{label}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {notifications.length === 1
                ? tr("1 notification")
                : tr("{count} notifications", { count: notifications.length })}
            </span>
          </div>
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <span translate="no" className="material-symbols-outlined text-3xl text-primary">notifications_off</span>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-2">
                {tr("You're all caught up.")}
              </p>
            </div>
          ) : (
            <ul className="py-1">
              {notifications.map((item) => {
                const isFresh = freshIds.includes(item.id);
                const content = (
                  <>
                    <span translate="no"
                      className={`material-symbols-outlined text-lg w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${TONE_CLASSES[item.tone ?? "info"]}`}
                    >
                      {item.icon}
                    </span>
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-label-md text-label-md text-on-surface">{item.title}</span>
                        {isFresh && (
                          <span className="px-1.5 py-0.5 rounded-full bg-error text-on-error text-[10px] font-label-sm uppercase tracking-wide">
                            {tr("New")}
                          </span>
                        )}
                      </span>
                      {item.body && (
                        <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{item.body}</span>
                      )}
                    </span>
                  </>
                );
                return (
                  <li key={item.id}>
                    {item.onSelect ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsOpen(false);
                          item.onSelect?.();
                        }}
                        className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-surface-container-low transition-colors ${isFresh ? "bg-primary-fixed/30" : ""}`}
                      >
                        {content}
                      </button>
                    ) : (
                      <div role="menuitem" className={`flex items-start gap-3 px-4 py-3 ${isFresh ? "bg-primary-fixed/30" : ""}`}>
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function SellerTopBar({
  seller,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  notifications = [],
  onNotificationsClick,
  onQuickActionClick,
  onProfileClick,
  avatarClassName = "bg-primary-container text-on-primary",
}: SellerTopBarProps) {
  const lang = useCookieLanguage();
  const tr = useSellerT();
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
          <span translate="no" className="material-symbols-outlined absolute left-3 text-secondary text-lg">search</span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder={t(lang, "topbar.search")}
            type="text"
            aria-label={tr("Search products")}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </form>

      <div className="flex items-center gap-4">
        <SellerNotificationsMenu
          notifications={notifications}
          label={t(lang, "topbar.notifications")}
          onOpen={onNotificationsClick}
        />

        <LanguageSwitcher className="bg-surface-container/60 px-3 py-2 font-label-md text-label-md" />

        <button
          type="button"
          onClick={onProfileClick}
          className="flex items-center gap-3 pl-3 hover:opacity-80 transition-opacity text-left"
          title={tr("View Worker Profile")}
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
        <span translate="no" className="material-symbols-outlined animate-spin">progress_activity</span>
        {message}
      </div>
    </div>
  );
}
