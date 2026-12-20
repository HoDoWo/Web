import React from "react";
import Link from "next/link";
import { BrandMark } from "../../_components/BrandMark";
import { PublicFooter } from "../../_components/PublicFooter";

export default function SellerPrivacyPage() {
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
          <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">Legal &amp; Compliance</span>
          <h1 className="font-display-lg text-3xl md:text-4xl font-extrabold tracking-tight">Seller Privacy Policy</h1>
          <p className="text-sm text-on-surface-variant">Last updated: January 2025</p>
        </div>

        <div className="space-y-6 text-on-surface-variant text-base leading-relaxed bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-xl font-bold text-on-surface">1. Information We Collect</h2>
          <p>
            Howdowo Inc. collects business and merchant information necessary to operate Seller Central, including verified legal company names, VIES/VAT numbers, warehouse dispatch hub addresses, authorized representative contact details, and banking/settlement IBAN information.
          </p>

          <h2 className="text-xl font-bold text-on-surface">2. Use of Telemetry &amp; Diagnostics</h2>
          <p>
            When OEM replacement parts are matched with user breakdown error codes in the Howdowo diagnostics app, we process SKU views, cart additions, fulfillment SLAs, and delivery tracking updates to calculate merchant analytics and commission settlements.
          </p>

          <h2 className="text-xl font-bold text-on-surface">3. Data Security &amp; Compliance</h2>
          <p>
            All merchant data is encrypted in transit and at rest in compliance with GDPR and enterprise security standards. We never sell or share proprietary warehouse inventory metrics with unauthorized third parties.
          </p>

          <h2 className="text-xl font-bold text-on-surface">4. Contact Our Privacy Team</h2>
          <p>
            For privacy inquiries or data subject access requests, please contact our Data Protection Officer at <a href="mailto:privacy@howdowo.com" className="text-primary font-semibold hover:underline">privacy@howdowo.com</a>.
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
