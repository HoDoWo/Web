"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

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

type Product = {
  id: string;
  company_id: string;
  badge: string;
  badge_style?: string;
  sku: string;
  title: string;
  category: string;
  compatibility: string;
  compatibility_note: string;
  condition: string;
  price: number;
  price_note: string;
  stock: number;
  warehouse_note: string;
  sales: number;
  status: "Active" | "Paused" | "Low Stock" | "Out of Stock" | "Draft";
  image_url: string;
};

type KPIs = {
  total_listings: number;
  active_count: number;
  low_stock_count: number;
  out_of_stock_count: number;
  total_stock_units: number;
  monthly_sales: number;
  store_rating: number;
  review_count: number;
};

type Order = {
  id: string;
  appliance: string;
  part_needed: string;
  sku: string;
  customer: string;
  total: number;
  status: string;
  created_at: string;
};

type NavView = "overview" | "inventory" | "orders" | "analytics";

export default function SellerDashboardPage() {
  const router = useRouter();

  // Session state
  const [seller, setSeller] = useState<SellerPerson | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Navigation state
  const [activeNav, setActiveNav] = useState<NavView>("inventory");

  // Data state
  const [products, setProducts] = useState<Product[]>([]);
  const [kpis, setKpis] = useState<KPIs>({
    total_listings: 0,
    active_count: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    total_stock_units: 0,
    monthly_sales: 0,
    store_rating: 4.9,
    review_count: 1248,
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter & search state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedCondition, setSelectedCondition] = useState("All Conditions");
  const [sortBy, setSortBy] = useState<"recent" | "price-asc" | "price-desc" | "stock-asc">("recent");
  const [statusFilter, setStatusFilter] = useState<"All Items" | "Active" | "Low Stock" | "Out of Stock">("All Items");
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Add / Edit Product Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formCategory, setFormCategory] = useState("Water Circulation & Drain Modules");
  const [formBadge, setFormBadge] = useState("OEM Replacement");
  const [formCompatibility, setFormCompatibility] = useState("");
  const [formCondition, setFormCondition] = useState("Brand New OEM");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  const showToast = useCallback((message: string, icon = "check_circle") => {
    setToast({ message, icon });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Load session from localStorage
  useEffect(() => {
    const raw = localStorage.getItem("hodowo_seller_session");
    if (!raw) {
      router.replace("/seller");
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed?.seller || !parsed?.company) {
        router.replace("/seller");
        return;
      }
      setSeller(parsed.seller);
      setCompany(parsed.company);
      setIsReady(true);

      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get("view");
      if (viewParam === "overview" || viewParam === "inventory" || viewParam === "orders" || viewParam === "analytics") {
        setActiveNav(viewParam);
      }
      const qParam = params.get("q");
      if (qParam) {
        setSearchQuery(qParam);
        setActiveNav("inventory");
      }
    } catch {
      router.replace("/seller");
    }
  }, [router]);

  // Fetch products & orders from backend
  const fetchProducts = useCallback(async (companyId: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/sellers/products?company_id=${encodeURIComponent(companyId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        if (data.kpis) setKpis(data.kpis);
        if (data.categories) setCategories(data.categories);
      }
    } catch {
      showToast("Could not reach backend inventory service.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const fetchOrders = useCallback(async (companyId: string) => {
    try {
      const res = await fetch(`/api/sellers/orders?company_id=${encodeURIComponent(companyId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isReady && company) {
      fetchProducts(company.id);
      fetchOrders(company.id);
    }
  }, [isReady, company, fetchProducts, fetchOrders]);

  // Sign out
  const handleSignOut = () => {
    localStorage.removeItem("hodowo_seller_session");
    router.push("/seller");
  };

  // Filtered & sorted products
  const filteredProducts = products
    .filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.compatibility.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (selectedCategory !== "All Categories" && p.category !== selectedCategory) {
        return false;
      }
      if (selectedCondition !== "All Conditions" && p.condition !== selectedCondition) {
        return false;
      }
      if (statusFilter === "Active" && p.status !== "Active") return false;
      if (statusFilter === "Low Stock" && p.status !== "Low Stock" && !(p.stock > 0 && p.stock <= 10)) return false;
      if (statusFilter === "Out of Stock" && p.stock > 0 && p.status !== "Out of Stock") return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "stock-asc") return a.stock - b.stock;
      return 0;
    });

  const visibleProducts = filteredProducts.slice(0, rowsPerPage);

  // Selection handlers
  const allVisibleSelected =
    visibleProducts.length > 0 && visibleProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(visibleProducts.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Add / Edit Modal
  const openAddModal = () => {
    setEditingProduct(null);
    setFormTitle("");
    setFormSku("");
    setFormCategory(categories[0] || "Water Circulation & Drain Modules");
    setFormBadge("OEM Replacement");
    setFormCompatibility("");
    setFormCondition("Brand New OEM");
    setFormPrice("");
    setFormStock("");
    setProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    if (product.status === "Draft") {
      router.push(`/seller/add-product?draftId=${encodeURIComponent(product.id)}`);
      return;
    }
    setEditingProduct(product);
    setFormTitle(product.title);
    setFormSku(product.sku);
    setFormCategory(product.category);
    setFormBadge(product.badge);
    setFormCompatibility(product.compatibility);
    setFormCondition(product.condition);
    setFormPrice(String(product.price));
    setFormStock(String(product.stock));
    setProductModalOpen(true);
  };

  // Save Add / Edit Product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setIsSavingProduct(true);

    try {
      if (editingProduct) {
        const res = await fetch(`/api/sellers/products/${editingProduct.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company_id: company.id,
            title: formTitle.trim(),
            sku: formSku.trim(),
            category: formCategory.trim(),
            compatibility: formCompatibility.trim() || "Universal",
            condition: formCondition,
            price: parseFloat(formPrice),
            stock: parseInt(formStock, 10),
          }),
        });
        if (res.ok) {
          await fetchProducts(company.id);
          setProductModalOpen(false);
          showToast("Product updated in catalog.");
        } else {
          showToast("Failed to update product.", "error");
        }
      } else {
        const res = await fetch("/api/sellers/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company_id: company.id,
            title: formTitle.trim(),
            sku: formSku.trim(),
            category: formCategory.trim(),
            badge: formBadge,
            compatibility: formCompatibility.trim() || "Universal",
            condition: formCondition,
            price: parseFloat(formPrice),
            stock: parseInt(formStock, 10),
          }),
        });
        if (res.ok) {
          await fetchProducts(company.id);
          setProductModalOpen(false);
          setActiveNav("inventory");
          showToast("New product added to active catalog.");
        } else {
          showToast("Failed to add product.", "error");
        }
      }
    } catch {
      showToast("Backend connection error.", "error");
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Toggle pause/activate single product
  const handleTogglePause = async (product: Product) => {
    if (!company) return;
    const nextStatus = product.status === "Paused" ? "Active" : "Paused";
    try {
      const res = await fetch(`/api/sellers/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: company.id,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        await fetchProducts(company.id);
        showToast(
          nextStatus === "Paused"
            ? `Listing "${product.sku}" paused.`
            : `Listing "${product.sku}" reactivated.`
        );
      }
    } catch {
      showToast("Failed to update listing status.", "error");
    }
  };

  // Confirm delete single product
  const handleConfirmDelete = async () => {
    if (!deleteTarget || !company) return;
    try {
      const res = await fetch(
        `/api/sellers/products/${deleteTarget.id}?company_id=${encodeURIComponent(company.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        await fetchProducts(company.id);
        showToast("Product successfully removed from active catalog.", "delete");
      }
    } catch {
      showToast("Failed to remove product.", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  // Batch delete
  const handleBatchDelete = async () => {
    if (!company || selectedIds.length === 0) return;
    try {
      const res = await fetch("/api/sellers/products/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: company.id,
          product_ids: selectedIds,
        }),
      });
      if (res.ok) {
        const count = selectedIds.length;
        setSelectedIds([]);
        await fetchProducts(company.id);
        showToast(`Removed ${count} products from catalog.`, "delete");
      }
    } catch {
      showToast("Batch delete failed.", "error");
    }
  };

  // Batch pause
  const handleBatchPause = async () => {
    if (!company || selectedIds.length === 0) return;
    try {
      const res = await fetch("/api/sellers/products/batch-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: company.id,
          product_ids: selectedIds,
          status: "Paused",
        }),
      });
      if (res.ok) {
        const count = selectedIds.length;
        setSelectedIds([]);
        await fetchProducts(company.id);
        showToast(`Paused ${count} selected listings.`);
      }
    } catch {
      showToast("Batch pause failed.", "error");
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ["SKU", "Title", "Category", "Compatibility", "Condition", "Price", "Stock", "Sales", "Status"];
    const rows = filteredProducts.map((p) => [
      `"${p.sku}"`,
      `"${p.title.replace(/"/g, '""')}"`,
      `"${p.category}"`,
      `"${p.compatibility}"`,
      `"${p.condition}"`,
      p.price.toFixed(2),
      p.stock,
      p.sales,
      `"${p.status}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${company?.id || "seller"}-inventory.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported inventory CSV.");
  };

  // Dispatch Order
  const handleDispatchOrder = async (orderId: string) => {
    if (!company) return;
    try {
      const res = await fetch(
        `/api/sellers/orders/${orderId}?company_id=${encodeURIComponent(company.id)}`,
        { method: "PATCH" }
      );
      if (res.ok) {
        await fetchOrders(company.id);
        showToast(`Order ${orderId} marked as Dispatched.`);
      }
    } catch {
      showToast("Failed to dispatch order.", "error");
    }
  };

  if (!isReady || !seller || !company) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex items-center gap-3 text-secondary font-label-lg">
          <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          <span>Loading Seller Central...</span>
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

          {/* Partner Pill */}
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
            <button
              type="button"
              onClick={() => setActiveNav("overview")}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg transition-colors text-left ${
                activeNav === "overview"
                  ? "bg-primary text-on-primary shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]"
                  : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-xl">dashboard</span>
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("inventory")}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg transition-colors text-left ${
                activeNav === "inventory"
                  ? "bg-primary text-on-primary shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]"
                  : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-xl">inventory_2</span>
              Inventory Products
            </button>
            <button
              type="button"
              onClick={() => router.push("/seller/add-product")}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors text-left"
            >
              <span className="material-symbols-outlined text-xl">add_circle</span>
              Add Product
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("orders")}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg transition-colors text-left ${
                activeNav === "orders"
                  ? "bg-primary text-on-primary shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]"
                  : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-xl">receipt_long</span>
              Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("analytics")}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-label-lg text-label-lg transition-colors text-left ${
                activeNav === "analytics"
                  ? "bg-primary text-on-primary shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]"
                  : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-xl">monitoring</span>
              Analytics
            </button>
          </nav>
        </div>

        {/* Bottom Company / Seller ID Card + Sign Out */}
        <div className="p-4 flex flex-col gap-3 bg-surface-container-low">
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
          <div className="flex items-center w-96">
            <div className="relative w-full flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-secondary text-lg">search</span>
              <input
                className="w-full pl-10 pr-4 py-2 bg-surface-container rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Search SKUs, order tokens, serials..."
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeNav !== "inventory") setActiveNav("inventory");
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => showToast("All telemetry feeds & warehouse nodes online.")}
              className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav("overview")}
              className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-xl">tune</span>
            </button>
            <div className="flex items-center gap-3 pl-3">
              <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md">
                {seller.full_name.charAt(0)}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-label-md text-label-md text-on-surface">{seller.full_name}</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">{seller.role}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="w-full pt-24 bg-surface min-h-screen px-8 pb-8">
          {activeNav === "inventory" && (
            <div className="flex flex-col w-full">
              {/* Page Header & Action Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
                <div className="flex flex-col">
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    Product Inventory &amp; Catalog
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    Manage your active OEM parts, brand-new appliances, stock levels, and store listings.
                  </p>
                </div>

                {/* Top Action Buttons */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg text-secondary">download</span>
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(!allVisibleSelected)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg text-secondary">edit_note</span>
                    Bulk Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/seller/add-product")}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md hover:shadow-lg font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg">add_circle</span>
                    Add New Product
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards (4 across) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
                {/* KPI 1 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Total Active Listings
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_listings}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-2xl">inventory_2</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-primary text-base">trending_up</span>
                    <span className="font-label-sm text-label-sm text-primary">
                      {kpis.active_count} active listings
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">Live Sync</span>
                  </div>
                </div>

                {/* KPI 2 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        In-Stock OEM Parts
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_stock_units.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
                      <span className="material-symbols-outlined text-2xl">precision_manufacturing</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-on-tertiary-container text-base">warning</span>
                    <span className="font-label-sm text-label-sm text-on-tertiary-container">
                      {kpis.low_stock_count} items below threshold
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">Restock ready</span>
                  </div>
                </div>

                {/* KPI 3 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Monthly Marketplace Sales
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        ${kpis.monthly_sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-2xl">payments</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-primary text-base">arrow_upward</span>
                    <span className="font-label-sm text-label-sm text-primary">+18.4% vs last month</span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                      {company.legal_name.split(" ")[0]} Store
                    </span>
                  </div>
                </div>

                {/* KPI 4 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Store Quality &amp; Rating
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-display-lg text-display-lg text-on-surface tracking-tight">
                          {kpis.store_rating}
                        </span>
                        <span className="text-on-tertiary-container font-title-lg">★</span>
                      </div>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary">
                      <span className="material-symbols-outlined text-2xl">verified_user</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-secondary text-base">reviews</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {kpis.review_count.toLocaleString()} verified buyer reviews
                    </span>
                    <span className="font-label-sm text-label-sm text-primary ml-auto font-semibold">
                      Tier {company.partner_tier} Elite
                    </span>
                  </div>
                </div>
              </div>

              {/* Search, Filter & Quick Action Bar */}
              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm mb-6 flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Search SKU Input */}
                  <div className="relative flex-1 min-w-[280px]">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-secondary text-xl">
                      search
                    </span>
                    <input
                      className="w-full pl-11 pr-10 py-2.5 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                      id="product-search-input"
                      placeholder="Search SKU, product title, or appliance model compatibility..."
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-2.5 text-secondary hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-lg">close</span>
                      </button>
                    )}
                  </div>

                  {/* Quick Dropdowns & Sorters */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="All Categories">All Categories</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedCondition}
                      onChange={(e) => setSelectedCondition(e.target.value)}
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="All Conditions">All Conditions</option>
                      <option value="Brand New OEM">Brand New OEM</option>
                      <option value="Factory Boxed">Factory Boxed</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as "recent" | "price-asc" | "price-desc" | "stock-asc")
                      }
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="recent">Sort: Recently Added</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="stock-asc">Stock: Low to High</option>
                    </select>
                  </div>
                </div>

                {/* Segmented Status Badges / Pills */}
                <div className="flex items-center gap-2 pt-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("All Items")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "All Items"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span>All Items</span>
                    <span className="px-1.5 rounded-full bg-on-primary/20 text-[10px]">
                      {kpis.total_listings}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Active")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Active"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span>Active</span>
                    <span className="text-[11px] font-normal">({kpis.active_count})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Low Stock")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Low Stock"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim" />
                    <span>Low Stock</span>
                    <span className="px-1.5 rounded-full bg-tertiary-fixed text-tertiary text-[10px] font-bold">
                      {kpis.low_stock_count}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Out of Stock")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Out of Stock"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-error" />
                    <span>Out of Stock</span>
                    <span className="text-[11px] font-normal">({kpis.out_of_stock_count})</span>
                  </button>
                  <div className="ml-auto text-on-surface-variant text-label-sm font-label-sm hidden sm:flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">schedule</span>
                    <span>Live Backend Sync</span>
                  </div>
                </div>
              </div>

              {/* Interactive Products Table Container */}
              <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden flex flex-col">
                {/* Selected Items Banner */}
                {selectedIds.length > 0 && (
                  <div className="px-6 py-3 bg-secondary-container text-on-secondary-fixed flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-xl">check_box</span>
                      <span className="font-label-md text-label-md">
                        {selectedIds.length} {selectedIds.length === 1 ? "item" : "items"} selected
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBatchPause}
                        className="px-3 py-1 bg-surface-container-lowest text-on-surface rounded-lg font-label-sm text-label-sm hover:bg-surface-container shadow-xs"
                      >
                        Pause All
                      </button>
                      <button
                        type="button"
                        onClick={handleBatchDelete}
                        className="px-3 py-1 bg-error text-on-error rounded-lg font-label-sm text-label-sm hover:opacity-95 shadow-xs flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                        Delete Selected
                      </button>
                    </div>
                  </div>
                )}

                {/* Table Responsive Wrapper */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                        <th className="py-3.5 px-4 w-12 text-center">
                          <input
                            className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={(e) => toggleSelectAll(e.target.checked)}
                          />
                        </th>
                        <th className="py-3.5 px-4 min-w-[280px]">Product / Part Details</th>
                        <th className="py-3.5 px-4 min-w-[180px]">Appliance Compatibility</th>
                        <th className="py-3.5 px-4">Condition</th>
                        <th className="py-3.5 px-4">Unit Price</th>
                        <th className="py-3.5 px-4 min-w-[130px]">Stock Level</th>
                        <th className="py-3.5 px-4 text-center">Sales</th>
                        <th className="py-3.5 px-4 text-right pr-6">Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-0 text-on-surface font-body-sm text-body-sm">
                      {!isLoading &&
                        visibleProducts.map((product, idx) => {
                          const isDraft = product.status === "Draft";
                          const isLowStock = !isDraft && product.stock > 0 && product.stock <= 10;
                          const isOutOfStock = !isDraft && product.stock <= 0;
                          const isPaused = product.status === "Paused";
                          return (
                            <tr
                              key={product.id}
                              className={`hover:bg-surface-container-low/60 transition-colors group ${
                                isLowStock
                                  ? "bg-tertiary-fixed/10"
                                  : idx % 2 === 1
                                  ? "bg-surface-container-low/20"
                                  : ""
                              }`}
                            >
                              <td className="py-4 px-4 text-center">
                                <input
                                  className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                                  type="checkbox"
                                  checked={selectedIds.includes(product.id)}
                                  onChange={() => toggleSelectOne(product.id)}
                                />
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3.5">
                                  <div className="w-14 h-14 rounded-lg bg-surface-container-high overflow-hidden shrink-0 shadow-xs flex items-center justify-center">
                                    <img
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      src={product.image_url}
                                    />
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[11px] font-label-sm ${
                                          product.badge_style === "primary"
                                            ? "bg-primary-fixed text-on-primary-fixed"
                                            : product.badge_style === "tertiary"
                                            ? "bg-tertiary-fixed text-on-tertiary-fixed"
                                            : "bg-secondary-container text-on-secondary-container"
                                        }`}
                                      >
                                        {product.badge}
                                      </span>
                                      <span className="text-label-sm text-secondary font-mono">
                                        {product.sku}
                                      </span>
                                      {isPaused && (
                                        <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary text-[10px] font-bold">
                                          PAUSED
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-title-md text-title-md text-on-surface truncate group-hover:text-primary transition-colors mt-0.5">
                                      {product.title}
                                    </span>
                                    <span className="text-on-surface-variant text-[11px]">
                                      Category: {product.category}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col">
                                  <span className="font-label-md text-label-md text-on-surface">
                                    {product.compatibility}
                                  </span>
                                  <span className="text-on-surface-variant text-label-sm">
                                    {product.compatibility_note}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-secondary-container text-on-secondary-fixed font-label-sm text-label-sm">
                                  <span className="material-symbols-outlined text-xs">verified</span>
                                  {product.condition}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col">
                                  <span className="font-title-md text-title-md text-on-surface font-semibold">
                                    ${product.price.toFixed(2)}
                                  </span>
                                  <span className="text-[11px] text-on-surface-variant">
                                    {product.price_note}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                      isDraft
                                        ? "bg-secondary"
                                        : isOutOfStock
                                        ? "bg-error"
                                        : isLowStock
                                        ? "bg-on-tertiary-container animate-pulse"
                                        : "bg-primary"
                                    }`}
                                  />
                                  <div className="flex flex-col">
                                    <span
                                      className={`font-label-md text-label-md ${
                                        isDraft
                                          ? "text-secondary font-semibold"
                                          : isOutOfStock
                                          ? "text-error font-semibold"
                                          : isLowStock
                                          ? "text-on-tertiary-container font-semibold"
                                          : "text-on-surface"
                                      }`}
                                    >
                                      {isDraft
                                        ? "Draft (Step 1)"
                                        : isLowStock
                                        ? `${product.stock} left (Low)`
                                        : `${product.stock} in stock`}
                                    </span>
                                    <span className="text-[10px] text-on-surface-variant">
                                      {product.warehouse_note}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <span className="font-label-md text-label-md text-on-surface">
                                  {product.sales} sold
                                </span>
                              </td>
                              <td className="py-4 px-4 text-right pr-6">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title="Edit Product"
                                  >
                                    <span className="material-symbols-outlined text-lg">edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePause(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title={isPaused ? "Resume Listing" : "Pause Listing"}
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      {isPaused ? "play_circle" : "pause_circle"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(product)}
                                    className="p-2 rounded-lg text-error hover:bg-error-container hover:text-on-error-container transition-colors"
                                    title="Remove Product"
                                  >
                                    <span className="material-symbols-outlined text-lg">delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Empty Filter Notice */}
                {!isLoading && visibleProducts.length === 0 && (
                  <div className="py-16 flex flex-col items-center justify-center text-center px-4">
                    <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mb-3">
                      <span className="material-symbols-outlined text-3xl">search_off</span>
                    </div>
                    <p className="font-headline-md text-headline-md text-on-surface">
                      No products match your search
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm mt-1">
                      Try modifying your query or reset the applied filters to see all catalog parts.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("All Categories");
                        setSelectedCondition("All Conditions");
                        setStatusFilter("All Items");
                      }}
                      className="mt-4 px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
                    >
                      Reset Search Filters
                    </button>
                  </div>
                )}

                {/* Table Footer */}
                <div className="px-6 py-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Showing <span className="font-semibold text-on-surface">{visibleProducts.length > 0 ? 1 : 0}</span> to{" "}
                      <span className="font-semibold text-on-surface">{visibleProducts.length}</span> of{" "}
                      <span className="font-semibold text-on-surface">{filteredProducts.length}</span> products
                    </span>
                    <div className="h-4 w-px bg-outline-variant hidden sm:block" />
                    <div className="flex items-center gap-2">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">Rows:</span>
                      <select
                        value={rowsPerPage}
                        onChange={(e) => setRowsPerPage(Number(e.target.value))}
                        className="bg-surface-container-lowest text-on-surface font-label-sm text-label-sm rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OVERVIEW VIEW */}
          {activeNav === "overview" && (
            <div className="flex flex-col gap-6">
              <div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface">
                  Overview — {company.legal_name}
                </h1>
                <p className="font-body-md text-on-surface-variant mt-1">
                  Company VAT: {company.vat_id} • Warehouse: {company.warehouse_location}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                  <h2 className="font-title-lg text-title-lg mb-3">Company Entity</h2>
                  <p className="text-body-md text-on-surface-variant">
                    <strong>Legal Name:</strong> {company.legal_name}
                  </p>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    <strong>Tier:</strong> {company.classification_label}
                  </p>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    <strong>Depot:</strong> {company.warehouse_location}
                  </p>
                </div>
                <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                  <h2 className="font-title-lg text-title-lg mb-3">Authorized Seller Representative</h2>
                  <p className="text-body-md text-on-surface-variant">
                    <strong>Name:</strong> {seller.full_name}
                  </p>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    <strong>Email:</strong> {seller.email}
                  </p>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    <strong>Seller ID:</strong> #{seller.id}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS VIEW */}
          {activeNav === "orders" && (
            <div className="flex flex-col gap-6">
              <div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface">Orders &amp; Dispatch</h1>
                <p className="font-body-md text-on-surface-variant mt-1">
                  Regional field repair orders matched to your certified OEM inventory.
                </p>
              </div>
              <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant font-label-sm uppercase">
                      <th className="py-3.5 px-4">Order</th>
                      <th className="py-3.5 px-4">Appliance &amp; Part</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Total</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container font-body-sm">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-surface-container-low/50">
                        <td className="py-4 px-4 font-mono font-bold">{ord.id}</td>
                        <td className="py-4 px-4">
                          <div className="font-semibold">{ord.part_needed}</div>
                          <div className="text-on-surface-variant text-xs">{ord.appliance} ({ord.sku})</div>
                        </td>
                        <td className="py-4 px-4">{ord.customer}</td>
                        <td className="py-4 px-4 font-semibold">${ord.total.toFixed(2)}</td>
                        <td className="py-4 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-primary font-label-sm">
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          {ord.status !== "Dispatched" ? (
                            <button
                              type="button"
                              onClick={() => handleDispatchOrder(ord.id)}
                              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-sm hover:bg-primary-container"
                            >
                              Dispatch
                            </button>
                          ) : (
                            <span className="text-secondary text-xs">Sent</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ANALYTICS VIEW */}
          {activeNav === "analytics" && (
            <div className="flex flex-col gap-6">
              <div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface">Catalog Analytics</h1>
                <p className="font-body-md text-on-surface-variant mt-1">
                  Live performance breakdown across your {kpis.total_listings} catalog listings.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                  <span className="font-label-md text-secondary uppercase">Total Units Sold</span>
                  <div className="font-display-lg text-on-surface mt-2">
                    {products.reduce((acc, p) => acc + p.sales, 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                  <span className="font-label-md text-secondary uppercase">Estimated Revenue</span>
                  <div className="font-display-lg text-primary mt-2">
                    ${kpis.monthly_sales.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                  <span className="font-label-md text-secondary uppercase">Stock Health</span>
                  <div className="font-display-lg text-on-surface mt-2">
                    {kpis.total_listings > 0
                      ? Math.round(((kpis.total_listings - kpis.low_stock_count) / kpis.total_listings) * 100)
                      : 100}
                    %
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                {editingProduct ? "Edit Product Listing" : "Add New Product to Catalog"}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form className="flex flex-col gap-3.5" onSubmit={handleSaveProduct}>
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-on-surface">Product Title</label>
                <input
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Bosch Genuine OEM Heating Element"
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">SKU Code</label>
                  <input
                    required
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="e.g. BSH-00991234"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Category</label>
                  <input
                    required
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Appliance Compatibility</label>
                  <input
                    type="text"
                    value={formCompatibility}
                    onChange={(e) => setFormCompatibility(e.target.value)}
                    placeholder="e.g. Serie 4, Serie 6"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Condition</label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Brand New OEM">Brand New OEM</option>
                    <option value="Factory Boxed">Factory Boxed</option>
                    <option value="Certified Refurbished">Certified Refurbished</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Unit Price ($)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="38.50"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Stock Level</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    placeholder="50"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg hover:bg-primary-container disabled:opacity-60"
                >
                  {isSavingProduct ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal Overlay */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest max-w-md w-full rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-xl bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="flex flex-col">
              <h3 className="font-headline-md text-headline-md text-on-surface tracking-tight">
                Remove Product from Catalog?
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-on-surface">{deleteTarget.title}</span> (
                <span className="font-mono text-on-surface-variant">{deleteTarget.sku}</span>)? This action
                de-lists the item immediately from the Howdowo Marketplace and cancels any pending diagnostic
                mappings.
              </p>
            </div>
            <div className="p-3 bg-surface-container-low rounded-lg flex items-start gap-2.5">
              <span className="material-symbols-outlined text-on-tertiary-container text-lg mt-0.5">info</span>
              <p className="text-on-surface-variant font-body-sm text-body-sm leading-snug">
                Orders already placed for this SKU will remain active in the Orders panel for fulfillment.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 mt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-lg bg-error text-on-error font-label-lg text-label-lg hover:opacity-95 shadow-sm transition-opacity flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-base">delete_forever</span>
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg flex items-center gap-3">
          <span className="material-symbols-outlined text-primary-fixed-dim text-xl">{toast.icon}</span>
          <span className="font-body-md text-body-md">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
