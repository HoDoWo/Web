import React from "react";
import Link from "next/link";
import { BrandMark } from "../../_components/BrandMark";
import { PublicFooter } from "../../_components/PublicFooter";

export default function SellerTermsPage() {
  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased flex flex-col justify-between">
      <header className="h-20 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] px-6 lg:px-12 flex items-center justify-between">
        <Link href="/seller" className="flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <div className="flex flex-col">
            <span className="font-headline-md text-headline-md leading-tight tracking-tight text-primary font-bold">
              Howdowo
            </span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
              SELLER CENTRAL
            </span>
          </div>
        </Link>
        <Link
          href="/seller"
          className="font-label-lg text-label-lg text-on-surface hover:text-primary transition-colors flex items-center gap-2"
        >
          <span translate="no" className="material-symbols-outlined text-lg">arrow_back</span>
          Back to Seller Portal
        </Link>
      </header>

      <main className="max-w-4xl mx-auto w-full px-6 py-16 flex-grow space-y-8">
        <div className="space-y-3">
          <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">Partner Agreement</span>
          <h1 className="font-display-lg text-3xl md:text-4xl font-extrabold tracking-tight">Seller Terms of Service</h1>
          <p className="text-sm text-on-surface-variant">Last updated: January 2025</p>
        </div>

        <div className="space-y-6 text-on-surface-variant text-base leading-relaxed bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-xl font-bold text-on-surface">1. Partner Tiers &amp; Commission</h2>
          <p>
            Howdowo operates a tiered partner system (Tier 1 Partner at $199/mo with 5% commission; Tier 2 Partner at $79/mo with 3% commission; Tier 3 / Standard at $29/mo with 1% commission). Placement priority in diagnostic and marketplace search results correlates directly with the selected partner tier.
          </p>

          <h2 className="text-xl font-bold text-on-surface">2. Fulfillment &amp; SLAs</h2>
          <p>
            Approved merchants agree to maintain the fulfillment SLA corresponding to their tier (e.g., 24h Express SLA for Tier 1). Pre-paid courier labels are generated automatically through Seller Central upon order placement.
          </p>

          <h2 className="text-xl font-bold text-on-surface">3. Genuine OEM Parts Warranty</h2>
          <p>
            All parts listed and sold through the Howdowo marketplace by authorized vendors must be genuine OEM or certified Grade-A refurbished with guaranteed compatibility for the specified appliance model series.
          </p>

          <h2 className="text-xl font-bold text-on-surface">4. Termination &amp; Settlement</h2>
          <p>
            Subscriptions renew monthly and may be cancelled at any time from the Company Profile settings. Final payouts are settled automatically within 24 hours of verified delivery confirmation.
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
