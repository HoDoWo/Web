import React from "react";
import Link from "next/link";
import { BrandMark } from "../../_components/BrandMark";
import { PublicFooter } from "../../_components/PublicFooter";

export default function SellerHelpPage() {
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
          <span className="material-symbols-outlined text-lg">arrow_back</span>
          Back to Seller Portal
        </Link>
      </header>

      <main className="max-w-4xl mx-auto w-full px-6 py-16 flex-grow space-y-8">
        <div className="space-y-3">
          <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">Merchant Assistance</span>
          <h1 className="font-display-lg text-3xl md:text-4xl font-extrabold tracking-tight">Seller Help &amp; Support</h1>
          <p className="text-sm text-on-surface-variant">Get 24/7 technical assistance, API documentation, and logistics support.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-2xl">support_agent</span>
            </div>
            <h2 className="text-xl font-bold text-on-surface">Partner Success Desk</h2>
            <p className="text-sm text-on-surface-variant">Direct phone and priority ticketing for Tier 1 and Tier 2 partners.</p>
            <a href="mailto:partners@howdowo.com" className="inline-block text-primary font-semibold hover:underline text-sm">
              partners@howdowo.com →
            </a>
          </div>

          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
              <span className="material-symbols-outlined text-2xl">api</span>
            </div>
            <h2 className="text-xl font-bold text-on-surface">API &amp; Inventory Sync Docs</h2>
            <p className="text-sm text-on-surface-variant">Automated ERP, WooCommerce, and Shopify CSV/API sync guides.</p>
            <Link href="/seller" className="inline-block text-primary font-semibold hover:underline text-sm">
              View Documentation →
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
