"use client";

import React, { useEffect, useState } from "react";
import type { SellerCompany, SellerPerson } from "./SellerShell";
import { ProfileCard, ProfileField, ProfileHeader } from "./ProfileComponents";
import { useSellerT } from "@/app/_lib/seller-i18n";

type CompanyProfileSectionProps = {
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
  onUpdateTier?: (newTier: number) => Promise<void>;
  showToast: (message: string, icon?: string) => void;
};

export function CompanyProfileSection({
  company,
  seller,
  onSaveProfile,
  onUpdateTier,
  showToast,
}: CompanyProfileSectionProps) {
  const tr = useSellerT();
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
  const [currentTier, setCurrentTier] = useState<number>(company.partner_tier || 3);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingTier, setIsUpdatingTier] = useState(false);

  useEffect(() => {
    setCurrentTier(company.partner_tier || 3);
  }, [company.partner_tier]);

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
      showToast(tr("Company profile changes saved."), "check_circle");
    } catch {
      showToast(tr("Failed to save company profile."), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTierChange = async (tier: number) => {
    if (tier === currentTier) return;
    setIsUpdatingTier(true);
    try {
      if (onUpdateTier) {
        await onUpdateTier(tier);
      } else {
        const raw = window.localStorage.getItem("hodowo_seller_session");
        const token = raw ? (JSON.parse(raw) as { token?: string }).token : undefined;
        const res = await fetch(`/api/sellers/companies/${company.id}/tier?tier=${tier}`, {
          method: "PATCH",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error("Tier update failed");
      }
      setCurrentTier(tier);
      showToast(tr("Partner tier updated to Tier {tier}.", { tier }), "verified");
    } catch {
      showToast(tr("Could not update partner tier."), "error");
    } finally {
      setIsUpdatingTier(false);
    }
  };

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-6">
      <ProfileHeader
        title={tr("Company Profile & Partner Tier")}
        description={tr("Manage your storefront identity, European tax compliance, and partner tier subscription.")}
        isSaving={isSaving}
        onSave={handleSave}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ProfileCard
            icon="storefront"
            title={tr("Storefront Identity")}
            subtitle="Public merchant details visible to buyers and technicians"
          >
            <div className="space-y-5">
              <ProfileField
                id="storeName"
                label={tr("Store Name")}
                value={storeName}
                onChange={setStoreName}
              />
              <ProfileField
                id="storeDescription"
                label={tr("Store Description")}
                value={storeDescription}
                onChange={setStoreDescription}
                rows={3}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ProfileField
                  id="supportEmail"
                  label={tr("Support Email")}
                  type="email"
                  value={supportEmail}
                  onChange={setSupportEmail}
                  icon="mail"
                />
                <ProfileField
                  id="supportPhone"
                  label={tr("Phone")}
                  type="tel"
                  value={supportPhone}
                  onChange={setSupportPhone}
                  icon="call"
                />
              </div>
            </div>
          </ProfileCard>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between">
          <ProfileCard
            icon="local_shipping"
            title={tr("Fulfillment & Payouts")}
            subtitle="Logistics SLA and settlement account"
            className="h-full flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">{tr("Default Fulfillment")}</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-primary bg-primary-fixed px-2 py-0.5 rounded-full">
                    {tr("ACTIVE")}
                  </span>
                </div>
                <div className="text-title-md font-title-md text-on-surface">{tr("Howdowo Direct 24h")}</div>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">{tr("Payout Method")}</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-on-primary-fixed-variant bg-primary-fixed px-2 py-0.5 rounded-full">
                    <span translate="no" className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: '"FILL" 1' }}>
                      check_circle
                    </span>
                    {tr("VERIFIED")}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-title-md font-title-md text-on-surface">
                  <span translate="no" className="material-symbols-outlined text-primary text-[20px]">account_balance</span>
                  <span>{tr("Verified IBAN ending in 4820")}</span>
                </div>
              </div>
            </div>
          </ProfileCard>
        </div>

        {/* Partner Tier Subscription Selection Card */}
        <div className="lg:col-span-12">
          <ProfileCard
            icon="military_tech"
            title={tr("Partner Tier & Commission Plan")}
            subtitle="Select your partner tier to adjust search placement priority and dashboard feature access"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Tier 1 Card */}
              <div
                className={`p-5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                  currentTier === 1
                    ? "border-primary bg-surface-container-low shadow-sm"
                    : "border-outline-variant/40 bg-surface-container-lowest"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-primary text-on-primary font-label-sm text-xs font-bold uppercase">
                      {tr("Tier 1 Partner")}
                    </span>
                    {currentTier === 1 && (
                      <span className="text-xs font-bold text-primary flex items-center gap-1">
                        <span translate="no" className="material-symbols-outlined text-sm">check_circle</span> {tr("Active Plan")}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-primary">5%</span>
                    <span className="text-xs text-secondary">{tr("commission")}</span>
                    <span className="text-outline-variant">•</span>
                    <span className="text-sm font-bold text-on-surface">{tr("$199 / mo")}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-2">
                    {tr("Top Priority Placement, Verified OEM badge, 24h Express SLA, Full Dashboard & AI Demand Access.")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={currentTier === 1 || isUpdatingTier}
                  onClick={() => handleTierChange(1)}
                  className={`mt-4 w-full py-2 rounded-lg font-semibold text-xs transition-colors ${
                    currentTier === 1
                      ? "bg-primary/10 text-primary cursor-default font-bold"
                      : "bg-primary text-on-primary hover:bg-primary-container"
                  }`}
                >
                  {currentTier === 1 ? tr("Current Tier") : tr("Switch to Tier 1")}
                </button>
              </div>

              {/* Tier 2 Card */}
              <div
                className={`p-5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                  currentTier === 2
                    ? "border-primary bg-surface-container-low shadow-sm"
                    : "border-outline-variant/40 bg-surface-container-lowest"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-surface-container-high text-on-surface font-label-sm text-xs font-bold uppercase">
                      {tr("Tier 2 Partner")}
                    </span>
                    {currentTier === 2 && (
                      <span className="text-xs font-bold text-primary flex items-center gap-1">
                        <span translate="no" className="material-symbols-outlined text-sm">check_circle</span> {tr("Active Plan")}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-on-surface">3%</span>
                    <span className="text-xs text-secondary">{tr("commission")}</span>
                    <span className="text-outline-variant">•</span>
                    <span className="text-sm font-bold text-on-surface">{tr("$79 / mo")}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-2">
                    {tr("Standard Placement, Inventory, Add Product & Orders Access, Basic Analytics (AI Diagnostic Demand Restricted).")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={currentTier === 2 || isUpdatingTier}
                  onClick={() => handleTierChange(2)}
                  className={`mt-4 w-full py-2 rounded-lg font-semibold text-xs transition-colors ${
                    currentTier === 2
                      ? "bg-primary/10 text-primary cursor-default font-bold"
                      : "bg-surface-container-high text-on-surface hover:bg-surface-container-highest"
                  }`}
                >
                  {currentTier === 2 ? tr("Current Tier") : tr("Switch to Tier 2")}
                </button>
              </div>

              {/* Tier 3 Card */}
              <div
                className={`p-5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                  currentTier === 3
                    ? "border-primary bg-surface-container-low shadow-sm"
                    : "border-outline-variant/40 bg-surface-container-lowest"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-surface-container-high text-on-surface font-label-sm text-xs font-bold uppercase">
                      {tr("Tier 3 / Standard")}
                    </span>
                    {currentTier === 3 && (
                      <span className="text-xs font-bold text-primary flex items-center gap-1">
                        <span translate="no" className="material-symbols-outlined text-sm">check_circle</span> {tr("Active Plan")}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-on-surface">1%</span>
                    <span className="text-xs text-secondary">{tr("commission")}</span>
                    <span className="text-outline-variant">•</span>
                    <span className="text-sm font-bold text-on-surface">{tr("$29 / mo")}</span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-2">
                    {tr("Base Placement, Inventory, Add Product & Orders Access Only (Overview, Analytics & AI Demand Restricted).")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={currentTier === 3 || isUpdatingTier}
                  onClick={() => handleTierChange(3)}
                  className={`mt-4 w-full py-2 rounded-lg font-semibold text-xs transition-colors ${
                    currentTier === 3
                      ? "bg-primary/10 text-primary cursor-default font-bold"
                      : "bg-surface-container-high text-on-surface hover:bg-surface-container-highest"
                  }`}
                >
                  {currentTier === 3 ? tr("Current Tier") : tr("Switch to Tier 3")}
                </button>
              </div>
            </div>
          </ProfileCard>
        </div>

        <div className="lg:col-span-12">
          <ProfileCard
            icon="business_center"
            title={tr("Business & Tax Details")}
            subtitle="Verified corporate registration and European VAT compliance"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <ProfileField
                id="legalName"
                label={tr("Company Legal Name")}
                value={legalName}
                onChange={setLegalName}
              />
              <ProfileField
                id="vatId"
                label={tr("Tax / VAT ID")}
                value={vatId}
                onChange={setVatId}
              />
              <ProfileField
                id="regNumber"
                label={tr("Business Registration")}
                value={regNumber}
                onChange={setRegNumber}
              />
              <ProfileField
                id="warehouseLocation"
                label={tr("Warehouse Dispatch Location")}
                value={warehouseLocation}
                onChange={setWarehouseLocation}
                icon="location_on"
              />
            </div>
          </ProfileCard>
        </div>
      </div>
    </main>
  );
}
