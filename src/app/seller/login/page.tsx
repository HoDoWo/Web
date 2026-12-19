"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandMark } from "../../_components/BrandMark";
import { LanguageSwitcher, useCookieLanguage } from "../../_components/LanguageSwitcher";
import { tLogin } from "../../_lib/seller-login-i18n";

type Company = {
  id: string;
  legal_name: string;
  short_name?: string;
  display_hub?: string;
  classification: "tier1" | "tier2" | "tier3" | "oem" | "depot" | "aftermarket";
  classification_label: string;
  vat_id: string;
  phone: string;
  warehouse_location: string;
  partner_tier: number;
  verified: boolean;
};

function detailMessage(data: unknown, fallback: string): string {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && "message" in detail) {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

function SellerLoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "login" ? "login" : "register";

  const lang = useCookieLanguage();
  const tl = (key: string) => tLogin(lang, key);

  const [authTab, setAuthTab] = useState<"login" | "register">(initialTab);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedLeftTier, setSelectedLeftTier] = useState<number>(1);

  // Register Form State
  const [companyName, setCompanyName] = useState<string>("");
  const [linkedCompany, setLinkedCompany] = useState<Company | null>(null);
  const [classification, setClassification] = useState<"tier1" | "tier2" | "tier3">("tier1");
  const [vatId, setVatId] = useState<string>("");
  const [lei, setLei] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [warehouse, setWarehouse] = useState<string>("");
  const [representativeName, setRepresentativeName] = useState<string>("");
  const [workEmail, setWorkEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);

  // AJAX Company Search Dropdown State
  const [showCompanySuggestions, setShowCompanySuggestions] = useState<boolean>(false);
  const companySearchRef = useRef<HTMLDivElement>(null);

  // Login Form State
  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [rememberDevice, setRememberDevice] = useState<boolean>(true);

  // UI feedback
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Verification step flow
  type RegistrationStep = "form" | "verify" | "waiting" | "done";
  const [registrationStep, setRegistrationStep] = useState<RegistrationStep>("form");
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [devCode, setDevCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/sellers/companies")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.companies)) {
          setCompanies(data.companies);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (companySearchRef.current && !companySearchRef.current.contains(event.target as Node)) {
        setShowCompanySuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCompanies = companies.filter((comp) => {
    if (!companyName.trim()) return false;
    const query = companyName.toLowerCase().trim();
    return comp.legal_name.toLowerCase().includes(query) || comp.vat_id.toLowerCase().includes(query);
  });

  const handleSelectCompany = (comp: Company) => {
    setCompanyName(comp.legal_name);
    setLinkedCompany(comp);
    const tierVal = comp.partner_tier === 2 ? "tier2" : comp.partner_tier === 3 ? "tier3" : "tier1";
    setClassification(tierVal);
    setVatId(comp.vat_id);
    setWarehouse(comp.warehouse_location);
    setPhone(comp.phone || "");
    setShowCompanySuggestions(false);
  };

  const handleCompanyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCompanyName(value);
    setShowCompanySuggestions(true);
    if (linkedCompany && value.toLowerCase() !== linkedCompany.legal_name.toLowerCase()) {
      setLinkedCompany(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/sellers/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(detailMessage(data, "Invalid login credentials."));
        setIsSubmitting(false);
        return;
      }
      if (data.token) {
        window.localStorage.setItem("hodowo_seller_session", JSON.stringify(data));
        router.push("/seller/dashboard");
      }
    } catch {
      setErrorMessage("Could not connect to the backend server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!agreedToTerms) {
      setErrorMessage("Please agree to the Seller Terms of Service.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        company_id: linkedCompany ? linkedCompany.id : null,
        company_name: companyName.trim(),
        classification,
        vat_id: vatId.trim(),
        lei: lei.trim() || null,
        warehouse_location: warehouse.trim(),
        phone: phone.trim(),
        contact_name: representativeName.trim(),
        email: workEmail.trim(),
        password: regPassword,
      };
      const res = await fetch("/api/sellers/register/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(detailMessage(data, "Registration failed. Check your inputs."));
        setIsSubmitting(false);
        return;
      }
      setRegistrationId(data.registration_id);
      if (data.dev_code) setDevCode(data.dev_code);
      setRegistrationStep("verify");
    } catch {
      setErrorMessage("Could not connect to the backend server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!registrationId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/sellers/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: registrationId, code: verificationCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(detailMessage(data, "Invalid verification code."));
        setIsSubmitting(false);
        return;
      }
      if (data.status === "active") {
        setRegistrationStep("done");
      } else {
        setRegistrationStep("waiting");
      }
    } catch {
      setErrorMessage("Verification failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased flex flex-col justify-between">
      {/* Top Header */}
      <header className="h-20 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] px-6 lg:px-12 flex items-center justify-between">
        <Link href="/seller" className="flex items-center gap-3">
          <BrandMark className="h-9 w-9" />
          <div className="flex flex-col">
            <span className="font-headline-md text-headline-md leading-tight tracking-tight text-primary font-bold">
              Howdowo
            </span>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
              SELLER CENTRAL
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="font-label-lg text-label-lg text-on-surface hover:text-primary transition-colors flex items-center gap-2"
          >
            <span translate="no" className="material-symbols-outlined text-lg">home</span>
            Back to Home
          </Link>
          <Link
            href="/seller/help"
            className="font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors hidden sm:inline"
          >
            Help &amp; Support
          </Link>
          <LanguageSwitcher />
          <div className="h-5 w-px bg-outline-variant/40 ml-space-xs hidden sm:block" />
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-sm text-xs font-bold uppercase tracking-wider">
            <span translate="no" className="material-symbols-outlined text-sm">verified</span>
            OEM Verified
          </div>
        </div>
      </header>

      {/* Main Container: 2-Column Split */}
      <main className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-12 flex-grow flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 w-full items-start">
          {/* Left Column: Detailed Tier Info System Summary Cards (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4 order-2 lg:order-1 pt-2">
            <div className="flex flex-col gap-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-sm font-bold uppercase tracking-wider self-start">
                <span translate="no" className="material-symbols-outlined text-sm">military_tech</span>
                <span>Partner Tier System</span>
              </div>
              <h1 className="font-headline-lg text-2xl font-extrabold text-on-surface tracking-tight mt-1">
                Choose Your Partner Tier &amp; Perks
              </h1>
              <p className="font-body-md text-sm text-secondary">
                Click any tier below to select it for your registration plan and instantly configure your commission economics.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {/* Tier 1 Card */}
              <button
                type="button"
                onClick={() => {
                  setSelectedLeftTier(1);
                  setClassification("tier1");
                  setAuthTab("register");
                }}
                className={`w-full text-left p-5 rounded-xl border-2 transition-all flex flex-col gap-3 cursor-pointer ${
                  selectedLeftTier === 1
                    ? "border-primary bg-primary-fixed/20 shadow-md"
                    : "border-outline-variant/30 bg-surface-container-lowest hover:border-primary/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-primary text-on-primary text-xs font-bold uppercase">
                      Tier 1 Partner
                    </span>
                    <span className="text-xs font-bold text-primary">$199 / mo • 5% Commission</span>
                  </div>
                  <h3 className="text-base font-bold text-on-surface mt-2">
                    Priority Placement • Higher Commission
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Products appear first at the top of diagnostic matches and marketplace results; includes Verified OEM badge and 24h Express SLA.
                  </p>
                </div>
                <div className="pt-2.5 border-t border-outline-variant/20 space-y-1">
                  <div className="text-[11px] text-primary font-bold uppercase">Full Dashboard Access</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                    <span translate="no" className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
                    <span>Overview, Inventory, Add Product, Orders, Analytics &amp; AI Diagnostic Demand</span>
                  </div>
                </div>
              </button>

              {/* Tier 2 Card */}
              <button
                type="button"
                onClick={() => {
                  setSelectedLeftTier(2);
                  setClassification("tier2");
                  setAuthTab("register");
                }}
                className={`w-full text-left p-5 rounded-xl border-2 transition-all flex flex-col gap-3 cursor-pointer ${
                  selectedLeftTier === 2
                    ? "border-primary bg-primary-fixed/20 shadow-md"
                    : "border-outline-variant/30 bg-surface-container-lowest hover:border-primary/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-surface-container-high text-on-surface text-xs font-bold uppercase">
                      Tier 2 Partner
                    </span>
                    <span className="text-xs font-bold text-on-surface-variant">$79 / mo • 3% Commission</span>
                  </div>
                  <h3 className="text-base font-bold text-on-surface mt-2">
                    Standard Placement • Moderate Commission
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Products appear after Tier 1 listings in search and diagnostic results with a lower platform sell commission rate.
                  </p>
                </div>
                <div className="pt-2.5 border-t border-outline-variant/20 space-y-1">
                  <div className="text-[11px] text-on-surface font-bold uppercase">Standard Dashboard Access</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                    <span translate="no" className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
                    <span>Inventory, Orders &amp; Basic Analytics</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-secondary">
                    <span translate="no" className="material-symbols-outlined text-sm text-outline">block</span>
                    <span>AI Diagnostic Demand restricted</span>
                  </div>
                </div>
              </button>

              {/* Tier 3 Card */}
              <button
                type="button"
                onClick={() => {
                  setSelectedLeftTier(3);
                  setClassification("tier3");
                  setAuthTab("register");
                }}
                className={`w-full text-left p-5 rounded-xl border-2 transition-all flex flex-col gap-3 cursor-pointer ${
                  selectedLeftTier === 3
                    ? "border-primary bg-primary-fixed/20 shadow-md"
                    : "border-outline-variant/30 bg-surface-container-lowest hover:border-primary/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-surface-container-high text-on-surface text-xs font-bold uppercase">
                      Tier 3 / Standard
                    </span>
                    <span className="text-xs font-bold text-on-surface-variant">$29 / mo • 1% Commission</span>
                  </div>
                  <h3 className="text-base font-bold text-on-surface mt-2">
                    Base Placement • Lowest Commission
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Products appear after Tier 2 listings in search and diagnostic results with the lowest platform sell commission rate.
                  </p>
                </div>
                <div className="pt-2.5 border-t border-outline-variant/20 space-y-1">
                  <div className="text-[11px] text-on-surface font-bold uppercase">Basic Dashboard Access</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                    <span translate="no" className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
                    <span>Inventory, Add Product &amp; Orders only</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-secondary">
                    <span translate="no" className="material-symbols-outlined text-sm text-outline">block</span>
                    <span>Analytics &amp; AI Diagnostic Demand restricted</span>
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-high text-on-surface border border-outline-variant/30 font-label-sm">
              <div className="flex items-center gap-2 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Dispatch Network Active</span>
              </div>
              <span className="text-secondary font-mono font-bold">1,420+ Regional Depots</span>
            </div>
          </div>

          {/* Right Column: Auth Card with Sign In / Create Account Tabs (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-surface-container-lowest rounded-2xl shadow-xl p-8 border border-outline-variant/30">
              {/* Tab Selector */}
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-surface-container rounded-xl mb-8">
                <button
                  type="button"
                  onClick={() => { setAuthTab("login"); setErrorMessage(null); }}
                  className={`py-3 rounded-lg font-title-md text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    authTab === "login"
                      ? "bg-surface-container-lowest text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span translate="no" className="material-symbols-outlined text-lg">login</span>
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthTab("register"); setErrorMessage(null); }}
                  className={`py-3 rounded-lg font-title-md text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    authTab === "register"
                      ? "bg-surface-container-lowest text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span translate="no" className="material-symbols-outlined text-lg">person_add</span>
                  Create Seller Account
                </button>
              </div>

              {errorMessage && (
                <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-xl text-sm font-medium flex items-center gap-3">
                  <span translate="no" className="material-symbols-outlined shrink-0">error</span>
                  <span>{errorMessage}</span>
                </div>
              )}

              {authTab === "login" ? (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div className="space-y-1">
                    <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">
                      MERCHANT ACCESS
                    </span>
                    <h2 className="font-headline-md text-xl font-bold text-on-surface">Sign In to Seller Central</h2>
                    <p className="text-sm text-on-surface-variant">Enter your corporate credentials to manage OEM inventory and orders.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1.5 text-on-surface" htmlFor="login-email">
                      Corporate Work Email
                    </label>
                    <div className="relative flex items-center">
                      <span translate="no" className="material-symbols-outlined absolute left-3.5 text-secondary text-lg">mail</span>
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="hodowoudl@gmail.com"
                        className="w-full h-12 pl-11 pr-4 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-on-surface" htmlFor="login-password">
                        Password
                      </label>
                      <a href="#forgot" className="text-xs text-primary font-semibold hover:underline">Forgot password?</a>
                    </div>
                    <div className="relative flex items-center">
                      <span translate="no" className="material-symbols-outlined absolute left-3.5 text-secondary text-lg">lock</span>
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full h-12 pl-11 pr-11 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3.5 text-secondary hover:text-on-surface cursor-pointer"
                      >
                        <span translate="no" className="material-symbols-outlined text-lg">
                          {showLoginPassword ? "visibility_off" : "visibility"}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id="remember"
                      type="checkbox"
                      checked={rememberDevice}
                      onChange={(e) => setRememberDevice(e.target.checked)}
                      className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                    />
                    <label htmlFor="remember" className="text-sm text-on-surface-variant cursor-pointer select-none">
                      Remember this trusted device for 30 days
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isSubmitting ? "Signing in..." : "Sign In to Seller Central"}</span>
                    <span translate="no" className="material-symbols-outlined text-lg">arrow_forward</span>
                  </button>
                </form>
              ) : registrationStep === "verify" ? (
                <form onSubmit={handleVerifyCode} className="space-y-5">
                  <div className="space-y-1">
                    <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">
                      EMAIL VERIFICATION
                    </span>
                    <h2 className="font-headline-md text-xl font-bold text-on-surface">Enter Work Email Code</h2>
                    <p className="text-sm text-on-surface-variant">We sent a 6-digit verification code to <strong>{workEmail}</strong>.</p>
                  </div>

                  {devCode && (
                    <div className="p-3 bg-surface-container-high rounded-xl text-xs font-mono text-primary font-bold">
                      Development OTP Code: {devCode}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold mb-1.5 text-on-surface" htmlFor="verify-code">
                      6-Digit Verification Code
                    </label>
                    <input
                      id="verify-code"
                      type="text"
                      required
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="123456"
                      className="w-full h-14 text-center text-2xl tracking-[0.5em] font-mono bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? "Verifying..." : "Verify & Activate Account"}
                  </button>
                </form>
              ) : registrationStep === "waiting" ? (
                <div className="text-center space-y-4 py-8">
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                    <span translate="no" className="material-symbols-outlined text-3xl">pending_actions</span>
                  </div>
                  <h3 className="text-xl font-bold">Company Pending Verification</h3>
                  <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
                    Your email is verified. Your company registration is currently undergoing partner review. You will receive an email once approved.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthTab("login")}
                    className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-semibold cursor-pointer"
                  >
                    Go to Sign In
                  </button>
                </div>
              ) : registrationStep === "done" ? (
                <div className="text-center space-y-4 py-8">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <span translate="no" className="material-symbols-outlined text-3xl">check_circle</span>
                  </div>
                  <h3 className="text-xl font-bold">Company Verified &amp; Active!</h3>
                  <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
                    Your seller account is fully active and verified. You can now access Seller Central.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setAuthTab("login"); setLoginEmail(workEmail); }}
                    className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-semibold cursor-pointer"
                  >
                    Proceed to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegisterStart} className="space-y-4">
                  <div className="space-y-1 mb-4">
                    <span className="font-label-sm text-xs text-primary font-bold uppercase tracking-wider">
                      TIER {selectedLeftTier} MERCHANT ONBOARDING
                    </span>
                    <h2 className="font-headline-md text-xl font-bold text-on-surface">Create your Seller Central Account</h2>
                    <p className="text-sm text-on-surface-variant">Register your certified parts distribution company or join an existing company account.</p>
                  </div>

                  {/* Company Legal Name with AJAX Search */}
                  <div className="relative" ref={companySearchRef}>
                    <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-company">
                      Company Legal Name
                    </label>
                    <div className="relative flex items-center">
                      <span translate="no" className="material-symbols-outlined absolute left-3.5 text-secondary text-lg">domain</span>
                      <input
                        id="reg-company"
                        type="text"
                        required
                        autoComplete="off"
                        value={companyName}
                        onChange={handleCompanyNameChange}
                        onFocus={() => { if (companyName.trim()) setShowCompanySuggestions(true); }}
                        placeholder="e.g. Bosch Home Appliances Distribution GmbH"
                        className="w-full h-12 pl-11 pr-10 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    {showCompanySuggestions && companyName.trim().length > 0 && (
                      <div className="absolute top-full left-0 w-full mt-1 bg-surface-container-lowest border border-outline-variant/50 rounded-xl shadow-xl z-30 overflow-hidden max-h-60 overflow-y-auto divide-y divide-surface-container">
                        <div className="px-3 py-1.5 bg-surface-container-low text-secondary text-xs font-semibold uppercase">
                          Matching Registered Companies
                        </div>
                        {filteredCompanies.length > 0 ? (
                          filteredCompanies.map((comp) => (
                            <button
                              key={comp.id}
                              type="button"
                              onClick={() => handleSelectCompany(comp)}
                              className="w-full px-4 py-2.5 text-left hover:bg-surface-container transition-colors flex items-center justify-between cursor-pointer"
                            >
                              <div className="flex flex-col">
                                <span className="font-semibold text-on-surface text-sm">{comp.legal_name}</span>
                                <span className="text-xs text-secondary font-mono">VAT: {comp.vat_id}</span>
                              </div>
                              <span className="text-xs px-2 py-0.5 rounded bg-primary-fixed text-primary font-bold uppercase">
                                {comp.classification}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-3 text-sm text-secondary">
                            No registered company found matching &quot;{companyName}&quot;. We will create a new company profile.
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Classification & VAT */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-class">
                        Seller Classification / Partner Tier
                      </label>
                      <select
                        id="reg-class"
                        value={classification}
                        onChange={(e) => setClassification(e.target.value as "tier1" | "tier2" | "tier3")}
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                      >
                        <option value="tier1">Tier 1 Partner</option>
                        <option value="tier2">Tier 2 Partner</option>
                        <option value="tier3">Tier 3 / Standard</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-vat">
                        Tax / VAT Identification Number
                      </label>
                      <input
                        id="reg-vat"
                        type="text"
                        required
                        value={vatId}
                        onChange={(e) => setVatId(e.target.value)}
                        placeholder="e.g. DE283910482"
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {/* LEI */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-sm font-semibold text-on-surface" htmlFor="reg-lei">
                        LEI (optional)
                      </label>
                      <span className="text-xs text-secondary">Speeds up GLEIF verification</span>
                    </div>
                    <input
                      id="reg-lei"
                      type="text"
                      value={lei}
                      onChange={(e) => setLei(e.target.value)}
                      placeholder="e.g. 529900T8BM49AURSDO55"
                      className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  {/* Contact Name & Email */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-contact">
                        Authorized Representative / Admin Name
                      </label>
                      <input
                        id="reg-contact"
                        type="text"
                        required
                        value={representativeName}
                        onChange={(e) => setRepresentativeName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-email">
                        Business Work Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={workEmail}
                        onChange={(e) => setWorkEmail(e.target.value)}
                        placeholder="hodowoudl@gmail.com"
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {/* Phone & Warehouse */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-phone">
                        Phone Number
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +49 89 4590 2810"
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-warehouse">
                        Warehouse Dispatch Location
                      </label>
                      <input
                        id="reg-warehouse"
                        type="text"
                        required
                        value={warehouse}
                        onChange={(e) => setWarehouse(e.target.value)}
                        placeholder="e.g. Munich Central Depot #1 (Postal Code 81739)"
                        className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="reg-password">
                      Create Secure Password (Min 6 chars)
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="reg-password"
                        type={showRegPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full h-12 pl-3 pr-11 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-3.5 text-secondary hover:text-on-surface cursor-pointer"
                      >
                        <span translate="no" className="material-symbols-outlined text-lg">
                          {showRegPassword ? "visibility_off" : "visibility"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Terms Checkbox */}
                  <div className="flex items-start gap-2.5 p-3 bg-surface-container-low rounded-xl border border-outline-variant/20">
                    <input
                      id="terms"
                      type="checkbox"
                      required
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                    />
                    <label htmlFor="terms" className="text-xs text-on-surface cursor-pointer select-none">
                      I confirm authorization to distribute certified OEM inventory under the Howdowo Partner Agreement.
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isSubmitting ? "Processing Registration..." : "Submit Registration for Verification"}</span>
                    <span translate="no" className="material-symbols-outlined text-lg">arrow_forward</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer (without System Status button) */}
      <footer className="w-full bg-surface-container-lowest/90 py-6 border-t border-outline-variant/30 text-center text-sm text-on-surface-variant">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; 2025 Howdowo Inc. Enterprise Seller Portal. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <Link href="/seller/privacy" className="hover:text-on-surface transition-colors cursor-pointer">Privacy Policy</Link>
            <Link href="/seller/terms" className="hover:text-on-surface transition-colors cursor-pointer">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function SellerLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface flex items-center justify-center font-title-md text-primary">Loading Seller Portal...</div>}>
      <SellerLoginPageContent />
    </Suspense>
  );
}
