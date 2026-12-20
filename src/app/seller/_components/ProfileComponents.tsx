"use client";

import React, { type ReactNode } from "react";

export function ProfileHeader({
  title,
  description,
  isSaving,
  onSave,
  badge,
}: {
  title: string;
  description: string;
  isSaving: boolean;
  onSave: () => void;
  badge?: ReactNode;
}) {
  return (
    <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-headline-lg font-headline-lg text-on-surface">{title}</h1>
          {badge}
        </div>
        <p className="text-body-md font-body-md text-on-surface-variant">{description}</p>
      </div>
      <div className="shrink-0">
        <button
          type="button"
          disabled={isSaving}
          onClick={onSave}
          className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-primary-container text-on-primary text-label-lg font-label-lg shadow-sm hover:bg-primary active:scale-[0.98] transition-all duration-200 disabled:opacity-60"
        >
          <span translate="no" className="material-symbols-outlined text-[20px]">
            {isSaving ? "progress_activity" : "save"}
          </span>
          <span>{isSaving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>
    </section>
  );
}

export function ProfileCard({
  icon,
  title,
  subtitle,
  children,
  className = "",
}: {
  icon: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-surface-container-lowest rounded-xl border border-outline-variant/75 p-6 shadow-sm ${className}`}>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
            <span translate="no" className="material-symbols-outlined">{icon}</span>
          </div>
          <div>
            <h2 className="text-title-md font-title-md text-on-surface">{title}</h2>
            <p className="text-body-sm font-body-sm text-on-surface-variant">{subtitle}</p>
          </div>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ProfileField({
  id,
  label,
  value,
  onChange,
  type = "text",
  icon,
  placeholder,
  rows,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  icon?: string;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label className="block text-label-lg font-label-lg text-on-surface mb-1.5" htmlFor={id}>
        {label}
      </label>
      {rows ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors resize-none"
        />
      ) : (
        <div className="relative">
          {icon && (
            <span translate="no" className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
              {icon}
            </span>
          )}
          <input
            id={id}
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full h-[52px] ${icon ? "pl-11" : "px-3.5"} pr-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-body-md font-body-md text-on-surface focus:outline-none focus:border-2 focus:border-primary-container transition-colors`}
          />
        </div>
      )}
    </div>
  );
}
