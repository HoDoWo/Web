"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

type Company = {
  id: string;
  legal_name: string;
  short_name?: string;
  display_hub?: string;
  classification: string;
  classification_label: string;
  vat_id: string;
  phone: string;
  warehouse_location: string;
  partner_tier: number;
  verified: boolean;
};

type SellerPerson = {
  id: string;
  company_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
};

type ListingKind = "replacement" | "appliance" | "accessory";

type MediaItem = {
  id: string;
  url: string;
  label: string;
  media_type: "image" | "schematic" | "video";
  is_primary: boolean;
};

function AddProductStep1Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialDraftId = searchParams.get("draftId");

  // Session state
  const [seller, setSeller] = useState<SellerPerson | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Header search
  const [headerSearch, setHeaderSearch] = useState("");

  // Step 1 state
  const [draftId, setDraftId] = useState<string | null>(initialDraftId);
  const [title, setTitle] = useState("");
  const [listingKind, setListingKind] = useState<ListingKind>("replacement");
  const [description, setDescription] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // UI state
  const [titleError, setTitleError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [step1Completed, setStep1Completed] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [toast, setToast] = useState<{ title: string; subtitle: string; type: "success" | "error" | "info" } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((titleText: string, subtitle = "", type: "success" | "error" | "info" = "success") => {
    setToast({ title: titleText, subtitle, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Load session & optional draft
  useEffect(() => {
    const raw = localStorage.getItem("hodowo_seller_session");
    if (!raw) {
      router.replace("/seller");
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed.seller || !parsed.company) {
        router.replace("/seller");
        return;
      }
      setSeller(parsed.seller);
      setCompany(parsed.company);
      setIsReady(true);

      if (initialDraftId) {
        fetch(`/api/sellers/products/${encodeURIComponent(initialDraftId)}?company_id=${encodeURIComponent(parsed.company.id)}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.product) {
              const p = data.product;
              setTitle(p.title || "");
              if (p.listing_kind === "replacement" || p.listing_kind === "appliance" || p.listing_kind === "accessory") {
                setListingKind(p.listing_kind);
              }
              setDescription(p.description || "");
              if (Array.isArray(p.media)) {
                setMedia(p.media);
              }
            }
          })
          .catch(() => {});
      }
    } catch {
      router.replace("/seller");
    }
  }, [router, initialDraftId]);

  const handleSignOut = () => {
    localStorage.removeItem("hodowo_seller_session");
    router.push("/seller");
  };

  // Markdown formatting helper
  const applyMarkdown = (prefix: string, suffix = "", placeholder = "text") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = description.slice(start, end) || placeholder;
    const updated = description.slice(0, start) + prefix + selected + suffix + description.slice(end);
    setDescription(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  // File upload handling (drag & drop or file picker)
  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 8 - media.length;
    if (remainingSlots <= 0) {
      showToast("Media limit reached", "Maximum of 8 photos or schematics allowed per product.", "error");
      return;
    }

    const incoming = Array.from(files).slice(0, remainingSlots);
    incoming.forEach((file, idx) => {
      if (file.size > 25 * 1024 * 1024) {
        showToast("File too large", `${file.name} exceeds the 25MB limit.`, "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const resultUrl = typeof reader.result === "string" ? reader.result : "";
        if (!resultUrl) return;
        const isSvg = file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
        const isVideo = file.type.startsWith("video/");
        const mediaType: MediaItem["media_type"] = isVideo ? "video" : isSvg ? "schematic" : "image";
        const defaultLabel = isVideo ? "Install Clip" : isSvg ? "Schematic Diagram" : "Studio Photo";

        setMedia((prev) => {
          if (prev.length >= 8) return prev;
          const isFirst = prev.length === 0 && idx === 0;
          return [
            ...prev,
            {
              id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              url: resultUrl,
              label: defaultLabel,
              media_type: mediaType,
              is_primary: isFirst,
            },
          ];
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const setPrimaryMedia = (id: string) => {
    setMedia((prev) => prev.map((m) => ({ ...m, is_primary: m.id === id })));
    showToast("Primary photo updated", "This image will represent the product in catalog search.", "info");
  };

  const removeMedia = (id: string) => {
    setMedia((prev) => {
      const filtered = prev.filter((m) => m.id !== id);
      if (filtered.length > 0 && !filtered.some((m) => m.is_primary)) {
        filtered[0] = { ...filtered[0], is_primary: true };
      }
      return filtered;
    });
  };

  // Save Step 1 draft to backend
  const saveDraft = async (advanceStep = false) => {
    if (!company) return;
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setTitleError("Please enter a product title (at least 3 characters).");
      showToast("Title required", "Enter a product title of at least 3 characters before saving.", "error");
      return;
    }
    setTitleError(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/sellers/products/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: company.id,
          draft_id: draftId,
          title: trimmedTitle,
          listing_kind: listingKind,
          description: description.trim(),
          media,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Save failed", data.detail || "Could not save product draft.", "error");
        return;
      }

      const savedId = data.draft?.id;
      if (savedId && savedId !== draftId) {
        setDraftId(savedId);
        router.replace(`/seller/add-product?draftId=${encodeURIComponent(savedId)}`);
      }
      setStep1Completed(true);

      if (advanceStep) {
        showToast(
          "Step 1 Saved to Drafts",
          "Basics & media persisted to backend. Step 2 (Compatibility & AI) is coming next.",
          "success"
        );
      } else {
        showToast("Draft Saved Successfully", `Draft #${savedId} saved to your company inventory.`, "success");
      }
    } catch {
      showToast("Network Error", "Could not reach backend server.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isReady || !seller || !company) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex items-center gap-3 text-primary font-title-md">
          <span className="material-symbols-outlined animate-spin">progress_activity</span>
          Loading Seller Studio...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface font-body-md text-on-surface min-h-screen">
      {/* Left Fixed Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between">
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="h-16 px-6 flex items-center gap-3 bg-surface-container-low">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-on-primary font-headline-md text-headline-md">
              H
            </span>
            <div className="flex flex-col">
              <span className="font-title-md text-title-md text-primary tracking-tight">Howdowo</span>
              <span className="font-label-sm text-label-sm text-secondary tracking-wider uppercase">
                Seller Central
              </span>
            </div>
          </div>

          {/* Partner Tier Card */}
          <div className="px-4 py-4">
            <div className="px-3 py-2 rounded-lg bg-secondary-container flex items-center justify-between">
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="material-symbols-outlined text-secondary text-sm">verified</span>
                <div className="truncate">
                  <p className="font-label-md text-label-md text-on-secondary-fixed truncate">
                    {company.short_name || company.legal_name}
                  </p>
                  <span className="font-label-sm text-label-sm text-on-secondary-container">
                    Tier {company.partner_tier} Supplier
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-1 px-3 mt-2">
            <Link
              href="/seller/dashboard?view=overview"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">dashboard</span>
              Overview
            </Link>
            <Link
              href="/seller/dashboard?view=inventory"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">inventory_2</span>
              Inventory Products
            </Link>
            <span
              aria-current="page"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]"
            >
              <span className="material-symbols-outlined text-xl">add_circle</span>
              Add Product
            </span>
            <Link
              href="/seller/dashboard?view=orders"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">receipt_long</span>
              Orders
            </Link>
            <Link
              href="/seller/dashboard?view=analytics"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">monitoring</span>
              Analytics
            </Link>
          </nav>
        </div>

        {/* Bottom Store Link + Company / Seller Card */}
        <div className="p-4 flex flex-col gap-3 bg-surface-container-low">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-label-md text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-sm">storefront</span>
            Back to Store
          </Link>
          <div className="flex items-center justify-between gap-2 px-2 pt-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md shrink-0">
                {company.legal_name.charAt(0)}
              </div>
              <div className="flex flex-col truncate">
                <span className="font-label-md text-label-md text-on-surface truncate">
                  {company.display_hub || company.legal_name}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  seller-id: #{seller.id}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="p-1.5 rounded-lg text-secondary hover:text-error hover:bg-error-container/50 transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-lg">logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="pl-64">
        {/* Top Fixed Header */}
        <header className="fixed top-0 left-64 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex items-center justify-between px-8">
          <form
            className="flex items-center w-96"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/seller/dashboard?view=inventory&q=${encodeURIComponent(headerSearch)}`);
            }}
          >
            <div className="relative w-full flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-secondary text-lg">search</span>
              <input
                className="w-full pl-10 pr-4 py-2 bg-surface-container rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Search SKUs, order tokens, serials..."
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
              />
            </div>
          </form>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => showToast("Telemetry Online", "All warehouse and catalog sync nodes are healthy.", "info")}
              className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
            </button>
            <button
              type="button"
              onClick={() => router.push("/seller/dashboard?view=inventory")}
              className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">tune</span>
            </button>
            <div className="flex items-center gap-3 pl-3">
              <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-label-md">
                {seller.full_name.charAt(0)}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-label-md text-label-md text-on-surface">{seller.full_name}</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">{seller.role}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Body */}
        <main className="w-full pt-16 bg-surface min-h-screen px-8 py-8">
          <div className="flex flex-col w-full pt-4">
            {/* Top Breadcrumbs & Page Action Bar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="flex flex-col gap-1.5">
                <nav className="flex items-center gap-2 font-label-md text-label-md text-secondary">
                  <Link className="hover:text-primary transition-colors" href="/seller/dashboard?view=inventory">
                    Inventory
                  </Link>
                  <span className="material-symbols-outlined text-xs">chevron_right</span>
                  <Link className="hover:text-primary transition-colors" href="/seller/dashboard?view=inventory">
                    Products
                  </Link>
                  <span className="material-symbols-outlined text-xs">chevron_right</span>
                  <span className="text-on-surface font-title-md">Add New Product</span>
                </nav>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    Add New Product or OEM Part
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed text-label-sm font-label-sm uppercase tracking-wider">
                    <span className="material-symbols-outlined text-xs">verified</span>
                    Verified Catalog
                  </span>
                  {draftId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-sm font-label-sm uppercase tracking-wider">
                      Draft #{draftId}
                    </span>
                  )}
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
                  Publish an official certified listing to the Howdowo Marketplace and automatically link telemetry to AI diagnostic manual pipelines.
                </p>
              </div>

              {/* Quick Actions Header */}
              <div className="flex items-center gap-3 self-start md:self-end">
                <button
                  type="button"
                  onClick={() => router.push("/seller/dashboard?view=inventory")}
                  className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-lg text-label-lg transition-colors shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => saveDraft(false)}
                  className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-lg text-label-lg transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-sm">save</span>
                  {isSaving ? "Saving..." : "Save as Draft"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Complete All 3 Steps First",
                      "Save Step 1 and complete Compatibility & Pricing before publishing.",
                      "info"
                    )
                  }
                  className="px-5 py-2.5 rounded-lg bg-primary/50 text-on-primary font-label-lg text-label-lg transition-all flex items-center gap-2 cursor-not-allowed"
                  title="Complete Steps 1, 2, and 3 to publish"
                >
                  <span className="material-symbols-outlined text-sm">rocket_launch</span>
                  Publish Product
                </button>
              </div>
            </div>

            {/* 3-Step Wizard Progress Bar */}
            <div className="mb-8 p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <button
                  type="button"
                  className="flex-1 flex items-center gap-3 p-3 rounded-lg bg-primary text-on-primary shadow-sm text-left transition-all"
                >
                  <span className="w-8 h-8 rounded-full bg-surface-container-lowest text-primary font-title-md flex items-center justify-center shrink-0">
                    {step1Completed ? <span className="material-symbols-outlined text-sm">check</span> : "1"}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-lg text-label-lg font-semibold truncate">Step 1: Basics &amp; Media</span>
                    <span className="font-body-sm text-body-sm opacity-80 truncate">
                      Classification, Specs &amp; Schematics
                    </span>
                  </div>
                </button>

                <div className="hidden md:block w-8 h-0.5 bg-outline-variant shrink-0" />

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Step 2: Compatibility & AI",
                      "Save Step 1 first — Step 2 (Brand, E-Nr Models & Diagnostics) will be enabled next.",
                      "info"
                    )
                  }
                  className="flex-1 flex items-center gap-3 p-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-left transition-all"
                >
                  <span className="w-8 h-8 rounded-full bg-surface-container-high text-secondary font-title-md flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-lg text-label-lg font-semibold text-on-surface truncate">
                      Step 2: Compatibility &amp; AI
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                      Brand, E-Nr Models &amp; Diagnostics
                    </span>
                  </div>
                </button>

                <div className="hidden md:block w-8 h-0.5 bg-outline-variant shrink-0" />

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Step 3: Pricing & Logistics",
                      "Complete Steps 1 & 2 first to configure MSRP, stock, barcodes & SLA.",
                      "info"
                    )
                  }
                  className="flex-1 flex items-center gap-3 p-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-left transition-all"
                >
                  <span className="w-8 h-8 rounded-full bg-surface-container-high text-secondary font-title-md flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-lg text-label-lg font-semibold text-on-surface truncate">
                      Step 3: Pricing &amp; Logistics
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                      MSRP, Stock, Barcodes &amp; SLA
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* STEP 1 FORM */}
            <form
              className="flex flex-col w-full gap-6 items-stretch"
              onSubmit={(e) => {
                e.preventDefault();
                saveDraft(true);
              }}
            >
              {/* CARD 1: Basic Information */}
              <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                      <span className="material-symbols-outlined text-base">info</span>
                    </div>
                    <div>
                      <h2 className="font-title-lg text-title-lg text-on-surface">Basic Information</h2>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Core item metadata, categorization, and warranty status.
                      </p>
                    </div>
                  </div>
                  <span className="text-label-sm font-label-sm text-primary uppercase bg-primary-fixed px-2 py-0.5 rounded font-semibold">
                    Step 1 of 3
                  </span>
                </div>

                {/* Product Title */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface flex justify-between" htmlFor="prodTitle">
                    <span>Product Title / Name</span>
                    <span className={`font-body-sm ${title.length >= 110 ? "text-error" : "text-secondary"}`}>
                      {title.length} / 120 chars
                    </span>
                  </label>
                  <input
                    id="prodTitle"
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (titleError) setTitleError(null);
                    }}
                    placeholder="e.g. Bosch Genuine Drain Pump Motor for Serie 4 & 6 Front-Load Washers"
                    className={`w-full px-4 py-3 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:bg-surface-container focus:ring-2 shadow-inner ${
                      titleError ? "ring-2 ring-error" : "focus:ring-primary"
                    }`}
                  />
                  {titleError && <p className="text-body-sm text-error font-medium">{titleError}</p>}
                </div>

                {/* Product Classification */}
                <div className="flex flex-col gap-2">
                  <label className="font-label-md text-label-md text-on-surface">Product Classification</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          value: "replacement",
                          icon: "build_circle",
                          title: "Replacement Part",
                          desc: "OEM or certified modular replacement",
                        },
                        {
                          value: "appliance",
                          icon: "local_laundry_service",
                          title: "Brand New Appliance",
                          desc: "Complete factory assembled unit",
                        },
                        {
                          value: "accessory",
                          icon: "tune",
                          title: "Accessory / Tool",
                          desc: "Descalers, hoses, install kits",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = listingKind === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`cursor-pointer relative flex flex-col p-3.5 rounded-lg transition-colors shadow-sm border ${
                            active
                              ? "bg-primary-fixed text-on-primary-fixed border-primary/30"
                              : "bg-surface-container-low hover:bg-surface-container border-outline-variant/30"
                          }`}
                        >
                          <input
                            className="sr-only"
                            name="productCategory"
                            type="radio"
                            value={opt.value}
                            checked={active}
                            onChange={() => setListingKind(opt.value)}
                          />
                          <div className="flex items-center justify-between mb-1">
                            <span
                              className={`material-symbols-outlined text-xl ${
                                active ? "text-on-primary-fixed" : "text-secondary"
                              }`}
                            >
                              {opt.icon}
                            </span>
                            {active && <span className="material-symbols-outlined text-sm">check_circle</span>}
                          </div>
                          <span className="font-label-lg text-label-lg font-semibold">{opt.title}</span>
                          <span className="font-body-sm text-body-sm opacity-80 mt-0.5">{opt.desc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Detailed Diagnostic Specifications & Overview */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-md text-label-md text-on-surface flex justify-between items-center">
                    <span>Detailed Diagnostic Specifications &amp; Overview</span>
                    <span className="text-secondary font-body-sm">Markdown supported</span>
                  </label>
                  <div className="flex items-center gap-1 p-2 bg-surface-container rounded-t-lg flex-wrap">
                    <button
                      type="button"
                      title="Bold"
                      onClick={() => applyMarkdown("**", "**", "bold text")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">format_bold</span>
                    </button>
                    <button
                      type="button"
                      title="Italic"
                      onClick={() => applyMarkdown("*", "*", "italic text")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">format_italic</span>
                    </button>
                    <button
                      type="button"
                      title="Underline"
                      onClick={() => applyMarkdown("<u>", "</u>", "underlined text")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">format_underlined</span>
                    </button>
                    <span className="w-px h-4 bg-outline-variant mx-1" />
                    <button
                      type="button"
                      title="Bullet list"
                      onClick={() => applyMarkdown("\n- ", "", "Error code or spec item")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">format_list_bulleted</span>
                    </button>
                    <button
                      type="button"
                      title="Numbered list"
                      onClick={() => applyMarkdown("\n1. ", "", "Step description")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">format_list_numbered</span>
                    </button>
                    <button
                      type="button"
                      title="Inline code / Part number"
                      onClick={() => applyMarkdown("`", "`", "PART-SKU")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">terminal</span>
                    </button>
                    <span className="w-px h-4 bg-outline-variant mx-1" />
                    <button
                      type="button"
                      title="Insert link"
                      onClick={() => applyMarkdown("[", "](https://)", "Manual reference")}
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">link</span>
                    </button>
                    <button
                      type="button"
                      title="Insert diagnostic spec template"
                      onClick={() =>
                        applyMarkdown(
                          "\nDirectly cures:\n- Error E18 / F18: Drain pump timeout\n\nElectrical: ",
                          "",
                          "220-240V ~ 50Hz, 30W"
                        )
                      }
                      className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-base">schema</span>
                    </button>
                  </div>
                  <textarea
                    ref={textareaRef}
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detail functional specifications, diagnostic voltage, cured error codes, and repair steps..."
                    className="w-full p-4 bg-surface-container-low rounded-b-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:bg-surface-container focus:ring-2 focus:ring-primary shadow-inner resize-y"
                  />
                </div>
              </section>

              {/* CARD 2: Media & Schematics */}
              <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-fixed">
                      <span className="material-symbols-outlined text-base">photo_library</span>
                    </div>
                    <div>
                      <h2 className="font-title-lg text-title-lg text-on-surface">
                        High-Res Media &amp; Exploded Schematics
                      </h2>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Upload minimum 1200x1200px clear studio photos and isometric vector diagrams.
                      </p>
                    </div>
                  </div>
                  <span className="text-label-sm font-label-sm text-secondary font-medium">
                    {media.length} of 8 uploaded
                  </span>
                </div>

                {/* Dropzone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFiles(e.dataTransfer.files);
                  }}
                  className={`flex flex-col items-center justify-center p-8 rounded-xl text-center transition-colors cursor-pointer group border-2 border-dashed ${
                    isDragging
                      ? "bg-primary-fixed/40 border-primary"
                      : "bg-surface-container-low hover:bg-surface-container border-outline-variant/60"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.svg,video/mp4"
                    className="hidden"
                    onChange={(e) => {
                      handleFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="w-14 h-14 rounded-full bg-surface-container-high group-hover:scale-110 transition-transform flex items-center justify-center text-primary mb-3">
                    <span className="material-symbols-outlined text-2xl">cloud_upload</span>
                  </div>
                  <p className="font-title-md text-title-md text-on-surface mb-1">
                    Drag and drop technical media here, or{" "}
                    <span className="text-primary underline font-medium">browse</span>
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">
                    Supports WebP, PNG, SVG isometric schematics, and high-bitrate MP4 installation clips up to 25MB.
                  </p>
                </div>

                {/* Uploaded Media Grid */}
                {media.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="relative group rounded-xl overflow-hidden bg-surface-container aspect-square shadow-sm flex flex-col border border-outline-variant/20"
                      >
                        {item.media_type === "video" ? (
                          <video src={item.url} className="w-full h-full object-cover" muted />
                        ) : (
                          <img
                            src={item.url}
                            alt={item.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div
                          className={`absolute top-2 left-2 px-2 py-0.5 rounded font-label-sm text-label-sm shadow ${
                            item.is_primary
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container-highest text-on-surface"
                          }`}
                        >
                          {item.is_primary ? "Primary Photo" : item.label}
                        </div>
                        <div className="absolute inset-0 bg-inverse-surface/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            title="Preview"
                            onClick={() => setPreviewItem(item)}
                            className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-primary shadow"
                          >
                            <span className="material-symbols-outlined text-sm">visibility</span>
                          </button>
                          {!item.is_primary && (
                            <button
                              type="button"
                              title="Set as Primary Photo"
                              onClick={() => setPrimaryMedia(item.id)}
                              className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-primary shadow"
                            >
                              <span className="material-symbols-outlined text-sm">star</span>
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => removeMedia(item.id)}
                            className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-error shadow"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Bottom Controls for Step 1 */}
              <div className="p-5 bg-surface-container-lowest rounded-xl shadow-sm flex items-center justify-between border border-outline-variant/30">
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 rounded-lg bg-surface-container text-on-surface-variant font-label-md text-label-md opacity-60 cursor-not-allowed flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">arrow_back</span> Previous Step
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => saveDraft(false)}
                    className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md text-label-md transition-colors disabled:opacity-60"
                  >
                    {isSaving ? "Saving..." : "Save Draft"}
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow flex items-center gap-2 disabled:opacity-60"
                  >
                    <span>Next: Compatibility &amp; AI</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </main>
      </div>

      {/* Media Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 bg-on-surface/70 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-surface-container-lowest rounded-2xl max-w-2xl w-full p-4 shadow-2xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-title-md text-title-md text-on-surface">
                {previewItem.is_primary ? "Primary Photo" : previewItem.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            <div className="rounded-xl overflow-hidden bg-surface-container max-h-[70vh] flex items-center justify-center">
              {previewItem.media_type === "video" ? (
                <video src={previewItem.url} controls className="max-h-[70vh] w-full" />
              ) : (
                <img src={previewItem.url} alt={previewItem.label} className="max-h-[70vh] object-contain" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-8 bg-inverse-surface text-inverse-on-surface px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 z-50">
          <span
            className={`material-symbols-outlined text-xl ${
              toast.type === "error"
                ? "text-error-container"
                : toast.type === "info"
                ? "text-primary-fixed"
                : "text-tertiary-fixed"
            }`}
          >
            {toast.type === "error" ? "error" : toast.type === "info" ? "info" : "check_circle"}
          </span>
          <div className="flex flex-col">
            <span className="font-title-md text-title-md text-inverse-on-surface">{toast.title}</span>
            {toast.subtitle && <span className="font-body-sm text-body-sm opacity-80">{toast.subtitle}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AddProductPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface flex items-center justify-center">
          <div className="flex items-center gap-3 text-primary font-title-md">
            <span className="material-symbols-outlined animate-spin">progress_activity</span>
            Loading Add Product Studio...
          </div>
        </div>
      }
    >
      <AddProductStep1Content />
    </Suspense>
  );
}
