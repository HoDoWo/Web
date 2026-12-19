import React from "react";
import Link from "next/link";
import { BrandMark } from "../../_components/BrandMark";
import { PublicFooter } from "../../_components/PublicFooter";
import { HelpForm } from "./_components/HelpForm";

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
          <span translate="no" className="material-symbols-outlined text-lg">arrow_back</span>
          Back to Seller Portal
        </Link>
      </header>

      <main className="max-w-3xl mx-auto w-full px-6 py-16 flex-grow space-y-8">
        <div className="space-y-3">
          <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">Merchant Assistance</span>
          <h1 className="font-display-lg text-3xl md:text-4xl font-extrabold tracking-tight">Seller Help &amp; Support</h1>
          <p className="text-sm text-on-surface-variant">
            Get 24/7 technical assistance, API documentation, and logistics support. Contact us directly at <strong className="text-on-surface">hodowoudl@gmail.com</strong>.
          </p>
        </div>

        <div className="bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/30 shadow-md">
          <HelpForm />
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
