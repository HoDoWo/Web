"use client";

import React, { useState } from "react";
import type { SellerCompany, SellerPerson } from "./SellerShell";

type SellerProfileSectionProps = {
  company: SellerCompany;
  seller: SellerPerson;
  onSaveProfile: (data: {
    storeName: string;
    storeDescription: string;
    supportEmail: string;
    supportPhone: string;
    legalName: string;
    vatId: string;
    regNumber: string;
    warehouseLocation: string;
  }) => Promise<void>;
  showToast: (message: string, icon?: string) => void;
};

export function SellerProfileSection({
  company,
  seller,
  onSaveProfile,
  showToast,
}: SellerProfileSectionProps) {
  const [storeName, setStoreName] = useState(
    company.display_hub || company.short_name || company.legal_name || "Bosch Logistics EU"
  );
  const [storeDescription, setStoreDescription] = useState(
    "Authorized European distribution hub for OEM Bosch home appliance replacement parts, diagnostic sensors, and certified repair kits with 24-hour dispatch."
  );
  const [supportEmail, setSupportEmail] = useState(seller.email || "support@bsh-distribution.de");
  const [supportPhone, setSupportPhone] = useState(company.phone || "+49 89 4590 2810");
  const [legalName, setLegalName] = useState(
    company.legal_name || "Bosch Home Appliances Distribution GmbH"
  );
  const [vatId, setVatId] = useState(company.vat_id || "DE283910482");
  const [regNumber, setRegNumber] = useState("HRB 104928");
  const [warehouseLocation, setWarehouseLocation] = useState(
    company.warehouse_location || "Munich Central Depot #1"
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveProfile({
        storeName,
        storeDescription,
        supportEmail,
        supportPhone,
        legalName,
        vatId,
        regNumber,
        warehouseLocation,
      });
      showToast("Seller profile changes saved.", "check_circle");
    } catch {
      showToast("Failed to save changes. Please try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="flex-1 p-6 md:p-8 lg:px-12 lg:py-8 max-w-[1280px] w-full mx-auto">
      {/* 1) Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-headline-lg font-headline-lg text-on-surface">Seller Profile</h1>
          </div>
          <p className="text-body-md font-body-md text-on-surface-variant mt-1">
            Manage your storefront identity, European tax compliance, and automated payout preferences.
          </p>
        </div>
        <button
          id="saveChangesBtn"
          type="button"
          disabled={isSaving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-primary-container text-on-primary text-label-lg font-label-lg shadow-sm hover:bg-primary active:scale-[0.98] transition-all duration-200 shrink-0 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[20px]" data-icon="save">
            {isSaving ? "progress_activity" : "save"}
          </span>
          <span>{isSaving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {/* Bento Grid Layout for Profile Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2) Storefront Identity Card (Spans 7 cols on desktop) */}
        <section className="lg:col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
                <span className="material-symbols-outlined" data-icon="storefront">
                  storefront
                </span>
              </div>
              <div>
                <h2 className="text-title-md font-title-md text-on-surface">Storefront Identity</h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  Public merchant details visible to buyers and technicians
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="storeName">
                Store Name
              </label>
              <input
                id="storeName"
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full h-[52px] px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
              />
            </div>
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="storeDescription">
                Store Description
              </label>
              <textarea
                id="storeDescription"
                rows={3}
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                className="w-full p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors resize-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="supportEmail">
                  Support Email
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]"
                    data-icon="mail"
                  >
                    mail
                  </span>
                  <input
                    id="supportEmail"
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full h-[52px] pl-11 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="supportPhone">
                  Phone
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]"
                    data-icon="call"
                  >
                    call
                  </span>
                  <input
                    id="supportPhone"
                    type="tel"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="w-full h-[52px] pl-11 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4) Fulfillment & Payouts Card (Spans 5 cols on desktop) */}
        <section className="lg:col-span-5 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
                <span className="material-symbols-outlined" data-icon="local_shipping">
                  local_shipping
                </span>
              </div>
              <div>
                <h2 className="text-title-md font-title-md text-on-surface">Fulfillment &amp; Payouts</h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant">Logistics SLA and settlement account</p>
              </div>
            </div>
            <div className="space-y-4">
              {/* Default Fulfillment */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">Default Fulfillment</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-primary bg-primary-fixed px-2 py-0.5 rounded-full">
                    ACTIVE
                  </span>
                </div>
                <div className="text-title-md font-title-md text-on-surface">Howdowo Direct 24h</div>
              </div>

              {/* Payout Method */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">Payout Method</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-on-primary-fixed-variant bg-primary-fixed px-2 py-0.5 rounded-full">
                    <span
                      className="material-symbols-outlined text-[14px]"
                      data-icon="check_circle"
                      style={{ fontVariationSettings: '"FILL" 1' }}
                    >
                      check_circle
                    </span>
                    VERIFIED
                  </span>
                </div>
                <div className="flex items-center gap-2 text-title-md font-title-md text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[20px]" data-icon="account_balance">
                    account_balance
                  </span>
                  <span>Verified IBAN ending in 4820</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3) Business & Tax Details Card (Spans 12 cols on desktop) */}
        <section className="lg:col-span-12 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
                <span className="material-symbols-outlined" data-icon="business_center">
                  business_center
                </span>
              </div>
              <div>
                <h2 className="text-title-md font-title-md text-on-surface">Business &amp; Tax Details</h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  Verified corporate registration and European VAT compliance
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="legalName">
                Company Legal Name
              </label>
              <input
                id="legalName"
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="w-full h-[52px] px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
              />
            </div>
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="vatId">
                Tax / VAT ID
              </label>
              <input
                id="vatId"
                type="text"
                value={vatId}
                onChange={(e) => setVatId(e.target.value)}
                className="w-full h-[52px] px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
              />
            </div>
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="regNumber">
                Business Registration
              </label>
              <input
                id="regNumber"
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                className="w-full h-[52px] px-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
              />
            </div>
            <div>
              <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor="warehouseLocation">
                Warehouse Dispatch Location
              </label>
              <div className="relative">
                <span
                  className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]"
                  data-icon="location_on"
                >
                  location_on
                </span>
                <input
                  id="warehouseLocation"
                  type="text"
                  value={warehouseLocation}
                  onChange={(e) => setWarehouseLocation(e.target.value)}
                  className="w-full h-[52px] pl-11 pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
