"use client";

import React, { useState } from "react";
import type { SellerCompany, SellerPerson } from "./SellerShell";
import { ProfileCard, ProfileField, ProfileHeader } from "./ProfileComponents";
import { useSellerT } from "@/app/_lib/seller-i18n";

type WorkerProfileSectionProps = {
  company: SellerCompany;
  seller: SellerPerson;
  onSaveWorker: (data: {
    fullName: string;
    email: string;
    phone: string;
    role: string;
    warehouse: string;
  }) => Promise<void>;
  showToast: (message: string, icon?: string) => void;
};

export function WorkerProfileSection({
  company,
  seller,
  onSaveWorker,
  showToast,
}: WorkerProfileSectionProps) {
  const tr = useSellerT();
  const [fullName, setFullName] = useState(seller.full_name || "Marcus Vance");
  const [email, setEmail] = useState(seller.email || "marcus.vance@bsh-distribution.de");
  const [phone, setPhone] = useState(seller.phone || "+49 89 4590 2815");
  const [role, setRole] = useState(seller.role || "Admin • Parts Specialist");
  const [warehouse, setWarehouse] = useState(company.warehouse_location || "Munich Central Depot #1");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveWorker({
        fullName,
        email,
        phone,
        role,
        warehouse,
      });
      showToast(tr("Worker profile changes saved."), "check_circle");
    } catch {
      showToast(tr("Failed to save worker profile."), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const badge = (
    <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md">
      <span translate="no" className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: '"FILL" 1' }}>
        badge
      </span>
      {seller.role || tr("Admin • Parts Specialist")}
    </span>
  );

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-6">
      <ProfileHeader
        title={tr("Worker Profile")}
        description={tr("Manage your personal account, role permissions, and notification preferences.")}
        isSaving={isSaving}
        onSave={handleSave}
        badge={badge}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-12">
          <ProfileCard
            icon="person"
            title={tr("Personal & Role Details")}
            subtitle={`${company.display_hub || company.legal_name} • ${tr("Verified Employee Account")}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-outline-variant/50">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center font-title-lg shadow-sm shrink-0">
                  {fullName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-title-lg font-title-lg text-on-surface">{fullName}</h3>
                  <p className="text-body-md font-body-md text-on-surface-variant">{role}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-surface-container-low border border-outline-variant/60 text-on-surface-variant text-label-md font-label-md self-start sm:self-center">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>{tr("Active Staff")}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
                <ProfileField
                  id="workerFullName"
                  label={tr("Full Name")}
                  value={fullName}
                  onChange={setFullName}
                  icon="person"
                />
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
                <ProfileField
                  id="workerRole"
                  label={tr("Role")}
                  value={role}
                  onChange={setRole}
                  icon="work"
                />
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
                <ProfileField
                  id="workerEmail"
                  label={tr("Work Email")}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  icon="mail"
                />
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
                <ProfileField
                  id="workerPhone"
                  label={tr("Phone")}
                  type="tel"
                  value={phone}
                  onChange={setPhone}
                  icon="call"
                />
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50 sm:col-span-2">
                <ProfileField
                  id="workerWarehouse"
                  label={tr("Assigned Hub")}
                  value={warehouse}
                  onChange={setWarehouse}
                  icon="warehouse"
                />
              </div>
            </div>
          </ProfileCard>
        </div>

        <div className="lg:col-span-12">
          <ProfileCard
            icon="admin_panel_settings"
            title={tr("Role & Permissions")}
            subtitle="Access levels and security scopes"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-label-md font-label-md">
                  {tr("Admin Access")}
                </span>
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                      <span translate="no" className="material-symbols-outlined text-primary text-[20px]">inventory_2</span>
                    </div>
                    <div>
                      <p className="text-label-lg font-label-lg text-on-surface">{tr("Inventory Management")}</p>
                      <p className="text-body-sm font-body-sm text-on-surface-variant">{tr("Create, edit, and sync OEM SKU catalogs")}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">{tr("ACTIVE")}</span>
                </div>
                <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                      <span translate="no" className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
                    </div>
                    <div>
                      <p className="text-label-lg font-label-lg text-on-surface">{tr("Order Fulfillment")}</p>
                      <p className="text-body-sm font-body-sm text-on-surface-variant">{tr("Approve dispatches and manage hub cutoffs")}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">{tr("ACTIVE")}</span>
                </div>
                <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                      <span translate="no" className="material-symbols-outlined text-primary text-[20px]">analytics</span>
                    </div>
                    <div>
                      <p className="text-label-lg font-label-lg text-on-surface">{tr("Analytics & Telemetry")}</p>
                      <p className="text-body-sm font-body-sm text-on-surface-variant">{tr("View AI diagnostic error-code matching & SLA reports")}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">{tr("ACTIVE")}</span>
                </div>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-outline-variant/50 flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant">
              <span>{tr("Permission Group")}</span>
              <span className="text-primary font-semibold">{tr("BSH EU Operations Admin")}</span>
            </div>
          </ProfileCard>
        </div>
      </div>
    </main>
  );
}
