"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";

type Company = {
  id: string;
  legal_name: string;
  classification: "oem" | "depot" | "refurb" | "aftermarket";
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

type RepairOrder = {
  id: string;
  appliance: string;
  part_needed: string;
  sku: string;
  urgency: "Urgent" | "High" | "Normal";
  distance: string;
  status: "Pending Dispatch" | "Dispatched" | "In Transit";
};

type CatalogPart = {
  id: string;
  title: string;
  sku: string;
  category: string;
  brand: string;
  stock: number;
  price_eur: number;
  status: "In Stock" | "Low Stock";
};

const DEFAULT_COMPANIES: Company[] = [
  {
    id: "bosch-home-appliances",
    legal_name: "Bosch Home Appliances Distribution GmbH",
    classification: "oem",
    classification_label: "OEM Manufacturer & Tier 1 Supplier",
    vat_id: "DE283910482",
    phone: "+49 89 4590 2810",
    warehouse_location: "Munich Central Depot #1 (Postal Code 81739)",
    partner_tier: 1,
    verified: true,
  },
  {
    id: "apex-appliance-spares",
    legal_name: "Apex Appliance Spares LLC",
    classification: "depot",
    classification_label: "Independent Repair Depot (Large Scale)",
    vat_id: "US-94819201",
    phone: "+1 312 555 0199",
    warehouse_location: "Chicago Logistics Hub #3 (IL 60607)",
    partner_tier: 2,
    verified: true,
  },
  {
    id: "electrolux-nordic-refurb",
    legal_name: "Electrolux Certified Refurbishment Europe",
    classification: "refurb",
    classification_label: "Authorized Refurbisher (Certified Grade-A)",
    vat_id: "SE5560091802",
    phone: "+46 8 738 6000",
    warehouse_location: "Stockholm Nordic Hub #2 (SE-105 45)",
    partner_tier: 1,
    verified: true,
  },
];

const INITIAL_ORDERS: RepairOrder[] = [
  {
    id: "ORD-8491",
    appliance: "Bosch Serie 6 Washing Machine (WAT28371GB)",
    part_needed: "EcoSilence Drive Drain Pump Assembly",
    sku: "BSH-00145787",
    urgency: "High",
    distance: "12 km from Munich Depot #1",
    status: "Pending Dispatch",
  },
  {
    id: "ORD-8492",
    appliance: "Bosch Serie 8 Dishwasher (SMS88TW06G)",
    part_needed: "Zeolith Heating Element & Flow Sensor",
    sku: "BSH-12008381",
    urgency: "Normal",
    distance: "5 km from Munich Depot #1",
    status: "Pending Dispatch",
  },
  {
    id: "ORD-8493",
    appliance: "Bosch Serie 4 NoFrost Refrigerator (KGN39VLEB)",
    part_needed: "Inverter Control PCB Board (VCC3 Series)",
    sku: "BSH-00752109",
    urgency: "Urgent",
    distance: "28 km from Munich Depot #1",
    status: "Pending Dispatch",
  },
];

const INITIAL_CATALOG: CatalogPart[] = [
  {
    id: "part-1",
    title: "EcoSilence Drive Drain Pump Assembly",
    sku: "BSH-00145787",
    category: "Washing Machines",
    brand: "Bosch",
    stock: 84,
    price_eur: 58.5,
    status: "In Stock",
  },
  {
    id: "part-2",
    title: "Zeolith Heating Element & Flow Sensor",
    sku: "BSH-12008381",
    category: "Dishwashers",
    brand: "Bosch",
    stock: 22,
    price_eur: 114.0,
    status: "In Stock",
  },
  {
    id: "part-3",
    title: "Inverter Control PCB Board (VCC3 Series)",
    sku: "BSH-00752109",
    category: "Refrigeration",
    brand: "Bosch",
    stock: 6,
    price_eur: 142.0,
    status: "Low Stock",
  },
  {
    id: "part-4",
    title: "AquaStop Double Safety Inlet Hose",
    sku: "BSH-00668114",
    category: "Dishwashers & Washers",
    brand: "Bosch",
    stock: 130,
    price_eur: 39.9,
    status: "In Stock",
  },
];

export default function SellerPortalPage() {
  // Navigation & auth states
  const [authTab, setAuthTab] = useState<"login" | "register">("register");
  const [currentUser, setCurrentUser] = useState<SellerPerson | null>(null);
  const [currentCompany, setCurrentCompany] = useState<Company | null>(null);

  // Registered companies
  const [companies, setCompanies] = useState<Company[]>(DEFAULT_COMPANIES);

  // Register Form State (Clean empty initial values - no prefilled text that needs deletion)
  const [companyName, setCompanyName] = useState<string>("");
  const [linkedCompany, setLinkedCompany] = useState<Company | null>(null);
  const [classification, setClassification] = useState<"oem" | "depot" | "refurb" | "aftermarket">("oem");
  const [vatId, setVatId] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [warehouse, setWarehouse] = useState<string>("");
  const [representativeName, setRepresentativeName] = useState<string>("");
  const [workEmail, setWorkEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);

  // AJAX Company Search Dropdown State
  const [showCompanySuggestions, setShowCompanySuggestions] = useState<boolean>(false);
  const companySearchRef = useRef<HTMLDivElement>(null);

  // Login Form State (Clean empty initial values)
  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [rememberDevice, setRememberDevice] = useState<boolean>(true);

  // UI feedback and controls
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Dashboard state
  const [dashboardTab, setDashboardTab] = useState<"orders" | "catalog" | "company">("orders");
  const [orders, setOrders] = useState<RepairOrder[]>(INITIAL_ORDERS);
  const [catalog, setCatalog] = useState<CatalogPart[]>(INITIAL_CATALOG);

  // Load companies from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("hodowo_seller_companies");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCompanies(parsed);
        }
      } catch {
        // ignore parse error
      }
    }
  }, []);

  // Close AJAX company dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        companySearchRef.current &&
        !companySearchRef.current.contains(event.target as Node)
      ) {
        setShowCompanySuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter companies matching user input in Company Legal Name
  const filteredCompanies = companies.filter((comp) => {
    if (!companyName.trim()) return false;
    const query = companyName.toLowerCase().trim();
    return (
      comp.legal_name.toLowerCase().includes(query) ||
      comp.vat_id.toLowerCase().includes(query)
    );
  });

  // Handle selecting an existing company from the AJAX search results
  const handleSelectCompany = (comp: Company) => {
    setCompanyName(comp.legal_name);
    setLinkedCompany(comp);
    setClassification(comp.classification);
    setVatId(comp.vat_id);
    setWarehouse(comp.warehouse_location);
    setPhone(comp.phone || "");
    setShowCompanySuggestions(false);
  };

  // Handle typing in Company Legal Name
  const handleCompanyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCompanyName(value);
    setShowCompanySuggestions(true);

    // If user edits text away from the linked company name, unlink it so they can create/edit new
    if (linkedCompany && value.toLowerCase() !== linkedCompany.legal_name.toLowerCase()) {
      setLinkedCompany(null);
    }
  };

  // Submit Registration
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      let companyObj: Company;

      if (linkedCompany) {
        // Linked to existing company
        companyObj = linkedCompany;
      } else {
        // Check if an existing company already matches the typed name or VAT
        const existing = companies.find(
          (c) =>
            c.legal_name.toLowerCase() === companyName.toLowerCase().trim() ||
            (vatId.trim() && c.vat_id.toLowerCase() === vatId.toLowerCase().trim())
        );

        if (existing) {
          companyObj = existing;
        } else {
          // Create new company and add it to the registry so it appears in AJAX search next time!
          const newCompanyId = `comp-${Date.now().toString(36)}`;
          companyObj = {
            id: newCompanyId,
            legal_name: companyName.trim(),
            classification,
            classification_label: getClassificationLabel(classification),
            vat_id: vatId.trim(),
            phone: phone.trim(),
            warehouse_location: warehouse.trim(),
            partner_tier: classification === "oem" ? 1 : 2,
            verified: true,
          };

          const updatedCompanies = [...companies, companyObj];
          setCompanies(updatedCompanies);
          localStorage.setItem("hodowo_seller_companies", JSON.stringify(updatedCompanies));
        }
      }

      // Create official seller person record
      const sellerPerson: SellerPerson = {
        id: `seller-${Date.now().toString(36)}`,
        company_id: companyObj.id,
        full_name: representativeName.trim(),
        email: workEmail.trim(),
        phone: phone.trim(),
        role: "Authorized Administrator",
      };

      setCurrentCompany(companyObj);
      setCurrentUser(sellerPerson);
      setIsSubmitting(false);
      setSuccessToast(
        `Welcome ${representativeName}! Registered as official seller for ${companyObj.legal_name}.`
      );
    }, 500);
  };

  // Submit Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      // Find matching company or fallback to first registered company
      const company =
        companies.find(
          (c) =>
            loginEmail.toLowerCase().includes("bosch") ||
            loginEmail.toLowerCase().includes("bsh")
        ) || companies[0];

      const seller: SellerPerson = {
        id: "seller-user-001",
        company_id: company.id,
        full_name: "John Doe",
        email: loginEmail,
        phone: company.phone,
        role: "Authorized Administrator",
      };

      setCurrentCompany(company);
      setCurrentUser(seller);
      setIsSubmitting(false);
      setSuccessToast(`Signed in to ${company.legal_name}`);
    }, 450);
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setCurrentCompany(null);
    setSuccessToast(null);
  };

  const handleDispatchOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, status: "Dispatched" as const }
          : ord
      )
    );
    setSuccessToast(`Order ${orderId} approved and dispatched from warehouse!`);
  };

  function getClassificationLabel(type: string): string {
    switch (type) {
      case "oem":
        return "OEM Manufacturer & Tier 1 Supplier";
      case "depot":
        return "Independent Repair Depot (Large Scale)";
      case "refurb":
        return "Authorized Refurbisher (Certified Grade-A)";
      case "aftermarket":
        return "Aftermarket Precision Fabricator";
      default:
        return "Official Parts Partner";
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body-md">
      {/* Toast notification */}
      {successToast && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-space-md py-space-sm rounded-lg shadow-xl flex items-center gap-space-sm border border-primary-fixed">
          <span className="material-symbols-outlined text-xl">check_circle</span>
          <span className="font-label-md">{successToast}</span>
          <button
            onClick={() => setSuccessToast(null)}
            className="ml-2 text-on-primary/80 hover:text-on-primary"
            aria-label="Dismiss message"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      )}

      {/* Global Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(15,23,42,0.04)] border-b border-outline-variant/30">
        <div className="h-16 max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop flex items-center justify-between">
          <div className="flex items-center gap-space-md">
            <Link href="/" className="flex items-center gap-space-sm group">
              <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary font-headline-md text-headline-md shadow-sm group-hover:bg-primary transition-colors">
                H
              </div>
              <div className="flex flex-col">
                <span className="font-title-md text-title-md tracking-tight text-on-surface leading-none">
                  Howdowo
                </span>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest mt-0.5 font-bold">
                  Seller Central
                </span>
              </div>
            </Link>
          </div>

          <nav className="flex items-center gap-space-md">
            <Link
              href="/"
              className="font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors px-space-sm py-1.5 rounded-lg hover:bg-surface-container-low flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-lg">storefront</span>
              <span className="hidden sm:inline">Back to Marketplace</span>
            </Link>
            <a
              href="#help"
              className="font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors px-space-sm py-1.5 rounded-lg hover:bg-surface-container-low"
            >
              Help &amp; Support
            </a>
            <div className="h-5 w-px bg-outline-variant/40 ml-space-xs hidden sm:block" />

            {currentUser && currentCompany ? (
              <div className="flex items-center gap-space-sm">
                <div className="hidden md:flex flex-col items-end">
                  <span className="font-label-md text-on-surface font-semibold leading-tight">
                    {currentUser.full_name}
                  </span>
                  <span className="font-label-sm text-primary font-bold">
                    {currentCompany.legal_name.split(" ")[0]} (Partner)
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Sign out of Seller Central"
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md flex items-center gap-1 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">logout</span>
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 text-primary bg-primary-fixed px-2.5 py-1 rounded-full text-label-sm font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-sm">verified</span>
                <span>OEM Verified</span>
              </span>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full pt-16 flex-1 flex flex-col justify-center items-center bg-surface relative">
        {currentUser && currentCompany ? (
          /* ============================================================ */
          /* SIGNED-IN SELLER DASHBOARD VIEW */
          /* ============================================================ */
          <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop py-space-xl flex flex-col gap-space-lg">
            {/* Top Partner Overview Banner */}
            <div className="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-lg md:p-space-xl border border-outline-variant/40 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
              <div className="flex items-start md:items-center gap-space-md">
                <div className="w-14 h-14 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-headline-lg font-bold shadow-md">
                  {currentCompany.legal_name.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-headline-md text-headline-md font-bold text-on-surface">
                      {currentCompany.legal_name}
                    </h1>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm font-bold uppercase">
                      <span className="material-symbols-outlined text-sm">verified</span>
                      {currentCompany.classification.toUpperCase()} Partner Tier {currentCompany.partner_tier}
                    </span>
                  </div>
                  <p className="font-body-md text-secondary mt-0.5">
                    Authorized Representative: <strong className="text-on-surface">{currentUser.full_name}</strong> ({currentUser.email}) • Warehouse: {currentCompany.warehouse_location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-space-sm self-start md:self-auto">
                <button
                  onClick={() => setDashboardTab("orders")}
                  className={`px-4 py-2 rounded-lg font-label-md font-bold transition-all ${
                    dashboardTab === "orders"
                      ? "bg-primary-container text-on-primary shadow-sm"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                  }`}
                >
                  Repair Feeds
                </button>
                <button
                  onClick={() => setDashboardTab("catalog")}
                  className={`px-4 py-2 rounded-lg font-label-md font-bold transition-all ${
                    dashboardTab === "catalog"
                      ? "bg-primary-container text-on-primary shadow-sm"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                  }`}
                >
                  Parts Catalog ({catalog.length})
                </button>
                <button
                  onClick={() => setDashboardTab("company")}
                  className={`px-4 py-2 rounded-lg font-label-md font-bold transition-all ${
                    dashboardTab === "company"
                      ? "bg-primary-container text-on-primary shadow-sm"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                  }`}
                >
                  Company Profile
                </button>
              </div>
            </div>

            {/* KPI Telemetry Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col gap-1">
                <span className="font-label-sm text-secondary uppercase font-semibold">Active Catalog SKUs</span>
                <span className="font-headline-lg font-bold text-on-surface">148</span>
                <span className="font-body-sm text-primary flex items-center gap-1 font-semibold">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  Synchronized with Marketplace
                </span>
              </div>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col gap-1">
                <span className="font-label-sm text-secondary uppercase font-semibold">Matched Repair Orders</span>
                <span className="font-headline-lg font-bold text-on-surface">{orders.filter(o => o.status === "Pending Dispatch").length} Pending</span>
                <span className="font-body-sm text-tertiary-container flex items-center gap-1 font-semibold">
                  <span className="material-symbols-outlined text-sm">schedule</span>
                  Regional technician match
                </span>
              </div>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col gap-1">
                <span className="font-label-sm text-secondary uppercase font-semibold">Telemetry Match SLA</span>
                <span className="font-headline-lg font-bold text-on-surface">99.4%</span>
                <span className="font-body-sm text-secondary">Diagnostic compatibility score</span>
              </div>
              <div className="p-space-md rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col gap-1">
                <span className="font-label-sm text-secondary uppercase font-semibold">Dispatch Volume</span>
                <span className="font-headline-lg font-bold text-on-surface">€42,850</span>
                <span className="font-body-sm text-secondary">Munich Central Depot #1 (MTD)</span>
              </div>
            </div>

            {/* Tab 1: Live Repair Order Feeds */}
            {dashboardTab === "orders" && (
              <div className="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-lg border border-outline-variant/40 flex flex-col gap-space-md">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <h2 className="font-headline-md font-bold text-on-surface">
                      Regional Repair Order Feeds
                    </h2>
                    <p className="font-body-md text-secondary">
                      Automated match from technician diagnostic sessions requiring certified OEM parts.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-surface-container font-label-sm text-primary font-bold">
                    Live Telemetry Dispatch Active
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-surface-container text-secondary font-label-md text-label-md">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Target Appliance</th>
                        <th className="py-3 px-4">Required Certified Part &amp; SKU</th>
                        <th className="py-3 px-4">Distance / Depot</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container font-body-md">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-surface-container-low transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-on-surface">
                            {order.id}
                          </td>
                          <td className="py-3 px-4 text-on-surface font-semibold">
                            {order.appliance}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="text-on-surface font-semibold">{order.part_needed}</span>
                              <span className="font-mono text-secondary text-body-sm">{order.sku}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-secondary">
                            {order.distance}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-sm font-bold ${
                                order.status === "Dispatched"
                                  ? "bg-surface-container text-on-surface"
                                  : "bg-primary-fixed text-primary"
                              }`}
                            >
                              <span className="material-symbols-outlined text-xs">
                                {order.status === "Dispatched" ? "local_shipping" : "pending_actions"}
                              </span>
                              {order.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {order.status === "Pending Dispatch" ? (
                              <button
                                onClick={() => handleDispatchOrder(order.id)}
                                className="px-3 py-1.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md font-bold transition-all shadow-sm flex items-center gap-1.5 ml-auto"
                              >
                                <span className="material-symbols-outlined text-sm">send</span>
                                <span>Dispatch Part</span>
                              </button>
                            ) : (
                              <span className="text-secondary font-label-sm font-semibold">
                                Ready for Courier
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: Parts Catalog */}
            {dashboardTab === "catalog" && (
              <div className="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-lg border border-outline-variant/40 flex flex-col gap-space-md">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <h2 className="font-headline-md font-bold text-on-surface">
                      Verified Parts Catalog &amp; Dispatch Inventory
                    </h2>
                    <p className="font-body-md text-secondary">
                      Parts listed for {currentCompany.legal_name} synchronized with the HoDoWo Marketplace.
                    </p>
                  </div>
                  <button className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-md font-bold flex items-center gap-2 hover:bg-primary transition-colors">
                    <span className="material-symbols-outlined text-base">add</span>
                    <span>Add New Catalog SKU</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-surface-container text-secondary font-label-md">
                        <th className="py-3 px-4">Part Title</th>
                        <th className="py-3 px-4">SKU Code</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Stock Level</th>
                        <th className="py-3 px-4">Unit Price</th>
                        <th className="py-3 px-4">Dispatch Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container font-body-md">
                      {catalog.map((part) => (
                        <tr key={part.id} className="hover:bg-surface-container-low transition-colors">
                          <td className="py-3 px-4 font-semibold text-on-surface">{part.title}</td>
                          <td className="py-3 px-4 font-mono text-secondary text-body-sm">{part.sku}</td>
                          <td className="py-3 px-4 text-secondary">{part.category}</td>
                          <td className="py-3 px-4 font-bold text-on-surface">{part.stock} units</td>
                          <td className="py-3 px-4 font-bold text-primary">€{part.price_eur.toFixed(2)}</td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-container font-label-sm text-on-surface font-semibold">
                              {part.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 3: Company Profile */}
            {dashboardTab === "company" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
                <div className="bg-surface-container-lowest rounded-xl shadow-md p-space-lg border border-outline-variant/40 flex flex-col gap-space-md">
                  <div className="flex items-center gap-2 text-primary font-label-md font-bold uppercase">
                    <span className="material-symbols-outlined text-xl">domain</span>
                    <span>Company Entity</span>
                  </div>
                  <div className="flex flex-col gap-3 font-body-md divide-y divide-surface-container">
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Company Legal Name:</span>
                      <strong className="text-on-surface">{currentCompany.legal_name}</strong>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Tax / VAT ID:</span>
                      <strong className="font-mono text-on-surface">{currentCompany.vat_id}</strong>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Classification:</span>
                      <span className="font-semibold text-primary">{currentCompany.classification_label}</span>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Warehouse Dispatch Hub:</span>
                      <span className="text-on-surface">{currentCompany.warehouse_location}</span>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Company Phone:</span>
                      <span className="text-on-surface">{currentCompany.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-surface-container-lowest rounded-xl shadow-md p-space-lg border border-outline-variant/40 flex flex-col gap-space-md">
                  <div className="flex items-center gap-2 text-primary font-label-md font-bold uppercase">
                    <span className="material-symbols-outlined text-xl">badge</span>
                    <span>Official Seller Profile</span>
                  </div>
                  <div className="flex flex-col gap-3 font-body-md divide-y divide-surface-container">
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Authorized Seller:</span>
                      <strong className="text-on-surface">{currentUser.full_name}</strong>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Corporate Work Email:</span>
                      <span className="font-mono text-on-surface">{currentUser.email}</span>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Role:</span>
                      <span className="font-semibold text-on-surface">{currentUser.role}</span>
                    </div>
                    <div className="pt-2 flex justify-between">
                      <span className="text-secondary font-medium">Company Association:</span>
                      <span className="text-primary font-bold">Works for {currentCompany.legal_name}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ============================================================ */
          /* LANDING PAGE & ONBOARDING / SIGN IN / REGISTER CARD */
          /* ============================================================ */
          <div className="relative w-full max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop py-space-xl lg:py-space-xl flex flex-col justify-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg lg:gap-space-xl items-start">
              
              {/* Left Column: Simplified & Summarized Informative Text (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-space-md order-2 lg:order-1 pt-space-xs">
                <div className="flex flex-col gap-space-xs">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-sm font-bold uppercase tracking-wider self-start">
                    <span className="material-symbols-outlined text-sm">verified_user</span>
                    <span>Merchant Onboarding</span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface font-extrabold tracking-tight">
                    Howdowo Seller Central
                  </h1>
                  <p className="font-body-md text-secondary leading-relaxed">
                    Connect your warehouse dispatch hubs and certified parts catalog directly to real-time appliance repair diagnostics.
                  </p>
                </div>

                {/* Simplified Highlights List */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                    <span className="material-symbols-outlined text-primary text-xl">hub</span>
                    <div className="flex flex-col">
                      <span className="font-label-md font-bold text-on-surface">Direct Telemetry Feeds</span>
                      <span className="font-body-sm text-secondary">Automatic match from field repair diagnostics to certified OEM parts.</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                    <span className="material-symbols-outlined text-primary text-xl">corporate_fare</span>
                    <div className="flex flex-col">
                      <span className="font-label-md font-bold text-on-surface">Company Registry &amp; Multi-Seller</span>
                      <span className="font-body-sm text-secondary">Start typing your company name to autofill details, or create a new company instantly.</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                    <span className="material-symbols-outlined text-primary text-xl">verified</span>
                    <div className="flex flex-col">
                      <span className="font-label-md font-bold text-on-surface">Tier 1 Verified Dispatch</span>
                      <span className="font-body-sm text-secondary">Certified genuine parts routed straight to regional technician depots.</span>
                    </div>
                  </div>
                </div>

                {/* Compact SLA status */}
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant/30 font-label-sm">
                  <div className="flex items-center gap-2 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Dispatch Network Active</span>
                  </div>
                  <span className="text-secondary font-mono">1,420+ Regional Depots</span>
                </div>
              </div>

              {/* Right Column: Authentication & Merchant Registration Card (7 cols) */}
              <div className="lg:col-span-7 flex flex-col order-1 lg:order-2">
                <div className="w-full bg-surface-container-lowest rounded-xl shadow-lg p-space-lg md:p-space-xl flex flex-col gap-space-lg border border-outline-variant/30">
                  
                  {/* Segmented Tab Bar */}
                  <div className="flex p-1 rounded-xl bg-surface-container shadow-inner">
                    <button
                      className={`flex-1 py-2.5 px-space-md rounded-lg font-label-lg text-label-lg transition-all duration-200 text-center flex items-center justify-center gap-space-xs ${
                        authTab === "login"
                          ? "bg-surface-container-lowest text-on-surface shadow-sm font-bold"
                          : "text-secondary hover:text-on-surface"
                      }`}
                      id="tab-login"
                      onClick={() => setAuthTab("login")}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-base">login</span>
                      <span>Sign In</span>
                    </button>
                    <button
                      className={`flex-1 py-2.5 px-space-md rounded-lg font-label-lg text-label-lg transition-all duration-200 text-center flex items-center justify-center gap-space-xs ${
                        authTab === "register"
                          ? "bg-surface-container-lowest text-on-surface shadow-sm font-bold"
                          : "text-secondary hover:text-on-surface"
                      }`}
                      id="tab-register"
                      onClick={() => setAuthTab("register")}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-base">domain_add</span>
                      <span>Create Seller Account</span>
                    </button>
                  </div>

                  {/* VIEW: SIGN IN */}
                  {authTab === "login" && (
                    <div className="flex flex-col gap-space-lg" id="view-login">
                      <div className="flex flex-col gap-space-xs">
                        <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                          Sign in to Seller Central
                        </h2>
                        <p className="font-body-md text-body-md text-secondary">
                          Access catalog dispatch, telemetry logs, and repair order feeds.
                        </p>
                      </div>

                      <form className="flex flex-col gap-space-md" onSubmit={handleLogin}>
                        {/* Business Email Input */}
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                            htmlFor="signin-email"
                          >
                            <span>Business Email</span>
                            <span className="font-body-sm text-body-sm text-secondary">
                              e.g. logistics@oem-brand.com
                            </span>
                          </label>
                          <div className="relative flex items-center">
                            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                              mail
                            </span>
                            <input
                              className="w-full h-12 pl-11 pr-space-md rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                              id="signin-email"
                              placeholder="john.doe@company.com"
                              required
                              type="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                            />
                          </div>
                        </div>

                        {/* Password Input */}
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold"
                              htmlFor="signin-password"
                            >
                              Password
                            </label>
                            <a
                              className="font-label-md text-label-md text-primary font-semibold hover:underline"
                              href="#forgot-password"
                            >
                              Forgot password?
                            </a>
                          </div>
                          <div className="relative flex items-center">
                            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                              lock
                            </span>
                            <input
                              className="w-full h-12 pl-11 pr-11 rounded-lg bg-surface-container-lowest border border-outline-variant/40 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                              id="signin-password"
                              placeholder="••••••••••••"
                              required
                              type={showLoginPassword ? "text" : "password"}
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                            />
                            <button
                              className="absolute right-3.5 text-secondary hover:text-on-surface transition-colors flex items-center justify-center p-1"
                              onClick={() => setShowLoginPassword(!showLoginPassword)}
                              type="button"
                              aria-label="Toggle password visibility"
                            >
                              <span className="material-symbols-outlined text-lg">
                                {showLoginPassword ? "visibility_off" : "visibility"}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Remember Device Checkbox */}
                        <div className="flex items-center gap-space-sm pt-space-xs">
                          <input
                            className="w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                            id="remember-device"
                            type="checkbox"
                            checked={rememberDevice}
                            onChange={(e) => setRememberDevice(e.target.checked)}
                          />
                          <label
                            className="font-body-sm text-body-sm text-on-surface select-none cursor-pointer"
                            htmlFor="remember-device"
                          >
                            Remember this workstation for 30 days
                          </label>
                        </div>

                        {/* Primary Submit */}
                        <button
                          className="w-full h-12 mt-space-sm rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-space-sm"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          <span>{isSubmitting ? "Signing In..." : "Sign In to Seller Central"}</span>
                          <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </form>

                      <div className="flex items-center justify-center gap-space-xs text-secondary font-body-sm text-body-sm">
                        <span>Need an enterprise account?</span>
                        <button
                          className="text-primary font-label-md text-label-md font-bold hover:underline"
                          onClick={() => setAuthTab("register")}
                          type="button"
                        >
                          Create seller account
                        </button>
                      </div>
                    </div>
                  )}

                  {/* VIEW: REGISTER (CREATE SELLER ACCOUNT) */}
                  {authTab === "register" && (
                    <div className="flex flex-col gap-space-lg" id="view-register">
                      <div className="flex flex-col gap-space-xs">
                        <div className="flex items-center gap-space-xs text-primary-container font-label-sm text-label-sm font-bold uppercase tracking-wider">
                          <span className="material-symbols-outlined text-base">verified</span>
                          <span>Tier 1 Merchant Onboarding</span>
                        </div>
                        <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                          Create your Seller Central Account
                        </h2>
                        <p className="font-body-md text-body-md text-secondary">
                          Register your certified parts distribution company or join an existing company account.
                        </p>
                      </div>

                      <form className="flex flex-col gap-space-md" onSubmit={handleRegister}>
                        {/* Company Legal Name with AJAX live search / autocomplete */}
                        <div className="flex flex-col gap-1.5 relative" ref={companySearchRef}>
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                            htmlFor="reg-company"
                          >
                            <span>Company Legal Name</span>
                            {linkedCompany ? (
                              <span className="font-label-sm text-primary font-bold bg-primary-fixed px-2 py-0.5 rounded flex items-center gap-1">
                                <span className="material-symbols-outlined text-xs">check</span>
                                Verified Company Linked
                              </span>
                            ) : (
                              <span className="font-body-sm text-body-sm text-secondary">
                                Type to find registered company
                              </span>
                            )}
                          </label>

                          <div className="relative flex items-center">
                            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                              domain
                            </span>
                            <input
                              className="w-full h-12 pl-11 pr-space-md rounded-lg border border-outline-variant/60 bg-surface-container-lowest shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                              id="reg-company"
                              required
                              type="text"
                              autoComplete="off"
                              value={companyName}
                              onChange={handleCompanyNameChange}
                              onFocus={() => {
                                if (companyName.trim()) setShowCompanySuggestions(true);
                              }}
                              placeholder="e.g. Bosch Home Appliances Distribution GmbH"
                            />
                            {linkedCompany && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkedCompany(null);
                                  setCompanyName("");
                                  setVatId("");
                                  setWarehouse("");
                                  setPhone("");
                                }}
                                title="Clear company selection"
                                className="absolute right-3 text-secondary hover:text-on-surface p-1"
                              >
                                <span className="material-symbols-outlined text-sm">close</span>
                              </button>
                            )}
                          </div>

                          {/* AJAX Dropdown Options: appears when typing and matches exist */}
                          {showCompanySuggestions && companyName.trim().length > 0 && (
                            <div className="absolute top-[100%] left-0 w-full mt-1 bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-xl z-30 overflow-hidden max-h-60 overflow-y-auto divide-y divide-surface-container">
                              <div className="px-3 py-1.5 bg-surface-container-low text-secondary font-label-sm uppercase font-semibold">
                                Registered Companies in Registry (Click to Autofill)
                              </div>
                              {filteredCompanies.length > 0 ? (
                                filteredCompanies.map((comp) => (
                                  <button
                                    key={comp.id}
                                    type="button"
                                    onClick={() => handleSelectCompany(comp)}
                                    className="w-full px-4 py-2.5 text-left hover:bg-surface-container transition-colors flex items-center justify-between group"
                                  >
                                    <div className="flex flex-col">
                                      <span className="font-semibold text-on-surface text-body-md group-hover:text-primary">
                                        {comp.legal_name}
                                      </span>
                                      <span className="text-secondary text-body-sm font-mono">
                                        VAT: {comp.vat_id} • {comp.warehouse_location.split("(")[0]}
                                      </span>
                                    </div>
                                    <span className="font-label-sm px-2 py-0.5 rounded bg-primary-fixed text-primary font-bold">
                                      {comp.classification.toUpperCase()}
                                    </span>
                                  </button>
                                ))
                              ) : (
                                <div className="px-4 py-3 text-body-sm text-secondary">
                                  No registered company matching &quot;{companyName}&quot;.
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkedCompany(null);
                                  setShowCompanySuggestions(false);
                                }}
                                className="w-full px-4 py-2 text-left bg-surface-container-low hover:bg-surface-container text-primary font-label-sm font-semibold flex items-center gap-1.5 transition-colors"
                              >
                                <span className="material-symbols-outlined text-sm">add</span>
                                <span>Create &quot;{companyName}&quot; as a new company</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Classification & Tax ID Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold"
                              htmlFor="reg-classification"
                            >
                              Seller Classification / Partner Tier
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                category
                              </span>
                              <select
                                className="w-full h-12 pl-11 pr-9 rounded-lg border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container appearance-none cursor-pointer bg-surface-container-lowest"
                                id="reg-classification"
                                required
                                value={classification}
                                onChange={(e) =>
                                  setClassification(
                                    e.target.value as "oem" | "depot" | "refurb" | "aftermarket"
                                  )
                                }
                              >
                                <option value="oem">OEM Manufacturer &amp; Tier 1 Supplier</option>
                                <option value="depot">Independent Repair Depot (Large Scale)</option>
                                <option value="refurb">Authorized Refurbisher (Certified Grade-A)</option>
                                <option value="aftermarket">Aftermarket Precision Fabricator</option>
                              </select>
                              <span className="material-symbols-outlined absolute right-3 text-secondary pointer-events-none">
                                expand_more
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                              htmlFor="reg-vat"
                            >
                              <span>Tax / VAT Identification Number</span>
                              {linkedCompany && (
                                <span className="font-label-sm text-primary font-bold">Autofilled</span>
                              )}
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                badge
                              </span>
                              <input
                                className="w-full h-12 pl-11 pr-space-md rounded-lg border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all bg-surface-container-lowest"
                                id="reg-vat"
                                required
                                type="text"
                                value={vatId}
                                onChange={(e) => setVatId(e.target.value)}
                                placeholder="e.g. DE283910482"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Authorized Representative & Email (Seller Person details) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold"
                              htmlFor="reg-contact"
                            >
                              Authorized Representative / Admin Name
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                person
                              </span>
                              <input
                                className="w-full h-12 pl-11 pr-space-md rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                                id="reg-contact"
                                required
                                type="text"
                                value={representativeName}
                                onChange={(e) => setRepresentativeName(e.target.value)}
                                placeholder="e.g. John Doe"
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold"
                              htmlFor="reg-email"
                            >
                              Business Work Email
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                alternate_email
                              </span>
                              <input
                                className="w-full h-12 pl-11 pr-space-md rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                                id="reg-email"
                                required
                                type="email"
                                value={workEmail}
                                onChange={(e) => setWorkEmail(e.target.value)}
                                placeholder="e.g. john.doe@company.com"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Phone & Warehouse Location */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold"
                              htmlFor="reg-phone"
                            >
                              Phone Number
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                call
                              </span>
                              <input
                                className="w-full h-12 pl-11 pr-space-md rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                                id="reg-phone"
                                required
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="e.g. +49 89 4590 2810"
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                              htmlFor="reg-warehouse"
                            >
                              <span>Warehouse Dispatch Location</span>
                              {linkedCompany && (
                                <span className="font-label-sm text-primary font-bold">Autofilled</span>
                              )}
                            </label>
                            <div className="relative flex items-center">
                              <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                warehouse
                              </span>
                              <input
                                className="w-full h-12 pl-11 pr-space-md rounded-lg border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all bg-surface-container-lowest"
                                id="reg-warehouse"
                                required
                                type="text"
                                value={warehouse}
                                onChange={(e) => setWarehouse(e.target.value)}
                                placeholder="e.g. Munich Central Depot #1 (Postal Code 81739)"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Password Input */}
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                            htmlFor="reg-password"
                          >
                            <span>Create Secure Password</span>
                            <span className="font-body-sm text-body-sm text-secondary">
                              Minimum 8 characters
                            </span>
                          </label>
                          <div className="relative flex items-center">
                            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                              lock
                            </span>
                            <input
                              className="w-full h-12 pl-11 pr-11 rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                              id="reg-password"
                              placeholder="••••••••••••••••"
                              required
                              type={showRegPassword ? "text" : "password"}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                            />
                            <button
                              className="absolute right-3.5 text-secondary hover:text-on-surface transition-colors flex items-center justify-center p-1"
                              onClick={() => setShowRegPassword(!showRegPassword)}
                              type="button"
                              aria-label="Toggle registration password visibility"
                            >
                              <span className="material-symbols-outlined text-lg">
                                {showRegPassword ? "visibility_off" : "visibility"}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Confirmation Checkbox */}
                        <div className="p-space-md rounded-lg bg-surface-container-low flex items-start gap-space-sm mt-space-xs border border-outline-variant/20">
                          <input
                            checked={agreedToTerms}
                            onChange={(e) => setAgreedToTerms(e.target.checked)}
                            className="mt-1 w-4 h-4 rounded text-primary-container focus:ring-primary-container cursor-pointer accent-primary-container"
                            id="reg-confirm-genuine"
                            required
                            type="checkbox"
                          />
                          <label
                            className="font-body-sm text-body-sm text-on-surface select-none cursor-pointer"
                            htmlFor="reg-confirm-genuine"
                          >
                            I confirm authorization to distribute certified OEM inventory under the Howdowo Partner Agreement.
                          </label>
                        </div>

                        {/* Primary Submit CTA */}
                        <button
                          className="w-full h-12 mt-space-xs rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-space-sm"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          <span>{isSubmitting ? "Processing Registration..." : "Submit Registration for Verification"}</span>
                          <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </form>

                      <div className="flex items-center justify-center gap-space-xs text-secondary font-body-sm text-body-sm">
                        <span>Already registered as an authorized merchant?</span>
                        <button
                          className="text-primary font-label-md text-label-md font-bold hover:underline"
                          onClick={() => setAuthTab("login")}
                          type="button"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-container-lowest/80 backdrop-blur-sm py-space-lg border-t border-outline-variant/30">
        <div className="max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop flex flex-col sm:flex-row items-center justify-between gap-space-md text-center sm:text-left">
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            &copy; 2024 Howdowo Inc. Enterprise Seller Portal. All rights reserved.
          </span>
          <div className="flex items-center gap-space-lg text-on-surface-variant font-label-md text-label-md">
            <a className="hover:text-on-surface transition-colors" href="#privacy">
              Privacy Policy
            </a>
            <a className="hover:text-on-surface transition-colors" href="#terms">
              Terms of Service
            </a>
            <a className="hover:text-on-surface transition-colors" href="#status">
              System Status
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
