"use client";

import React, { useState } from "react";
import type { SellerCompany, SellerPerson } from "./SellerShell";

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
      showToast("Worker profile changes saved.", "check_circle");
    } catch {
      showToast("Failed to save worker profile.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-headline-lg font-headline-lg text-on-surface">Worker Profile</h1>
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md">
              <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: '"FILL" 1' }}>
                badge
              </span>
              {seller.role || "Admin • Parts Specialist"}
            </span>
          </div>
          <p className="text-body-md font-body-md text-on-surface-variant">
            Manage your personal account, role permissions, and notification preferences.
          </p>
        </div>
        <div className="shrink-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg font-label-lg shadow-sm hover:bg-primary active:scale-[0.98] transition-all duration-200 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isSaving ? "progress_activity" : "save"}
            </span>
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-12 bg-surface-container-lowest rounded-xl border border-outline-variant/70 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-outline-variant/50">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center font-title-lg shadow-sm shrink-0">
                {fullName.charAt(0)}
              </div>
              <div>
                <h2 className="text-title-lg font-title-lg text-on-surface">Personal &amp; Role Details</h2>
                <p className="text-body-md font-body-md text-on-surface-variant">
                  {company.display_hub || company.legal_name} • Verified Employee Account
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-surface-container-low border border-outline-variant/60 text-on-surface-variant text-label-md font-label-md self-start sm:self-center">
              <span className="w-2 h-2 rounded-full bg-primary-container"></span>Active Staff
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
              <div className="flex items-center gap-2 text-on-surface-variant mb-1">
                <span className="material-symbols-outlined text-[18px] text-primary">person</span>
                <span className="text-label-md font-label-md">Full Name</span>
              </div>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-title-md font-title-md text-on-surface"
              />
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
              <div className="flex items-center gap-2 text-on-surface-variant mb-1">
                <span className="material-symbols-outlined text-[18px] text-primary">work</span>
                <span className="text-label-md font-label-md">Role</span>
              </div>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-title-md font-title-md text-on-surface"
              />
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
              <div className="flex items-center gap-2 text-on-surface-variant mb-1">
                <span className="material-symbols-outlined text-[18px] text-primary">mail</span>
                <span className="text-label-md font-label-md">Work Email</span>
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-title-md font-title-md text-on-surface truncate"
              />
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50">
              <div className="flex items-center gap-2 text-on-surface-variant mb-1">
                <span className="material-symbols-outlined text-[18px] text-primary">call</span>
                <span className="text-label-md font-label-md">Phone</span>
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-title-md font-title-md text-on-surface"
              />
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/50 sm:col-span-2">
              <div className="flex items-center gap-2 text-on-surface-variant mb-1">
                <span className="material-symbols-outlined text-[18px] text-primary">warehouse</span>
                <span className="text-label-md font-label-md">Assigned Hub</span>
              </div>
              <input
                type="text"
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-title-md font-title-md text-on-surface"
              />
            </div>
          </div>
        </section>

        <section className="lg:col-span-12 bg-surface-container-lowest rounded-xl border border-outline-variant/70 p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-[22px]">admin_panel_settings</span>
                <h2 className="text-title-lg font-title-lg text-on-surface">Role &amp; Permissions</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-secondary-container text-on-secondary-fixed-variant text-label-md font-label-md">
                Admin Access
              </span>
            </div>
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">inventory_2</span>
                  </div>
                  <div>
                    <p className="text-label-lg font-label-lg text-on-surface">Inventory Management</p>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">Create, edit, and sync OEM SKU catalogs</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">ACTIVE</span>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
                  </div>
                  <div>
                    <p className="text-label-lg font-label-lg text-on-surface">Order Fulfillment</p>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">Approve dispatches and manage hub cutoffs</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">ACTIVE</span>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">analytics</span>
                  </div>
                  <div>
                    <p className="text-label-lg font-label-lg text-on-surface">Analytics &amp; Telemetry</p>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">View AI diagnostic error-code matching &amp; SLA reports</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-sm font-label-sm">ACTIVE</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-outline-variant/50 flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant">
            <span>Permission Group</span>
            <span className="text-primary font-semibold">BSH EU Operations Admin</span>
          </div>
        </section>
      </div>
    </main>
  );
}
