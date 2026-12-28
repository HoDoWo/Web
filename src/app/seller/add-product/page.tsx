"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SellerLoadingScreen,
  SellerSidebar,
  SellerTopBar,
  type SellerCompany as Company,
  type SellerPerson,
} from "../_components/SellerShell";
import { useSellerT } from "@/app/_lib/seller-i18n";
import { getTierPlan } from "@/app/_lib/seller-tier-access";

function sellerAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem("hodowo_seller_session");
    const token = raw ? (JSON.parse(raw) as { token?: string }).token : undefined;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

type ListingKind = "replacement" | "appliance" | "accessory";

type MediaItem = {
  id: string;
  url: string;
  label: string;
  media_type: "image" | "schematic" | "video";
  is_primary: boolean;
};

type ErrorCodeItem = {
  code: string;
  description: string;
};

type ManualPdfItem = {
  name: string;
  size_label: string;
  url: string;
};

const DEVICE_CATEGORIES = [
  "Front-Load Washing Machine",
  "Washer-Dryer Combo",
  "Top-Load Washing Machine",
  "Slimline Compact Washer",
  "Dishwasher",
  "Refrigerator / Freezer",
  "Oven / Induction Hob",
  "Tumble Dryer",
];

const MODEL_SERIES_OPTIONS = [
  "Serie 4, Serie 6, Maxx, Logixx",
  "Serie 8 & Home Connect Line",
  "Serie 2 / Classixx Entry",
  "iQ300 / iQ500 iSensoric",
  "Universal / Multi-Series",
];

function AddProductWizardContent() {
  const tr = useSellerT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialDraftId = searchParams.get("draftId");

  // Session state
  const [seller, setSeller] = useState<SellerPerson | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Header search
  const [headerSearch, setHeaderSearch] = useState("");

  // Wizard step state (Steps 1, 2, and 3)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [step1Completed, setStep1Completed] = useState(false);
  const [step2Completed, setStep2Completed] = useState(false);

  // Step 1 state
  const [draftId, setDraftId] = useState<string | null>(initialDraftId);
  const [title, setTitle] = useState("");
  const [listingKind, setListingKind] = useState<ListingKind>("replacement");
  const [description, setDescription] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Step 2 state
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [newBrandInput, setNewBrandInput] = useState("");
  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [deviceCategory, setDeviceCategory] = useState(DEVICE_CATEGORIES[0]);
  const [modelSeries, setModelSeries] = useState(MODEL_SERIES_OPTIONS[0]);
  const [compatibleModels, setCompatibleModels] = useState<string[]>([]);
  const [newModelInput, setNewModelInput] = useState("");
  const [errorCodes, setErrorCodes] = useState<ErrorCodeItem[]>([]);
  const [newErrorCode, setNewErrorCode] = useState("");
  const [newErrorDesc, setNewErrorDesc] = useState("");
  const [manualPdf, setManualPdf] = useState<ManualPdfItem | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);

  // Step 3 state
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [sku, setSku] = useState("");
  const [gtin, setGtin] = useState("");
  const [stock, setStock] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("15");
  const [warehouseBin, setWarehouseBin] = useState("");
  const [fulfillmentChannel, setFulfillmentChannel] = useState<"hodowo_direct" | "self_ship">("hodowo_direct");
  const [weightKg, setWeightKg] = useState("0.45");
  const [dimensionsCm, setDimensionsCm] = useState("18 × 14 × 12 cm");

  // UI state
  const [titleError, setTitleError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [previewPdfOpen, setPreviewPdfOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; subtitle: string; type: "success" | "error" | "info" } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((titleText: string, subtitle = "", type: "success" | "error" | "info" = "success") => {
    setToast({ title: titleText, subtitle, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Load session, saved brands, and optional draft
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
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSeller(parsed.seller);
      setCompany(parsed.company);
      setIsReady(true);

      // Load user-created compatibility brands for this company
      fetch(`/api/sellers/brands?company_id=${encodeURIComponent(parsed.company.id)}`, {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data?.brands)) {
            setAvailableBrands(data.brands);
          }
        })
        .catch(() => {});

      if (initialDraftId) {
        fetch(`/api/sellers/products/${encodeURIComponent(initialDraftId)}?company_id=${encodeURIComponent(parsed.company.id)}`, {
          headers: sellerAuthHeaders(),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.product) {
              const p = data.product;
              setTitle(p.title || "");
              if (p.listing_kind === "replacement" || p.listing_kind === "appliance" || p.listing_kind === "accessory") {
                setListingKind(p.listing_kind);
              }
              setDescription(p.description || "");
              if (Array.isArray(p.media)) setMedia(p.media);
              if (Array.isArray(p.selected_brands)) setSelectedBrands(p.selected_brands);
              if (p.device_category) setDeviceCategory(p.device_category);
              if (p.model_series) setModelSeries(p.model_series);
              if (Array.isArray(p.compatible_models)) setCompatibleModels(p.compatible_models);
              if (Array.isArray(p.error_codes)) setErrorCodes(p.error_codes);
              if (p.manual_pdf) setManualPdf(p.manual_pdf);
              if (p.price && Number(p.price) > 0) setPrice(String(p.price));
              if (p.currency === "USD" || p.currency === "EUR") setCurrency(p.currency);
              if (p.sku && !String(p.sku).startsWith("DRAFT-")) setSku(p.sku);
              if (p.gtin) setGtin(p.gtin);
              if (p.stock !== undefined && p.stock !== null && (p.status !== "Draft" || Number(p.stock) > 0)) {
                setStock(String(p.stock));
              }
              if (p.low_stock_threshold !== undefined) setLowStockThreshold(String(p.low_stock_threshold));
              if (p.warehouse_bin) setWarehouseBin(p.warehouse_bin);
              if (p.fulfillment_channel === "hodowo_direct" || p.fulfillment_channel === "self_ship") {
                setFulfillmentChannel(p.fulfillment_channel);
              }
              if (p.weight_kg) setWeightKg(String(p.weight_kg));
              if (p.dimensions_cm) setDimensionsCm(p.dimensions_cm);
              if (p.step_completed >= 1) setStep1Completed(true);
              if (p.step_completed >= 2) setStep2Completed(true);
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

  // Step 1 media upload handling
  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 8 - media.length;
    if (remainingSlots <= 0) {
      showToast(tr("Media limit reached"), tr("Maximum of 8 photos or schematics allowed per product."), "error");
      return;
    }

    const incoming = Array.from(files).slice(0, remainingSlots);
    incoming.forEach((file, idx) => {
      if (file.size > 25 * 1024 * 1024) {
        showToast(tr("File too large"), tr("{name} exceeds the 25MB limit.", { name: file.name }), "error");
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
    showToast(tr("Primary photo updated"), tr("This image will represent the product in catalog search."), "info");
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

  // Step 2: Brand creation & selection
  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const handleAddBrand = async () => {
    if (!company) return;
    const clean = newBrandInput.trim();
    if (!clean) return;
    setIsAddingBrand(true);
    try {
      const res = await fetch("/api/sellers/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify({ company_id: company.id, name: clean }),
      });
      const data = await res.json();
      if (res.ok && data.brand) {
        if (Array.isArray(data.brands)) {
          setAvailableBrands(data.brands);
        } else if (!availableBrands.includes(data.brand)) {
          setAvailableBrands((prev) => [...prev, data.brand]);
        }
        setSelectedBrands((prev) => (prev.includes(data.brand) ? prev : [...prev, data.brand]));
        setNewBrandInput("");
        showToast(tr("Brand Saved"), tr("{brand} added to your company's compatibility list.", { brand: data.brand }), "success");
      } else {
        showToast(tr("Could not add brand"), data.detail || tr("Please try again."), "error");
      }
    } catch {
      showToast(tr("Network Error"), tr("Could not save brand to backend."), "error");
    } finally {
      setIsAddingBrand(false);
    }
  };

  // Step 2: E-Nr / Model numbers
  const handleAddModel = () => {
    const clean = newModelInput.trim().toUpperCase();
    if (!clean) return;
    if (!compatibleModels.some((m) => m.toUpperCase() === clean)) {
      setCompatibleModels((prev) => [...prev, clean]);
    }
    setNewModelInput("");
  };

  const handleRemoveModel = (model: string) => {
    setCompatibleModels((prev) => prev.filter((m) => m !== model));
  };

  // Step 2: Error codes & faults
  const handleAddErrorCode = () => {
    const codeClean = newErrorCode.trim().toUpperCase();
    const descClean = newErrorDesc.trim();
    if (!codeClean || !descClean) {
      showToast(tr("Error code & description required"), tr("Enter both an error code (e.g. E23) and a brief description."), "error");
      return;
    }
    setErrorCodes((prev) => [...prev, { code: codeClean, description: descClean }]);
    setNewErrorCode("");
    setNewErrorDesc("");
  };

  const handleRemoveErrorCode = (index: number) => {
    setErrorCodes((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Step 2: PDF Manual upload
  const handlePdfFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      showToast(tr("PDF required"), tr("Please upload a valid .pdf repair manual or schematic."), "error");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast(tr("File too large"), tr("{name} exceeds the 25MB limit.", { name: file.name }), "error");
      return;
    }
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    const sizeLabel = Number(sizeMb) < 0.1 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${sizeMb} MB`;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (!url) return;
      setManualPdf({
        name: file.name,
        size_label: `${sizeLabel} • Verified OEM Technical Document`,
        url,
      });
      showToast(tr("PDF Attached"), tr("{name} ready to save.", { name: file.name }), "success");
    };
    reader.readAsDataURL(file);
  };

  // Save Draft (Step 1 + Step 2)
  const saveDraft = async (options?: { nextStep?: 2 | 3; silentSuccess?: boolean }) => {
    if (!company) return false;
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setTitleError(tr("Please enter a product title (at least 3 characters)."));
      setCurrentStep(1);
      showToast(tr("Title required"), tr("Enter a product title of at least 3 characters before saving."), "error");
      return false;
    }
    setTitleError(null);
    setIsSaving(true);

    const stepCompletedToSave = currentStep === 3 ? 3 : currentStep === 2 || options?.nextStep === 3 ? 2 : 1;

    try {
      const payload: Record<string, unknown> = {
        company_id: company.id,
        draft_id: draftId,
        title: trimmedTitle,
        listing_kind: listingKind,
        description: description.trim(),
        media,
        step_completed: stepCompletedToSave,
        selected_brands: listingKind === "replacement" ? selectedBrands : [],
        device_category: listingKind === "replacement" ? deviceCategory : "",
        model_series: listingKind === "replacement" ? modelSeries : "",
        compatible_models: listingKind === "replacement" ? compatibleModels : [],
        error_codes: listingKind !== "accessory" ? errorCodes : [],
        manual_pdf: manualPdf,
        clear_manual_pdf: manualPdf === null,
        price: price !== "" ? Number(price) : undefined,
        currency,
        sku: sku.trim() || undefined,
        gtin: gtin.trim() || undefined,
        stock: stock !== "" ? Number(stock) : undefined,
        low_stock_threshold: Number(lowStockThreshold) || 15,
        warehouse_bin: warehouseBin.trim() || undefined,
        fulfillment_channel: fulfillmentChannel,
        weight_kg: weightKg !== "" ? Number(weightKg) : undefined,
        dimensions_cm: dimensionsCm.trim() || undefined,
      };

      const res = await fetch("/api/sellers/products/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(tr("Save failed"), data.detail || tr("Could not save product draft."), "error");
        return false;
      }

      const savedId = data.draft?.id;
      if (savedId && savedId !== draftId) {
        setDraftId(savedId);
        router.replace(`/seller/add-product?draftId=${encodeURIComponent(savedId)}`);
      }
      setStep1Completed(true);
      if (stepCompletedToSave >= 2) {
        setStep2Completed(true);
      }

      if (options?.nextStep === 2) {
        setCurrentStep(2);
        window.scrollTo({ top: 100, behavior: "smooth" });
        if (!options.silentSuccess) {
          showToast(tr("Step 1 Saved"), tr("Configure compatibility, error codes, and manuals in Step 2."), "success");
        }
      } else if (options?.nextStep === 3) {
        setStep2Completed(true);
        setCurrentStep(3);
        window.scrollTo({ top: 100, behavior: "smooth" });
        if (!options.silentSuccess) {
          showToast(tr("Step 2 Saved"), tr("Set pricing, stock, and fulfillment SLA in Step 3."), "success");
        }
      } else if (!options?.silentSuccess) {
        showToast(tr("Draft Saved Successfully"), tr("Draft #{id} saved to your company inventory.", { id: savedId }), "success");
      }
      return true;
    } catch {
      showToast(tr("Network Error"), tr("Could not reach backend server."), "error");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Publish Product (Step 3 Final Action)
  const handlePublish = async () => {
    if (!company) return;
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setTitleError(tr("Please enter a product title (at least 3 characters)."));
      setCurrentStep(1);
      showToast(tr("Title required"), tr("Enter a product title in Step 1 before publishing."), "error");
      return;
    }
    const priceNum = Number(price);
    if (!price || Number.isNaN(priceNum) || priceNum <= 0) {
      setCurrentStep(3);
      showToast(tr("Valid Price Required"), tr("Enter a List Price / MSRP greater than 0 in Step 3."), "error");
      return;
    }
    const skuClean = sku.trim();
    if (skuClean.length < 2) {
      setCurrentStep(3);
      showToast(tr("Merchant SKU Required"), tr("Enter a Merchant SKU (at least 2 characters) in Step 3."), "error");
      return;
    }
    const stockNum = stock === "" ? 0 : Number(stock);
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setCurrentStep(3);
      showToast(tr("Valid Stock Required"), tr("Available stock cannot be negative."), "error");
      return;
    }

    setIsPublishing(true);
    try {
      const res = await fetch("/api/sellers/products/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify({
          company_id: company.id,
          draft_id: draftId,
          title: trimmedTitle,
          listing_kind: listingKind,
          description: description.trim(),
          media,
          step_completed: 3,
          selected_brands: listingKind === "replacement" ? selectedBrands : [],
          device_category: listingKind === "replacement" ? deviceCategory : "",
          model_series: listingKind === "replacement" ? modelSeries : "",
          compatible_models: listingKind === "replacement" ? compatibleModels : [],
          error_codes: listingKind !== "accessory" ? errorCodes : [],
          manual_pdf: manualPdf,
          clear_manual_pdf: manualPdf === null,
          price: priceNum,
          currency,
          sku: skuClean,
          gtin: gtin.trim() || undefined,
          stock: stockNum,
          low_stock_threshold: Number(lowStockThreshold) || 15,
          warehouse_bin: warehouseBin.trim() || undefined,
          fulfillment_channel: fulfillmentChannel,
          weight_kg: weightKg !== "" ? Number(weightKg) : undefined,
          dimensions_cm: dimensionsCm.trim() || undefined,
          publish: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(tr("Publish failed"), data.detail || tr("Could not publish product."), "error");
        return;
      }
      setPublishSuccess(true);
      showToast(tr("Live on Howdowo!"), tr("{title} ({sku}) published to your catalog.", { title: trimmedTitle, sku: skuClean }), "success");
      setTimeout(() => {
        router.push("/seller/dashboard?view=inventory");
      }, 1100);
    } catch {
      showToast(tr("Network Error"), tr("Could not reach backend server."), "error");
    } finally {
      setIsPublishing(false);
    }
  };

  if (!isReady || !seller || !company) {
    return <SellerLoadingScreen message="Loading Seller Studio..." />;
  }

  return (
    <div className="bg-surface font-body-md text-on-surface min-h-screen">
      <SellerSidebar
        company={company}
        seller={seller}
        activeView="add-product"
        showBackToStore
        onSignOut={handleSignOut}
      />

      {/* Main Content Wrapper */}
      <div className="pl-64">
        <SellerTopBar
          seller={seller}
          searchValue={headerSearch}
          onSearchChange={setHeaderSearch}
          onSearchSubmit={() =>
            router.push(`/seller/dashboard?view=inventory&q=${encodeURIComponent(headerSearch)}`)
          }
          notifications={[
            {
              id: "system-status",
              icon: "check_circle",
              tone: "success",
              title: tr("System status"),
              body: tr("All warehouse and catalog sync nodes are healthy."),
            },
          ]}
          onQuickActionClick={() => router.push("/seller/dashboard?view=inventory")}
          avatarClassName="bg-primary-fixed text-on-primary-fixed"
        />

        {/* Main Body */}
        <main className="w-full pt-16 bg-surface min-h-screen px-8 py-8">
          <div className="flex flex-col w-full pt-4">
            {/* Top Breadcrumbs & Page Action Bar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="flex flex-col gap-1.5">
                <nav className="flex items-center gap-2 font-label-md text-label-md text-secondary">
                  <Link className="hover:text-primary transition-colors" href="/seller/dashboard?view=inventory">
                    {tr("Inventory")}
                  </Link>
                  <span translate="no" className="material-symbols-outlined text-xs">chevron_right</span>
                  <Link className="hover:text-primary transition-colors" href="/seller/dashboard?view=inventory">
                    {tr("Products")}
                  </Link>
                  <span translate="no" className="material-symbols-outlined text-xs">chevron_right</span>
                  <span className="text-on-surface font-title-md">{tr("Add New Product")}</span>
                </nav>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    {tr("Add New Product or OEM Part")}
                  </h1>
                  {draftId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-label-sm font-label-sm uppercase tracking-wider">
                      {tr("Draft #")}{draftId}
                    </span>
                  )}
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
                  {tr("Publish an official certified listing to the Howdowo Marketplace and automatically link telemetry to AI diagnostic manual pipelines.")}
                </p>
              </div>

              {/* Quick Actions Header */}
              <div className="flex items-center gap-3 self-start md:self-end">
                <button
                  type="button"
                  onClick={() => router.push("/seller/dashboard?view=inventory")}
                  className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-lg text-label-lg transition-colors shadow-sm"
                >
                  {tr("Cancel")}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => saveDraft()}
                  className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-lg text-label-lg transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-60"
                >
                  <span translate="no" className="material-symbols-outlined text-sm">save</span>
                  {isSaving ? tr("Saving...") : tr("Save as Draft")}
                </button>
                <button
                  type="button"
                  disabled={isPublishing || publishSuccess}
                  onClick={() => void handlePublish()}
                  className="px-5 py-2.5 rounded-lg bg-primary-container hover:opacity-95 text-on-primary font-label-lg text-label-lg transition-all shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <span translate="no" className={`material-symbols-outlined text-lg ${isPublishing ? "animate-spin" : ""}`}>
                    {publishSuccess ? "check_circle" : isPublishing ? "refresh" : "rocket_launch"}
                  </span>
                  {publishSuccess ? tr("Live on Howdowo!") : isPublishing ? tr("Publishing...") : tr("Publish Product")}
                </button>
              </div>
            </div>

            {/* 3-Step Wizard Progress Bar */}
            <div className="mb-8 p-4 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/30">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                {/* Step 1 Tab */}
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className={`flex-1 flex items-center gap-3 p-3 rounded-lg text-left transition-all ${
                    currentStep === 1
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-secondary-container/40 hover:bg-secondary-container/70 text-on-secondary-fixed"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full font-title-md flex items-center justify-center shrink-0 ${
                      currentStep === 1
                        ? "bg-surface-container-lowest text-primary"
                        : "bg-primary text-on-primary"
                    }`}
                  >
                    {currentStep > 1 || step1Completed ? (
                      <span translate="no" className="material-symbols-outlined text-sm">check</span>
                    ) : (
                      "1"
                    )}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-label-lg text-label-lg font-semibold truncate ${
                          currentStep === 1 ? "text-on-primary" : "text-on-surface"
                        }`}
                      >
                        {tr("Step 1: Basics & Media")}
                      </span>
                      {(currentStep > 1 || step1Completed) && currentStep !== 1 && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-surface-container-highest text-secondary">
                          {tr("Done")}
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-body-sm text-body-sm truncate ${
                        currentStep === 1 ? "opacity-80 text-on-primary" : "text-on-surface-variant"
                      }`}
                    >
                      {tr("Classification, Specs & Schematics")}
                    </span>
                  </div>
                </button>

                <div className="hidden md:block w-8 h-0.5 bg-outline-variant shrink-0" />

                {/* Step 2 Tab */}
                <button
                  type="button"
                  onClick={() => {
                    if (currentStep === 1) {
                      void saveDraft({ nextStep: 2, silentSuccess: true });
                    } else {
                      setCurrentStep(2);
                    }
                  }}
                  className={`flex-1 flex items-center gap-3 p-3 rounded-lg text-left transition-all ${
                    currentStep === 2
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full font-title-md flex items-center justify-center shrink-0 ${
                      currentStep === 2
                        ? "bg-surface-container-lowest text-primary"
                        : step2Completed
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-high text-secondary"
                    }`}
                  >
                    {step2Completed && currentStep !== 2 ? (
                      <span translate="no" className="material-symbols-outlined text-sm">check</span>
                    ) : (
                      "2"
                    )}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`font-label-lg text-label-lg font-semibold truncate ${
                        currentStep === 2 ? "text-on-primary" : "text-on-surface"
                      }`}
                    >
                      {tr("Step 2: Compatibility & AI")}
                    </span>
                    <span
                      className={`font-body-sm text-body-sm truncate ${
                        currentStep === 2 ? "opacity-80 text-on-primary" : "text-on-surface-variant"
                      }`}
                    >
                      {tr("Brand, E-Nr Models & Diagnostics")}
                    </span>
                  </div>
                </button>

                <div className="hidden md:block w-8 h-0.5 bg-outline-variant shrink-0" />

                {/* Step 3 Tab */}
                <button
                  type="button"
                  onClick={() => {
                    if (currentStep !== 3) {
                      void saveDraft({ nextStep: 3, silentSuccess: true });
                    }
                  }}
                  className={`flex-1 flex items-center gap-3 p-3 rounded-lg text-left transition-all ${
                    currentStep === 3
                      ? "bg-primary-container text-on-primary shadow-sm"
                      : "bg-surface-container-low hover:bg-surface-container text-on-surface"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full font-title-md flex items-center justify-center shrink-0 ${
                      currentStep === 3
                        ? "bg-on-primary text-primary-container font-bold"
                        : "bg-surface-container-high text-secondary"
                    }`}
                  >
                    3
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`font-label-lg text-label-lg font-semibold truncate ${
                        currentStep === 3 ? "text-on-primary" : "text-on-surface"
                      }`}
                    >
                      {tr("Step 3: Pricing & Logistics")}
                    </span>
                    <span
                      className={`font-body-sm text-body-sm truncate ${
                        currentStep === 3 ? "opacity-80 text-on-primary" : "text-on-surface-variant"
                      }`}
                    >
                      {tr("MSRP, Stock, Barcodes & SLA")}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* WIZARD FORM */}
            <form
              className="flex flex-col w-full gap-6 items-stretch"
              onSubmit={(e) => {
                e.preventDefault();
                if (currentStep === 1) {
                  void saveDraft({ nextStep: 2 });
                } else if (currentStep === 2) {
                  void saveDraft({ nextStep: 3 });
                } else {
                  void handlePublish();
                }
              }}
            >
              {/* ================= STEP 1 CONTAINER ================= */}
              {currentStep === 1 && (
                <div className="w-full flex flex-col gap-6">
                  {/* CARD 1: Basic Information */}
                  <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                          <span translate="no" className="material-symbols-outlined text-base">info</span>
                        </div>
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">{tr("Basic Information")}</h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {tr("Core item metadata, categorization, and warranty status.")}
                          </p>
                        </div>
                      </div>
                      <span className="text-label-sm font-label-sm text-primary uppercase bg-primary-fixed px-2 py-0.5 rounded font-semibold">
                        {tr("Step 1 of 3")}
                      </span>
                    </div>

                    {/* Product Title */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-label-md text-label-md text-on-surface flex justify-between" htmlFor="prodTitle">
                        <span>{tr("Product Title / Name")}</span>
                        <span className={`font-body-sm ${title.length >= 110 ? "text-error" : "text-secondary"}`}>
                          {title.length} {tr("/ 120 chars")}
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
                        placeholder={tr("e.g. Bosch Genuine Drain Pump Motor for Serie 4 & 6 Front-Load Washers")}
                        className={`w-full px-4 py-3 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:bg-surface-container focus:ring-2 shadow-inner ${
                          titleError ? "ring-2 ring-error" : "focus:ring-primary"
                        }`}
                      />
                      {titleError && <p className="text-body-sm text-error font-medium">{titleError}</p>}
                    </div>

                    {/* Product Classification */}
                    <div className="flex flex-col gap-2" role="group" aria-labelledby="classificationLabel">
                      <span id="classificationLabel" className="font-label-md text-label-md text-on-surface">
                        {tr("Product Classification")}
                      </span>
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
                                <span translate="no"
                                  className={`material-symbols-outlined text-xl ${
                                    active ? "text-on-primary-fixed" : "text-secondary"
                                  }`}
                                >
                                  {opt.icon}
                                </span>
                                {active && <span translate="no" className="material-symbols-outlined text-sm">check_circle</span>}
                              </div>
                              <span className="font-label-lg text-label-lg font-semibold">{tr(opt.title)}</span>
                              <span className="font-body-sm text-body-sm opacity-80 mt-0.5">{tr(opt.desc)}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Detailed Diagnostic Specifications & Overview */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="font-label-md text-label-md text-on-surface flex justify-between items-center"
                        htmlFor="prodDescription"
                      >
                        <span>{tr("Detailed Diagnostic Specifications & Overview")}</span>
                        <span className="text-secondary font-body-sm">{tr("Markdown supported")}</span>
                      </label>
                      <div className="flex items-center gap-1 p-2 bg-surface-container rounded-t-lg flex-wrap">
                        <button
                          type="button"
                          title={tr("Bold")}
                          onClick={() => applyMarkdown("**", "**", "bold text")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">format_bold</span>
                        </button>
                        <button
                          type="button"
                          title={tr("Italic")}
                          onClick={() => applyMarkdown("*", "*", "italic text")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">format_italic</span>
                        </button>
                        <button
                          type="button"
                          title={tr("Underline")}
                          onClick={() => applyMarkdown("<u>", "</u>", "underlined text")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">format_underlined</span>
                        </button>
                        <span className="w-px h-4 bg-outline-variant mx-1" />
                        <button
                          type="button"
                          title={tr("Bullet list")}
                          onClick={() => applyMarkdown("\n- ", "", "Error code or spec item")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">format_list_bulleted</span>
                        </button>
                        <button
                          type="button"
                          title={tr("Numbered list")}
                          onClick={() => applyMarkdown("\n1. ", "", "Step description")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">format_list_numbered</span>
                        </button>
                        <button
                          type="button"
                          title={tr("Inline code / Part number")}
                          onClick={() => applyMarkdown("`", "`", "PART-SKU")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">terminal</span>
                        </button>
                        <span className="w-px h-4 bg-outline-variant mx-1" />
                        <button
                          type="button"
                          title={tr("Insert link")}
                          onClick={() => applyMarkdown("[", "](https://)", "Manual reference")}
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">link</span>
                        </button>
                        <button
                          type="button"
                          title={tr("Insert diagnostic spec template")}
                          onClick={() =>
                            applyMarkdown(
                              "\nDirectly cures:\n- Error E18 / F18: Drain pump timeout\n\nElectrical: ",
                              "",
                              "220-240V ~ 50Hz, 30W"
                            )
                          }
                          className="p-1.5 hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span translate="no" className="material-symbols-outlined text-base">schema</span>
                        </button>
                      </div>
                      <textarea
                        id="prodDescription"
                        ref={textareaRef}
                        rows={5}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={tr("Detail functional specifications, diagnostic voltage, cured error codes, and repair steps...")}
                        className="w-full p-4 bg-surface-container-low rounded-b-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:bg-surface-container focus:ring-2 focus:ring-primary shadow-inner resize-y"
                      />
                    </div>
                  </section>

                  {/* CARD 2: Media & Schematics */}
                  <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-fixed">
                          <span translate="no" className="material-symbols-outlined text-base">photo_library</span>
                        </div>
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("High-Res Media & Exploded Schematics")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {tr("Upload minimum 1200x1200px clear studio photos and isometric vector diagrams.")}
                          </p>
                        </div>
                      </div>
                      <span className="text-label-sm font-label-sm text-secondary font-medium">
                        {media.length} {tr("of 8 uploaded")}
                      </span>
                    </div>

                    {/* Dropzone */}
                    <div className="flex flex-col">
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
                      <button
                        type="button"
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
                        className={`w-full flex flex-col items-center justify-center p-8 rounded-xl text-center transition-colors cursor-pointer group border-2 border-dashed ${
                          isDragging
                            ? "bg-primary-fixed/40 border-primary"
                            : "bg-surface-container-low hover:bg-surface-container border-[#475569]"
                        }`}
                      >
                        <span className="w-14 h-14 rounded-full bg-surface-container-high group-hover:scale-110 transition-transform flex items-center justify-center text-primary mb-3">
                          <span translate="no" className="material-symbols-outlined text-2xl">cloud_upload</span>
                        </span>
                        <span className="font-title-md text-title-md text-on-surface mb-1">
                          {tr("Drag and drop technical media here, or")}{" "}
                          <span className="text-primary underline font-medium">{tr("browse")}</span>
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">
                          {tr("Supports WebP, PNG, SVG isometric schematics, and high-bitrate MP4 installation clips up to 25MB.")}
                        </span>
                      </button>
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
                              {item.is_primary ? tr("Primary Photo") : item.label}
                            </div>
                            <div className="absolute inset-0 bg-inverse-surface/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button
                                type="button"
                                title={tr("Preview")}
                                onClick={() => setPreviewItem(item)}
                                className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-primary shadow"
                              >
                                <span translate="no" className="material-symbols-outlined text-sm">visibility</span>
                              </button>
                              {!item.is_primary && (
                                <button
                                  type="button"
                                  title={tr("Set as Primary Photo")}
                                  onClick={() => setPrimaryMedia(item.id)}
                                  className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-primary shadow"
                                >
                                  <span translate="no" className="material-symbols-outlined text-sm">star</span>
                                </button>
                              )}
                              <button
                                type="button"
                                title={tr("Delete")}
                                onClick={() => removeMedia(item.id)}
                                className="p-2 rounded-full bg-surface-container-lowest text-on-surface hover:text-error shadow"
                              >
                                <span translate="no" className="material-symbols-outlined text-sm">delete</span>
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
                      <span translate="no" className="material-symbols-outlined text-sm">arrow_back</span> {tr("Previous Step")}
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => saveDraft()}
                        className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md text-label-md transition-colors disabled:opacity-60"
                      >
                        {isSaving ? tr("Saving...") : tr("Save Draft")}
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow flex items-center gap-2 disabled:opacity-60"
                      >
                        <span>{tr("Next: Compatibility & AI")}</span>
                        <span translate="no" className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 2 CONTAINER ================= */}
              {currentStep === 2 && (
                <div className="w-full flex flex-col gap-6">
                  {/* CARD 1: Target Appliance & Brand Compatibility (ONLY when Replacement Part selected in Step 1) */}
                  {listingKind === "replacement" && (
                    <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                            <span translate="no" className="material-symbols-outlined text-base">precision_manufacturing</span>
                          </div>
                          <div>
                            <h2 className="font-title-lg text-title-lg text-on-surface">
                              {tr("Target Appliance & Brand Compatibility")}
                            </h2>
                            <p className="font-body-sm text-body-sm text-on-surface-variant">
                              {tr("Define manufacturer ecosystems, appliance families, and verified factory E-Nr numbers.")}
                            </p>
                          </div>
                        </div>
                        <span className="text-label-sm font-label-sm text-primary uppercase bg-primary-fixed px-2 py-0.5 rounded font-semibold">
                          {tr("Step 2 of 3")}
                        </span>
                      </div>

                      {/* Brand Selection Pills + Create Brand */}
                      <div className="flex flex-col gap-2.5">
                        <label className="font-label-md text-label-md text-on-surface flex items-center justify-between">
                          <span>{tr("Select Brand / Manufacturer Ecosystem")}</span>
                          <span className="text-secondary font-body-sm">
                            {selectedBrands.length} {tr("selected")}
                          </span>
                        </label>

                        {availableBrands.length > 0 ? (
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                            {availableBrands.map((brand) => {
                              const isSelected = selectedBrands.includes(brand);
                              return (
                                <button
                                  key={brand}
                                  type="button"
                                  onClick={() => toggleBrand(brand)}
                                  className={`flex items-center justify-center gap-2 p-3 rounded-lg font-label-md text-label-md transition-all ${
                                    isSelected
                                        ? "bg-primary text-on-primary font-semibold shadow-sm"
                                      : "bg-surface-container-low hover:bg-surface-container text-on-surface border border-[#475569]"
                                  }`}
                                >
                                  <span translate="no"
                                    className={`material-symbols-outlined text-base ${
                                      isSelected ? "text-on-primary" : "text-secondary"
                                    }`}
                                  >
                                    {isSelected ? "verified" : "check_circle"}
                                  </span>
                                  <span className="truncate">{brand}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low px-3.5 py-2.5 rounded-lg border border-outline-variant/30">
                            {tr("No compatibility brands saved yet. Create your first brand below and it will appear here automatically next time.")}
                          </p>
                        )}

                        {/* Inline Add Brand Input */}
                        <div className="flex items-center gap-2 pt-1">
                            <div className="flex-1 flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-lg border border-[#475569] focus-within:ring-2 focus-within:ring-primary">
                            <span translate="no" className="material-symbols-outlined text-secondary text-sm">add_business</span>
                            <input
                              type="text"
                              value={newBrandInput}
                              onChange={(e) => setNewBrandInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleAddBrand();
                                }
                              }}
                              placeholder={tr("Create new compatibility brand (e.g. Bosch, Siemens, Neff)")}
                              className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isAddingBrand || !newBrandInput.trim()}
                            onClick={handleAddBrand}
                            className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-sm shrink-0"
                          >
                            <span translate="no" className="material-symbols-outlined text-sm">add</span>
                            <span>{isAddingBrand ? tr("Adding...") : tr("Add Brand")}</span>
                          </button>
                        </div>
                      </div>

                      {/* Device Category & Model Series Dropdowns */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label className="font-label-md text-label-md text-on-surface" htmlFor="deviceCategory">
                            {tr("Device Category")}
                          </label>
                          <div className="relative">
                            <select
                              id="deviceCategory"
                              value={deviceCategory}
                              onChange={(e) => setDeviceCategory(e.target.value)}
                              className="w-full px-4 py-3 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:bg-surface-container focus:ring-2 focus:ring-primary shadow-inner"
                            >
                              {DEVICE_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {tr(cat)}
                                </option>
                              ))}
                            </select>
                            <span translate="no" className="material-symbols-outlined absolute right-3 top-3.5 text-secondary pointer-events-none text-base">
                              expand_more
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="font-label-md text-label-md text-on-surface" htmlFor="modelSeries">
                            {tr("Model Series & Sub-series")}
                          </label>
                          <div className="relative">
                            <select
                              id="modelSeries"
                              value={modelSeries}
                              onChange={(e) => setModelSeries(e.target.value)}
                              className="w-full px-4 py-3 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:bg-surface-container focus:ring-2 focus:ring-primary shadow-inner"
                            >
                              {MODEL_SERIES_OPTIONS.map((series) => (
                                <option key={series} value={series}>
                                  {series}
                                </option>
                              ))}
                            </select>
                            <span translate="no" className="material-symbols-outlined absolute right-3 top-3.5 text-secondary pointer-events-none text-base">
                              expand_more
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Verified E-Nr / Model Numbers */}
                      <div className="flex flex-col gap-2">
                        <label className="font-label-md text-label-md text-on-surface flex justify-between items-center">
                          <span>{tr("Model Numbers (Exact Factory Fit)")}</span>
                          <span className="text-secondary font-body-sm">{compatibleModels.length} {tr("model(s)")}</span>
                        </label>
                        <div className="p-3 bg-surface-container-low rounded-lg shadow-inner border border-outline-variant/30 flex flex-wrap items-center gap-2">
                          {compatibleModels.map((model) => (
                            <span
                              key={model}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-highest text-on-surface font-body-sm text-body-sm font-semibold shadow-sm"
                            >
                              <span translate="no" className="material-symbols-outlined text-xs text-primary">verified</span>
                              <span>{model}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveModel(model)}
                                className="hover:text-error transition-colors ml-0.5"
                              >
                                <span translate="no" className="material-symbols-outlined text-sm">close</span>
                              </button>
                            </span>
                          ))}
                            <div className="flex-1 min-w-[220px] flex items-center gap-2 bg-surface-container-lowest px-3 py-1.5 rounded-lg border border-[#475569]">
                            <span translate="no" className="material-symbols-outlined text-secondary text-sm">search</span>
                            <input
                              type="text"
                              value={newModelInput}
                              onChange={(e) => setNewModelInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddModel();
                                }
                              }}
                              placeholder={tr("Add E-Nr + (e.g. WAU28T64GB/03)")}
                              className="w-full bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none uppercase tracking-wider"
                            />
                            <button
                              type="button"
                              onClick={handleAddModel}
                              className="px-2.5 py-0.5 bg-primary text-on-primary text-label-sm font-label-sm rounded hover:bg-primary-container font-semibold transition-colors"
                            >
                              {tr("Add")}
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* CARD 2: Compatible Error Codes & Faults (ALWAYS shown unless Accessory / Tool is chosen) */}
                  {listingKind !== "accessory" && (
                    <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                            <span translate="no" className="material-symbols-outlined text-base">error</span>
                          </div>
                          <div>
                            <h2 className="font-title-lg text-title-lg text-on-surface">
                              {tr("Compatible Error Codes & Faults")}
                            </h2>
                            <p className="font-body-sm text-body-sm text-on-surface-variant">
                              {listingKind === "replacement"
                                ? tr("Specify the error codes this part resolves and a brief description.")
                                : tr("Specify diagnostic error codes supported or documented for this appliance.")}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold">
                          {errorCodes.length} {errorCodes.length === 1 ? tr("Code") : tr("Codes")} {tr("Linked")}
                        </span>
                      </div>

                      {errorCodes.length > 0 && (
                        <div className="flex flex-col gap-2.5">
                          {errorCodes.map((item, idx) => (
                            <div
                              key={`${item.code}-${idx}`}
                              className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/30 gap-4"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span
                                  className={`px-2.5 py-1 rounded font-label-md text-label-md font-bold shrink-0 ${
                                    idx === 0
                                      ? "bg-error-container text-on-error-container"
                                      : "bg-secondary-container text-on-secondary-container"
                                  }`}
                                >
                                  {item.code}
                                </span>
                                <p className="font-body-md text-body-md text-on-surface truncate">
                                  {item.description}
                                </p>
                              </div>
                              <button
                                type="button"
                                title={tr("Remove error code")}
                                onClick={() => handleRemoveErrorCode(idx)}
                                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-error transition-colors shrink-0"
                              >
                                <span translate="no" className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="p-3.5 rounded-lg bg-surface-container-low/60 border border-dashed border-[#475569] flex flex-col md:flex-row items-stretch md:items-center gap-3">
                        <div className="w-full md:w-40 shrink-0">
                          <input
                            type="text"
                            value={newErrorCode}
                            onChange={(e) => setNewErrorCode(e.target.value)}
                            placeholder={tr("Code (e.g. E23)")}
                              className="w-full px-3 py-2 bg-surface-container-lowest rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary border border-[#475569] uppercase font-semibold"
                          />
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            value={newErrorDesc}
                            onChange={(e) => setNewErrorDesc(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddErrorCode();
                              }
                            }}
                            placeholder={tr("Description (e.g. Aquastop base tray leak detection)")}
                            className="w-full px-3 py-2 bg-surface-container-lowest rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary border border-[#475569]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAddErrorCode}
                          className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md rounded-lg transition-colors flex items-center justify-center gap-1.5 font-semibold shrink-0 shadow-sm"
                        >
                          <span translate="no" className="material-symbols-outlined text-sm">add</span>
                          <span>{tr("Add Code")}</span>
                        </button>
                      </div>
                    </section>
                  )}

                  {/* CARD 3: Installation & Repair Manual (PDF) */}
                  <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-5 border border-outline-variant/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
                          <span translate="no" className="material-symbols-outlined text-base">picture_as_pdf</span>
                        </div>
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("Installation & Repair Manual (PDF)")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {tr("Upload official OEM repair manual, technical service bulletins, or installation schematics (PDF format).")}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <input
                        ref={pdfInputRef}
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          handlePdfFiles(e.target.files);
                          e.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => pdfInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingPdf(true);
                        }}
                        onDragLeave={() => setIsDraggingPdf(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingPdf(false);
                          handlePdfFiles(e.dataTransfer.files);
                        }}
                        className={`w-full flex flex-col items-center justify-center p-8 rounded-xl text-center transition-colors cursor-pointer group border-2 border-dashed ${
                          isDraggingPdf
                            ? "bg-primary-fixed/40 border-primary"
                            : "bg-surface-container-low hover:bg-surface-container border-[#475569]"
                        }`}
                      >
                        <span className="w-14 h-14 rounded-full bg-surface-container-high group-hover:scale-110 transition-transform flex items-center justify-center text-primary mb-3">
                          <span translate="no" className="material-symbols-outlined text-2xl">upload_file</span>
                        </span>
                        <span className="font-title-md text-title-md text-on-surface mb-1">
                          {tr("Drag and drop your PDF manual here, or")}{" "}
                          <span className="text-primary underline font-medium">{tr("browse files")}</span>
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">
                          {tr("PDF up to 25MB • Schematics, service bulletins, or customer repair guides")}
                        </span>
                      </button>
                    </div>

                    {manualPdf && (
                      <div className="flex flex-col gap-2">
                        <span className="font-label-md text-label-md text-on-surface">{tr("Attached Documentation")}</span>
                        <div className="p-3.5 bg-surface-container-low rounded-lg border border-outline-variant/30 flex items-center justify-between hover:bg-surface-container transition-colors group">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-lg bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                              <span translate="no" className="material-symbols-outlined text-2xl">picture_as_pdf</span>
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-label-md text-label-md text-on-surface font-semibold truncate">
                                  {manualPdf.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-secondary-container text-on-secondary-fixed font-bold uppercase shrink-0">
                                  {tr("Uploaded")}
                                </span>
                              </div>
                              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                                {manualPdf.size_label}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 pl-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewPdfOpen(true)}
                              className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-sm hover:bg-primary hover:text-on-primary transition-colors flex items-center gap-1.5"
                            >
                              <span translate="no" className="material-symbols-outlined text-sm">visibility</span>
                              <span>{tr("Preview PDF")}</span>
                            </button>
                            <button
                              type="button"
                              title={tr("Remove file")}
                              onClick={() => setManualPdf(null)}
                              className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-error transition-colors"
                            >
                              <span translate="no" className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Bottom Controls for Step 2 */}
                  <div className="p-5 bg-surface-container-lowest rounded-xl shadow-sm flex items-center justify-between border border-outline-variant/30">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep(1);
                        window.scrollTo({ top: 100, behavior: "smooth" });
                      }}
                      className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors flex items-center gap-2 font-medium"
                    >
                      <span translate="no" className="material-symbols-outlined text-sm">arrow_back</span>
                      <span>{tr("Previous: Basics & Media")}</span>
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => saveDraft()}
                        className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md text-label-md transition-colors disabled:opacity-60"
                      >
                        {isSaving ? tr("Saving...") : tr("Save Draft")}
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow-md hover:shadow-lg flex items-center gap-2 disabled:opacity-60"
                      >
                        <span>{tr("Next: Pricing & Logistics")}</span>
                        <span translate="no" className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= STEP 3 CONTAINER ================= */}
              {currentStep === 3 && (
                <div className="w-full flex flex-col gap-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-4">
                    {/* Left Column (8 cols): Pricing & Warehouse Details */}
                    <div className="lg:col-span-8 flex flex-col gap-8">
                      {/* Panel 1: Pricing & Marketplace Margin */}
                      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 flex flex-col gap-6 border border-outline-variant/20">
                        <div className="flex items-center justify-between pb-2">
                          <div className="flex items-center gap-3">
                            <span className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                              <span translate="no" className="material-symbols-outlined text-xl">payments</span>
                            </span>
                            <div>
                              <h2 className="font-title-lg text-title-lg text-on-surface font-semibold">
                                {tr("Pricing & Marketplace Margin")}
                              </h2>
                              <p className="font-body-sm text-body-sm text-secondary">
                                {tr("Set customer retail price, evaluate fee splits, and configure payout currency.")}
                              </p>
                            </div>
                          </div>
                          <span className="text-label-sm font-label-sm text-primary uppercase bg-primary-fixed px-2 py-0.5 rounded font-semibold">
                            {tr("Step 3 of 3")}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          {/* MSRP Input */}
                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="price-input"
                              className="font-label-md text-label-md text-on-surface-variant flex items-center justify-between"
                            >
                              <span>{tr("List Price / MSRP")}</span>
                              <span className="text-secondary font-body-sm">{tr("Incl. VAT")}</span>
                            </label>
                            <div className="flex rounded-lg shadow-sm border border-outline-variant/30 overflow-hidden">
                              <span className="inline-flex items-center px-3.5 bg-surface-container-high text-on-surface-variant font-label-md text-label-md select-none">
                                {currency === "USD" ? tr("USD ($)") : tr("EUR (€)")}
                              </span>
                              <input
                                id="price-input"
                                type="number"
                                step="0.50"
                                min="0.01"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                placeholder="42.00"
                                className="w-full px-4 py-2.5 bg-surface-container-lowest font-title-md text-title-md text-on-surface focus:outline-none focus:bg-surface-container-low transition-colors"
                              />
                            </div>
                            <span className="font-body-sm text-body-sm text-secondary">
                              {tr("Enter unit retail price for marketplace buyers")}
                            </span>
                          </div>

                          {/* Currency Selector */}
                          <div className="flex flex-col gap-1.5">
                            <span className="font-label-md text-label-md text-on-surface-variant">{tr("Payout Currency")}</span>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setCurrency("USD")}
                                className={`py-2.5 px-3 rounded-lg font-label-md text-label-md flex items-center justify-center gap-2 transition-colors ${
                                  currency === "USD"
                                    ? "bg-primary-container text-on-primary"
                                    : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                                }`}
                              >
                                <span translate="no" className="material-symbols-outlined text-sm">attach_money</span>
                                {tr("USD (US Dollar)")}
                              </button>
                              <button
                                type="button"
                                onClick={() => setCurrency("EUR")}
                                className={`py-2.5 px-3 rounded-lg font-label-md text-label-md flex items-center justify-center gap-2 transition-colors ${
                                  currency === "EUR"
                                    ? "bg-primary-container text-on-primary"
                                    : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                                }`}
                              >
                                <span translate="no" className="material-symbols-outlined text-sm">euro</span>
                                {tr("EUR (Eurozone)")}
                              </button>
                            </div>
                            <span className="font-body-sm text-body-sm text-secondary">
                              {tr("Settlement via Stripe Direct Depot")}
                            </span>
                          </div>
                        </div>

                        {/* Dynamic Calculation Card */}
                        {(() => {
                          const sym = currency === "USD" ? "$" : "€";
                          const priceNum = Number(price) || 0;
                          const feeRate = getTierPlan(company.partner_tier).commissionRate;
                          const feeAmt = priceNum * feeRate;
                          const netAmt = Math.max(0, priceNum - feeAmt);
                          return (
                            <div className="p-4 rounded-xl bg-surface-container-low flex flex-col md:flex-row items-center justify-between gap-4">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                                  <span translate="no" className="material-symbols-outlined text-2xl">account_balance_wallet</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                                    {tr("Estimated Net Seller Payout")}
                                  </span>
                                  <div className="flex items-baseline gap-2">
                                    <span className="font-headline-lg text-headline-lg text-primary font-bold">
                                      {sym}
                                      {netAmt.toFixed(2)}
                                    </span>
                                    <span className="font-label-sm text-label-sm text-secondary">{tr("per unit sold")}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-col text-right text-secondary font-body-sm text-body-sm bg-surface-container-lowest/80 px-4 py-2.5 rounded-lg shadow-sm">
                                <div className="flex justify-between md:justify-end gap-3">
                                  <span className="text-on-surface-variant">{tr("Base MSRP:")}</span>
                                  <span className="font-semibold text-on-surface">
                                    {sym}
                                    {priceNum.toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex justify-between md:justify-end gap-3">
                                  <span className="text-on-surface-variant">
                                    {tr("Howdowo Fee (")}{Math.round(feeRate * 100)}%):
                                  </span>
                                  <span className="text-error">
                                    -{sym}
                                    {feeAmt.toFixed(2)}
                                  </span>
                                </div>
                                <div className="flex justify-between md:justify-end gap-3">
                                  <span className="text-on-surface-variant">{tr("Payment Processing:")}</span>
                                  <span className="text-secondary">
                                    {company.partner_tier === 1 ? tr("Waived (Tier 1 Partner)") : tr("Included")}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </section>

                      {/* Panel 2: Inventory Allocation & Warehouse Stock */}
                      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 flex flex-col gap-6 border border-outline-variant/20">
                        <div className="flex items-center gap-3 pb-2">
                          <span className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                            <span translate="no" className="material-symbols-outlined text-xl">inventory</span>
                          </span>
                          <div>
                            <h2 className="font-title-lg text-title-lg text-on-surface font-semibold">
                              {tr("Inventory Allocation & Warehouse Stock")}
                            </h2>
                            <p className="font-body-sm text-body-sm text-secondary">
                              {tr("Keep OEM stock levels accurate to prevent backorders and protect fulfillment score.")}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="sku-input"
                              className="font-label-md text-label-md text-on-surface-variant flex items-center justify-between"
                            >
                              <span>{tr("Merchant SKU")}</span>
                              <span className="font-label-sm text-label-sm text-secondary">{tr("Internal ID")}</span>
                            </label>
                            <div className="relative">
                              <input
                                id="sku-input"
                                type="text"
                                value={sku}
                                onChange={(e) => setSku(e.target.value)}
                                placeholder={tr("e.g. BOS-DRN-8209")}
                                className="w-full px-4 py-2.5 bg-surface-container rounded-lg font-title-md text-title-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-mono uppercase"
                              />
                              <span translate="no" className="material-symbols-outlined absolute right-3 top-2.5 text-secondary text-lg">
                                tag
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label htmlFor="gtin-input" className="font-label-md text-label-md text-on-surface-variant">
                              {tr("Barcode / GTIN / EAN")}
                            </label>
                            <div className="relative">
                              <input
                                id="gtin-input"
                                type="text"
                                value={gtin}
                                onChange={(e) => setGtin(e.target.value)}
                                placeholder="e.g. 4242005128934"
                                className="w-full pl-10 pr-10 py-2.5 bg-surface-container rounded-lg font-title-md text-title-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary font-mono"
                              />
                              <span translate="no" className="material-symbols-outlined absolute left-3 top-2.5 text-secondary text-lg">
                                barcode
                              </span>
                              <span translate="no" className="material-symbols-outlined absolute right-3 top-2.5 text-secondary text-lg">
                                qr_code_scanner
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                          <div className="flex flex-col gap-1.5">
                            <label htmlFor="stock-input" className="font-label-md text-label-md text-on-surface-variant">
                              {tr("Available On-Hand Stock")}
                            </label>
                            <div className="relative">
                              <input
                                id="stock-input"
                                type="number"
                                min="0"
                                value={stock}
                                onChange={(e) => setStock(e.target.value)}
                                placeholder="0"
                                className="w-full px-4 py-2.5 pr-14 bg-surface-container rounded-lg font-title-md text-title-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                              />
                              <span className="absolute right-3 top-3 font-label-sm text-label-sm text-secondary">
                                {tr("units")}
                              </span>
                            </div>
                            <span className="font-body-sm text-body-sm text-secondary">{tr("Allocated in central depot")}</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="threshold-input"
                              className="font-label-md text-label-md text-on-surface-variant"
                            >
                              {tr("Low Stock Notification")}
                            </label>
                            <div className="relative">
                              <input
                                id="threshold-input"
                                type="number"
                                min="0"
                                value={lowStockThreshold}
                                onChange={(e) => setLowStockThreshold(e.target.value)}
                                className="w-full px-4 py-2.5 pr-20 bg-surface-container rounded-lg font-title-md text-title-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                              />
                              <span className="absolute right-3 top-3 font-label-sm text-label-sm text-secondary">
                                {tr("threshold")}
                              </span>
                            </div>
                            <span className="font-body-sm text-body-sm text-secondary">{tr("Alert dispatch team when hit")}</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label htmlFor="bin-input" className="font-label-md text-label-md text-on-surface-variant">
                              {tr("Warehouse Location Bin")}
                            </label>
                            <div className="relative">
                              <input
                                id="bin-input"
                                type="text"
                                value={warehouseBin}
                                onChange={(e) => setWarehouseBin(e.target.value)}
                                placeholder={tr("e.g. Zone B, Rack 04, Bin 12")}
                                className="w-full px-4 py-2.5 pr-10 bg-surface-container rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                              />
                              <span translate="no" className="material-symbols-outlined absolute right-3 top-2.5 text-secondary text-lg">
                                warehouse
                              </span>
                            </div>
                            <span className="font-body-sm text-body-sm text-secondary truncate">
                              {company.warehouse_location}
                            </span>
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Right Column (4 cols): Fulfillment & Catalog Preview */}
                    <div className="lg:col-span-4 flex flex-col gap-8">
                      {/* Panel 3: Fulfillment & Shipping SLA */}
                      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-6 flex flex-col gap-5 border border-outline-variant/20">
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                            <span translate="no" className="material-symbols-outlined text-xl">local_shipping</span>
                          </span>
                          <div>
                            <h2 className="font-title-lg text-title-lg text-on-surface font-semibold">{tr("Fulfillment")}</h2>
                            <p className="font-body-sm text-body-sm text-secondary">{tr("Select partner dispatch channel")}</p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3">
                          <label
                            className={`p-3.5 rounded-xl cursor-pointer flex items-start gap-3 transition-colors ${
                              fulfillmentChannel === "hodowo_direct"
                                ? "bg-surface-container-high/60 border border-primary/30"
                                : "bg-surface-container-low hover:bg-surface-container"
                            }`}
                          >
                            <input
                              type="radio"
                              name="shipping_method"
                              checked={fulfillmentChannel === "hodowo_direct"}
                              onChange={() => setFulfillmentChannel("hodowo_direct")}
                              className="mt-1 accent-primary"
                            />
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-label-md text-label-md text-on-surface font-bold">
                                  {tr("Howdowo Direct Fulfillment")}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">
                                  {tr("24h Express")}
                                </span>
                              </div>
                              <p className="font-body-sm text-body-sm text-on-surface-variant">
                                {tr("Stored and dispatched via Howdowo.")}
                              </p>
                            </div>
                          </label>

                          <label
                            className={`p-3.5 rounded-xl cursor-pointer flex items-start gap-3 transition-colors ${
                              fulfillmentChannel === "self_ship"
                                ? "bg-surface-container-high/60 border border-primary/30"
                                : "bg-surface-container-low hover:bg-surface-container"
                            }`}
                          >
                            <input
                              type="radio"
                              name="shipping_method"
                              checked={fulfillmentChannel === "self_ship"}
                              onChange={() => setFulfillmentChannel("self_ship")}
                              className="mt-1 accent-primary"
                            />
                            <div className="flex flex-col gap-0.5">
                              <span className="font-label-md text-label-md text-on-surface font-semibold">
                                {tr("Seller Self-Shipment")}
                              </span>
                              <p className="font-body-sm text-body-sm text-secondary">
                                {tr("You handle label printing, boxing, and SLA courier delivery (48–72 hrs).")}
                              </p>
                            </div>
                          </label>
                        </div>

                        {/* Weight & Package Metrics */}
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div className="p-3 rounded-lg bg-surface-container-low flex flex-col gap-1">
                            <label htmlFor="weight-input" className="font-label-sm text-label-sm text-secondary uppercase">
                              {tr("Gross Weight (kg)")}
                            </label>
                            <input
                              id="weight-input"
                              type="number"
                              step="0.05"
                              min="0"
                              value={weightKg}
                              onChange={(e) => setWeightKg(e.target.value)}
                              className="w-full bg-transparent font-title-md text-title-md text-on-surface font-semibold focus:outline-none"
                            />
                            <span className="font-body-sm text-body-sm text-secondary">{tr("Parcel weight")}</span>
                          </div>
                          <div className="p-3 rounded-lg bg-surface-container-low flex flex-col gap-1">
                            <label htmlFor="dims-input" className="font-label-sm text-label-sm text-secondary uppercase">
                              {tr("Dimensions")}
                            </label>
                            <input
                              id="dims-input"
                              type="text"
                              value={dimensionsCm}
                              onChange={(e) => setDimensionsCm(e.target.value)}
                              className="w-full bg-transparent font-title-md text-title-md text-on-surface font-semibold focus:outline-none"
                            />
                            <span className="font-body-sm text-body-sm text-secondary">L × W × H</span>
                          </div>
                        </div>

                        {/* Applied Buyer Guarantees */}
                        <div className="flex flex-col gap-2 pt-1">
                          <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                            {tr("Applied Buyer Guarantees")}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container font-label-md text-label-md text-on-surface">
                              <span translate="no" className="material-symbols-outlined text-sm text-primary">
                                published_with_changes
                              </span>
                              {tr("30-Day Hassle-Free Return")}
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container font-label-md text-label-md text-on-surface">
                              <span translate="no" className="material-symbols-outlined text-sm text-primary">verified_user</span>
                              {tr("12-Mo Official OEM Warranty")}
                            </span>
                          </div>
                        </div>
                      </section>

                      {/* Catalog Ready Preview Card */}
                      <section className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col gap-4 border border-outline-variant/20">
                        <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                          {tr("Catalog Ready Preview")}
                        </span>
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-lg bg-surface-container flex items-center justify-center overflow-hidden shrink-0">
                            {(() => {
                              const primaryImg = media.find((m) => m.is_primary) || media[0];
                              return primaryImg ? (
                                <img src={primaryImg.url} alt={title || tr("Product")} className="w-full h-full object-cover" />
                              ) : (
                                <span translate="no" className="material-symbols-outlined text-2xl text-secondary">inventory_2</span>
                              );
                            })()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label-sm text-label-sm text-primary font-bold truncate">
                              {(selectedBrands[0] || company.short_name || company.legal_name).toUpperCase()} -{" "}
                              {listingKind.toUpperCase()}
                            </span>
                            <span className="font-title-md text-title-md text-on-surface font-semibold truncate">
                              {title || tr("Untitled Product")}
                            </span>
                            <span className="font-body-sm text-body-sm text-secondary font-mono truncate">
                              {sku.trim().toUpperCase() || tr("SKU-PENDING")} •{" "}
                              {currency === "USD" ? "$" : "€"}
                              {(Number(price) || 0).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </section>
                    </div>
                  </div>

                  {/* Bottom Navigation & Action Bar */}
                  <div className="w-full bg-surface-container-lowest rounded-xl shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 z-20 backdrop-blur-md bg-opacity-95 border border-outline-variant/30">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep(2);
                        window.scrollTo({ top: 100, behavior: "smooth" });
                      }}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-lg font-label-lg text-label-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors flex items-center justify-center gap-2"
                    >
                      <span translate="no" className="material-symbols-outlined text-lg">arrow_back</span>
                      {tr("Previous: Compatibility & AI")}
                    </button>
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void saveDraft()}
                        className="px-5 py-2.5 rounded-lg font-label-lg text-label-lg bg-surface-container-low text-secondary hover:text-on-surface hover:bg-surface-container transition-colors disabled:opacity-60"
                      >
                        {isSaving ? tr("Saving...") : tr("Save Draft")}
                      </button>
                      <button
                        type="submit"
                        disabled={isPublishing || publishSuccess}
                        className={`flex-1 sm:flex-initial px-8 py-3 rounded-lg font-label-lg text-label-lg text-on-primary hover:opacity-95 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-70 ${
                          publishSuccess ? "bg-primary" : "bg-primary-container"
                        }`}
                      >
                        <span>
                          {publishSuccess
                            ? tr("Live on Howdowo!")
                            : isPublishing
                            ? tr("Publishing to Catalog...")
                            : tr("Publish to Marketplace")}
                        </span>
                        <span translate="no"
                          className={`material-symbols-outlined text-xl ${isPublishing ? "animate-spin" : ""}`}
                        >
                          {publishSuccess ? "check_circle" : isPublishing ? "refresh" : "rocket_launch"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </main>
      </div>

      {/* Media Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <button
            type="button"
            aria-label={tr("Close preview")}
            onClick={() => setPreviewItem(null)}
            className="absolute inset-0 bg-on-surface/70 backdrop-blur-sm"
          />
          <div className="relative bg-surface-container-lowest rounded-2xl max-w-2xl w-full p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-title-md text-title-md text-on-surface">
                {previewItem.is_primary ? tr("Primary Photo") : previewItem.label}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant"
              >
                <span translate="no" className="material-symbols-outlined text-lg">close</span>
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

      {/* PDF Preview Modal */}
      {previewPdfOpen && manualPdf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <button
            type="button"
            aria-label={tr("Close PDF preview")}
            onClick={() => setPreviewPdfOpen(false)}
            className="absolute inset-0 bg-on-surface/70 backdrop-blur-sm"
          />
          <div className="relative bg-surface-container-lowest rounded-2xl max-w-4xl w-full h-[85vh] p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-title-md text-title-md text-on-surface truncate">{manualPdf.name}</span>
              <button
                type="button"
                onClick={() => setPreviewPdfOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant"
              >
                <span translate="no" className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            <iframe
              src={manualPdf.url}
              title={manualPdf.name}
              className="w-full flex-1 rounded-xl border border-outline-variant/30 bg-surface-container"
            />
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-8 bg-inverse-surface text-inverse-on-surface px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 z-50">
          <span translate="no"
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
    <Suspense fallback={<SellerLoadingScreen message="Loading Add Product Studio..." />}>
      <AddProductWizardContent />
    </Suspense>
  );
}
