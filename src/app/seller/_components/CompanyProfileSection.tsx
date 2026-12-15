"use client";

import React, { useState } from "react";
import type { SellerCompany, SellerPerson } from "./SellerShell";
import { ProfileCard, ProfileField, ProfileHeader } from "./ProfileComponents";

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
  showToast: (message: string, icon?: string) => void;
};

export function CompanyProfileSection({
  company,
  seller,
  onSaveProfile,
  showToast,
}: CompanyProfileSectionProps) {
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
      showToast("Company profile changes saved.", "check_circle");
    } catch {
      showToast("Failed to save company profile.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-6">
      <ProfileHeader
        title="Company Profile"
        description="Manage your public storefront identity, European tax compliance, and fulfillment hubs."
        isSaving={isSaving}
        onSave={handleSave}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ProfileCard
            icon="storefront"
            title="Storefront Identity"
            subtitle="Public merchant details visible to buyers and technicians"
          >
            <div className="space-y-5">
              <ProfileField
                id="storeName"
                label="Store Name"
                value={storeName}
                onChange={setStoreName}
              />
              <ProfileField
                id="storeDescription"
                label="Store Description"
                value={storeDescription}
                onChange={setStoreDescription}
                rows={3}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ProfileField
                  id="supportEmail"
                  label="Support Email"
                  type="email"
                  value={supportEmail}
                  onChange={setSupportEmail}
                  icon="mail"
                />
                <ProfileField
                  id="supportPhone"
                  label="Phone"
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
            title="Fulfillment & Payouts"
            subtitle="Logistics SLA and settlement account"
            className="h-full flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">Default Fulfillment</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-primary bg-primary-fixed px-2 py-0.5 rounded-full">ACTIVE</span>
                </div>
                <div className="text-title-md font-title-md text-on-surface">Howdowo Direct 24h</div>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-label-md font-label-md text-on-surface-variant">Payout Method</span>
                  <span className="inline-flex items-center gap-1 text-label-sm font-label-sm text-on-primary-fixed-variant bg-primary-fixed px-2 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: '"FILL" 1' }}>check_circle</span>
                    VERIFIED
                  </span>
                </div>
                <div className="flex items-center gap-2 text-title-md font-title-md text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[20px]">account_balance</span>
                  <span>Verified IBAN ending in 4820</span>
                </div>
              </div>
            </div>
          </ProfileCard>
        </div>

        <div className="lg:col-span-12">
          <ProfileCard
            icon="business_center"
            title="Business & Tax Details"
            subtitle="Verified corporate registration and European VAT compliance"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <ProfileField
                id="legalName"
                label="Company Legal Name"
                value={legalName}
                onChange={setLegalName}
              />
              <ProfileField
                id="vatId"
                label="Tax / VAT ID"
                value={vatId}
                onChange={setVatId}
              />
              <ProfileField
                id="regNumber"
                label="Business Registration"
                value={regNumber}
                onChange={setRegNumber}
              />
              <ProfileField
                id="warehouseLocation"
                label="Warehouse Dispatch Location"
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
