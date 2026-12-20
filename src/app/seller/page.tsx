import React from "react";
import Link from "next/link";
import { PublicHeader } from "../_components/PublicHeader";
import { PublicFooter } from "../_components/PublicFooter";

export default function SellerPortalLandingPage() {
  const steps = [
    { num: "1", icon: "verified_user", title: "Register & Verify Company", text: "Submit business details, VAT/tax ID, and warehouse hub." },
    { num: "2", icon: "inventory_2", title: "Sync OEM Inventory", text: "Upload SKUs and build catalog; Once published product will be in marketplace." },
    { num: "3", icon: "troubleshoot", title: "Instant Diagnostic Matching", text: "When a user diagnoses an error code, your exact matching part is surfaced." },
    { num: "4", icon: "local_shipping", title: "Auto-Dispatch & Payouts", text: "Pre-paid courier labels generate automatically; funds settle after delivery." },
  ];

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased flex flex-col justify-between">
      <PublicHeader currentPath="seller" />

      <main className="w-full pt-20 bg-surface flex-grow">
        <div className="flex flex-col w-full">
          {/* Top Header Strip & Title */}
          <section className="max-w-7xl mx-auto w-full px-6 lg:px-12 pt-12 pb-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-high rounded-full mb-3">
                  <span translate="no"
                    className="material-symbols-outlined text-[16px] text-primary"
                    style={{ fontVariationSettings: '"FILL" 1' }}
                  >
                    verified
                  </span>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
                    Certified OEM &amp; Partner Network
                  </span>
                </div>
                <h1 className="font-display-lg text-4xl lg:text-5xl font-extrabold text-on-surface tracking-tight">
                  Want to become a seller?
                </h1>
                <p className="font-body-lg text-lg text-on-surface-variant max-w-2xl mt-2">
                  Connect your inventory to active breakdown alerts. When users diagnose an error code in the Howdowo app, your exact OEM replacement part is matched and sold.
                </p>
              </div>

              <div className="flex items-center gap-4 mt-4 md:mt-0">
                <Link
                  href="/seller/login?tab=register"
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary-container font-semibold"
                >
                  Become a Seller
                </Link>
                <Link
                  href="/seller/login?tab=login"
                  className="inline-flex items-center justify-center rounded-lg bg-surface-container-low border border-outline-variant/30 px-6 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high font-semibold"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </section>

          {/* How Being a Seller Works */}
          <section className="max-w-7xl mx-auto w-full px-6 lg:px-12 mb-12">
            <div className="bg-surface-container-lowest rounded-xl shadow-md p-6 md:p-10 border border-outline-variant/30">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-variant/20 pb-6">
                <div>
                  <span className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider">
                    Seller Lifecycle
                  </span>
                  <h2 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface tracking-tight mt-1">
                    How Being a Seller Works
                  </h2>
                  <p className="font-body-md text-on-surface-variant mt-1">
                    From company verification to automated payouts in four streamlined steps.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {steps.map((step) => (
                  <div key={step.num} className="bg-surface-container-low/70 rounded-xl p-6 border border-outline-variant/30 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-bold text-sm flex items-center justify-center">
                          {step.num}
                        </span>
                        <span translate="no" className="material-symbols-outlined text-[24px] text-primary">
                          {step.icon}
                        </span>
                      </div>
                      <h3 className="font-title-md text-title-md text-on-surface font-semibold">
                        {step.title}
                      </h3>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-2">
                        {step.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Partner Tiers & Commission Structure */}
          <section className="max-w-7xl mx-auto w-full px-6 lg:px-12 mb-12">
            <div className="bg-surface-container-lowest rounded-xl shadow-md p-6 md:p-10 border border-outline-variant/30">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-variant/20 pb-6">
                <div>
                  <span className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider">
                    Transparent Economics
                  </span>
                  <h2 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface tracking-tight mt-1">
                    Partner Tiers &amp; Commission Structure
                  </h2>
                  <p className="font-body-md text-on-surface-variant mt-1">
                    Compare search &amp; diagnostic placement priority against platform sell commission across partner tiers.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Placement Priority vs. Sell Commission Bars */}
                <div className="lg:col-span-5 bg-surface-container-low/60 rounded-xl p-6 border border-outline-variant/30">
                  <div className="font-title-md text-title-md text-on-surface font-semibold mb-6">
                    Placement Priority vs. Sell Commission
                  </div>
                  <div className="space-y-6">
                    {/* Tier 1 Bar */}
                    <div>
                      <div className="flex items-center justify-between font-label-sm text-label-sm mb-2">
                        <span className="font-semibold text-on-surface">Tier 1 Partner</span>
                        <span className="text-primary font-bold">Top Priority • 5% Commission</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Placement</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: "100%" }} />
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Commission</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: "100%" }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Tier 2 Bar */}
                    <div>
                      <div className="flex items-center justify-between font-label-sm text-label-sm mb-2">
                        <span className="font-semibold text-on-surface">Tier 2 Partner</span>
                        <span className="text-on-surface-variant font-semibold">Standard Priority • 3% Commission</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Placement</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: "66%" }} />
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Commission</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: "66%" }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Tier 3 Bar */}
                    <div>
                      <div className="flex items-center justify-between font-label-sm text-label-sm mb-2">
                        <span className="font-semibold text-on-surface">Tier 3 / Standard</span>
                        <span className="text-on-surface-variant font-semibold">Base Priority • 1% Commission</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Placement</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: "35%" }} />
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-secondary w-20">Commission</span>
                          <div className="flex-1 h-3 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: "40%" }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 Tier Cards */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {/* Tier 1 Card */}
                  <div className="bg-surface-container-low rounded-xl p-5 border-2 border-primary flex flex-col justify-between shadow-sm relative">
                    <div className="mb-4">
                      <span className="px-2.5 py-1 rounded bg-primary text-on-primary font-label-sm text-xs font-bold uppercase inline-block">
                        Tier 1 Partner
                      </span>
                      <h3 className="font-title-md text-title-md text-on-surface font-bold mt-3 leading-snug">
                        Priority Placement • Higher Commission
                      </h3>
                      <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                        <span className="text-2xl font-extrabold text-primary">5%</span>
                        <span className="text-xs text-secondary font-medium">commission</span>
                        <span className="text-outline-variant">•</span>
                        <span className="text-sm font-bold text-on-surface whitespace-nowrap">$199 / mo</span>
                      </div>
                    </div>
                    <p className="font-body-sm text-xs text-on-surface-variant mb-4 leading-relaxed">
                      Products appear first at the top of diagnostic matches and marketplace results; includes Verified OEM badge and 24h Express SLA.
                    </p>
                    <div className="pt-3 border-t border-outline-variant/20 space-y-2">
                      <div className="font-label-sm text-xs text-primary font-bold uppercase">
                        Full Dashboard Access
                      </div>
                      <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                        <span translate="no" className="material-symbols-outlined text-sm text-emerald-600 shrink-0 mt-0.5">
                          check_circle
                        </span>
                        <span>Overview, Inventory, Add Product, Orders, Analytics &amp; AI Diagnostic Demand</span>
                      </div>
                    </div>
                  </div>

                  {/* Tier 2 Card */}
                  <div className="bg-surface-container-low/70 rounded-xl p-5 border border-outline-variant/30 flex flex-col justify-between">
                    <div className="mb-4">
                      <span className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface font-label-sm text-xs font-bold uppercase inline-block">
                        Tier 2 Partner
                      </span>
                      <h3 className="font-title-md text-title-md text-on-surface font-bold mt-3 leading-snug">
                        Standard Placement • Moderate Commission
                      </h3>
                      <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                        <span className="text-2xl font-extrabold text-on-surface">3%</span>
                        <span className="text-xs text-secondary font-medium">commission</span>
                        <span className="text-outline-variant">•</span>
                        <span className="text-sm font-bold text-on-surface whitespace-nowrap">$79 / mo</span>
                      </div>
                    </div>
                    <p className="font-body-sm text-xs text-on-surface-variant mb-4 leading-relaxed">
                      Products appear after Tier 1 listings in search and diagnostic results with a lower platform sell commission rate.
                    </p>
                    <div className="pt-3 border-t border-outline-variant/20 space-y-2">
                      <div className="font-label-sm text-xs text-on-surface font-bold uppercase">
                        Standard Dashboard Access
                      </div>
                      <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                        <span translate="no" className="material-symbols-outlined text-sm text-emerald-600 shrink-0 mt-0.5">
                          check_circle
                        </span>
                        <span>Inventory, Orders &amp; Basic Analytics</span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-secondary">
                        <span translate="no" className="material-symbols-outlined text-sm text-outline shrink-0 mt-0.5">
                          block
                        </span>
                        <span>AI Diagnostic Demand restricted</span>
                      </div>
                    </div>
                  </div>

                  {/* Tier 3 Card */}
                  <div className="bg-surface-container-low/70 rounded-xl p-5 border border-outline-variant/30 flex flex-col justify-between">
                    <div className="mb-4">
                      <span className="px-2.5 py-1 rounded bg-surface-container-high text-on-surface font-label-sm text-xs font-bold uppercase inline-block">
                        Tier 3 / Standard
                      </span>
                      <h3 className="font-title-md text-title-md text-on-surface font-bold mt-3 leading-snug">
                        Base Placement • Lowest Commission
                      </h3>
                      <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                        <span className="text-2xl font-extrabold text-on-surface">1%</span>
                        <span className="text-xs text-secondary font-medium">commission</span>
                        <span className="text-outline-variant">•</span>
                        <span className="text-sm font-bold text-on-surface whitespace-nowrap">$29 / mo</span>
                      </div>
                    </div>
                    <p className="font-body-sm text-xs text-on-surface-variant mb-4 leading-relaxed">
                      Products appear after Tier 2 listings in search and diagnostic results with the lowest platform sell commission rate.
                    </p>
                    <div className="pt-3 border-t border-outline-variant/20 space-y-2">
                      <div className="font-label-sm text-xs text-on-surface font-bold uppercase">
                        Basic Dashboard Access
                      </div>
                      <div className="flex items-start gap-2 text-xs text-on-surface-variant">
                        <span translate="no" className="material-symbols-outlined text-sm text-emerald-600 shrink-0 mt-0.5">
                          check_circle
                        </span>
                        <span>Inventory, Add Product &amp; Orders only</span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-secondary">
                        <span translate="no" className="material-symbols-outlined text-sm text-outline shrink-0 mt-0.5">
                          block
                        </span>
                        <span>Analytics &amp; AI Diagnostic Demand restricted</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Inside the Seller Central Dashboard Preview */}
          <section className="max-w-7xl mx-auto w-full px-6 lg:px-12 mb-16">
            <div className="bg-surface-container-lowest rounded-xl shadow-md p-6 md:p-10 border border-outline-variant/30">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline-variant/20 pb-6">
                <div>
                  <span className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider">
                    Seller Central Preview
                  </span>
                  <h2 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface tracking-tight mt-1">
                    Inside the Seller Central Dashboard
                  </h2>
                  <p className="font-body-md text-on-surface-variant mt-1">
                    Manage OEM inventory, track AI-matched orders, and monitor fulfillment SLAs from one unified workspace.
                  </p>
                </div>
              </div>

              {/* Dashboard Mockup */}
              <div className="rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm bg-surface-container-lowest">
                <div className="bg-surface-container-low px-4 py-2 flex items-center justify-between border-b border-outline-variant/30">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="font-label-sm text-xs text-on-surface-variant font-medium">
                    seller.howdowo.com/dashboard
                  </span>
                  <span className="font-label-sm text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Synced
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <aside className="lg:col-span-3 bg-surface-container-low/70 border-b lg:border-b-0 lg:border-r border-outline-variant/30 p-4 flex flex-col justify-between gap-4">
                    <div className="flex flex-col gap-4">
                      <div className="pb-3 border-b border-outline-variant/20">
                        <div className="font-title-md text-title-md text-primary font-bold">Howdowo</div>
                        <div className="font-label-sm text-xs text-on-surface-variant uppercase tracking-wider">
                          SELLER CENTRAL
                        </div>
                      </div>

                      <div className="bg-surface-container-lowest rounded-lg p-3 border border-outline-variant/30 shadow-sm">
                        <div className="flex items-center gap-2">
                          <span translate="no" className="material-symbols-outlined text-lg text-primary">verified</span>
                          <div>
                            <div className="font-label-md text-xs text-on-surface font-semibold">
                              Bosch Official Partner
                            </div>
                            <div className="font-label-sm text-xs text-primary font-medium">
                              Tier 1 Supplier
                            </div>
                          </div>
                        </div>
                      </div>

                      <nav className="flex flex-col gap-1">
                        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-primary text-on-primary font-label-md text-xs font-semibold">
                          <span translate="no" className="material-symbols-outlined text-base">dashboard</span>
                          <span>Overview</span>
                        </div>
                        <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high font-label-md text-xs font-semibold">
                          <span translate="no" className="material-symbols-outlined text-base">inventory_2</span>
                          <span>Inventory Products</span>
                        </div>
                        <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high font-label-md text-xs font-semibold">
                          <span translate="no" className="material-symbols-outlined text-base">add_box</span>
                          <span>Add Product</span>
                        </div>
                        <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high font-label-md text-xs font-semibold">
                          <span translate="no" className="material-symbols-outlined text-base">shopping_bag</span>
                          <span>Orders</span>
                        </div>
                        <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high font-label-md text-xs font-semibold">
                          <span translate="no" className="material-symbols-outlined text-base">analytics</span>
                          <span>Analytics</span>
                        </div>
                      </nav>
                    </div>

                    <div className="bg-surface-container-lowest rounded-lg p-3 border border-outline-variant/30">
                      <div className="font-label-md text-xs text-on-surface font-semibold">Bosch Logistics EU</div>
                      <div className="font-label-sm text-xs text-on-surface-variant">seller-id: #4920</div>
                    </div>
                  </aside>

                  <div className="lg:col-span-9 p-6 flex flex-col gap-6 bg-surface-container-lowest">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-outline-variant/20">
                      <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/30 flex-1 max-w-md">
                        <span translate="no" className="material-symbols-outlined text-base text-secondary">search</span>
                        <span className="font-body-sm text-xs text-on-surface-variant">
                          Search SKUs, order tokens, serials...
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-sm text-xs font-bold">
                          MV
                        </div>
                        <div className="text-left">
                          <div className="font-label-md text-xs text-on-surface font-semibold">Marcus Vance</div>
                          <div className="font-label-sm text-xs text-on-surface-variant">Admin • Parts Specialist</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant/20">
                        <div className="font-label-sm text-xs text-secondary uppercase font-semibold">MONTHLY REVENUE</div>
                        <div className="font-headline-md text-xl text-on-surface font-bold mt-1">$38,420</div>
                        <div className="font-body-sm text-xs text-emerald-600 mt-1">vs. $32,450 prior period</div>
                      </div>
                      <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant/20">
                        <div className="font-label-sm text-xs text-secondary uppercase font-semibold">ACTIVE ORDERS</div>
                        <div className="font-headline-md text-xl text-on-surface font-bold mt-1">42</div>
                        <div className="font-body-sm text-xs text-on-surface-variant mt-1">8 pending dispatch</div>
                      </div>
                      <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant/20">
                        <div className="font-label-sm text-xs text-secondary uppercase font-semibold">FULFILLMENT SLA</div>
                        <div className="font-headline-md text-xl text-emerald-600 font-bold mt-1">99.2%</div>
                        <div className="font-body-sm text-xs text-on-surface-variant mt-1">Target 98.5%</div>
                      </div>
                      <div className="bg-surface-container-low p-4 rounded-lg border border-outline-variant/20">
                        <div className="font-label-sm text-xs text-secondary uppercase font-semibold">STORE RATING</div>
                        <div className="font-headline-md text-xl text-primary font-bold mt-1">4.9 / 5</div>
                        <div className="font-body-sm text-xs text-on-surface-variant mt-1">1,284 verified reviews</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-7 bg-surface-container-low/60 rounded-lg p-4 border border-outline-variant/20 overflow-x-auto">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-title-md text-sm text-on-surface font-semibold">Recent Orders</span>
                          <span className="font-label-sm text-xs text-primary font-semibold">Live Feed</span>
                        </div>
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-secondary font-semibold uppercase tracking-wider border-b border-outline-variant/30">
                              <th className="py-1.5">Order</th>
                              <th className="py-1.5">Part</th>
                              <th className="py-1.5">Destination</th>
                              <th className="py-1.5">Amount</th>
                              <th className="py-1.5 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline-variant/20">
                            <tr>
                              <td className="py-2 font-medium text-on-surface">#ORD-88412</td>
                              <td className="py-2 text-on-surface">Drain Pump Assembly</td>
                              <td className="py-2 text-on-surface-variant">Munich, DE</td>
                              <td className="py-2 font-semibold text-on-surface">$84.50</td>
                              <td className="py-2 text-right"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">Pending Dispatch</span></td>
                            </tr>
                            <tr>
                              <td className="py-2 font-medium text-on-surface">#ORD-88409</td>
                              <td className="py-2 text-on-surface">Drum Door Rubber Seal</td>
                              <td className="py-2 text-on-surface-variant">Lyon, FR</td>
                              <td className="py-2 font-semibold text-on-surface">$62.00</td>
                              <td className="py-2 text-right"><span className="px-2 py-0.5 rounded bg-emerald-500 text-on-primary text-[10px] font-bold">Shipped</span></td>
                            </tr>
                            <tr>
                              <td className="py-2 font-medium text-on-surface">#ORD-88395</td>
                              <td className="py-2 text-on-surface">NTC Thermal Sensor</td>
                              <td className="py-2 text-on-surface-variant">Rotterdam, NL</td>
                              <td className="py-2 font-semibold text-on-surface">$34.90</td>
                              <td className="py-2 text-right"><span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-fixed text-[10px] font-bold">Delivered</span></td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div className="lg:col-span-5 flex flex-col gap-4">
                        <div className="bg-surface-container-low/60 rounded-lg p-4 border border-outline-variant/20">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-title-md text-sm text-on-surface font-semibold">Low Stock Alerts</span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">3 Critical</span>
                          </div>
                          <p className="text-xs text-on-surface-variant">3 OEM SKUs below safety threshold for immediate dispatch.</p>
                        </div>
                        <div className="bg-surface-container-low/60 rounded-lg p-4 border border-outline-variant/20">
                          <div className="font-title-md text-sm text-on-surface font-semibold mb-2">AI Diagnostic Demand</div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between bg-surface-container-lowest px-3 py-1.5 rounded border border-outline-variant/20 text-xs">
                              <span className="font-medium text-on-surface">E18 Drain Pump</span>
                              <span className="text-emerald-600 font-bold">+42% searches</span>
                            </div>
                            <div className="flex items-center justify-between bg-surface-container-lowest px-3 py-1.5 rounded border border-outline-variant/20 text-xs">
                              <span className="font-medium text-on-surface">E02 Water Emptying</span>
                              <span className="text-emerald-600 font-bold">+26% searches</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
