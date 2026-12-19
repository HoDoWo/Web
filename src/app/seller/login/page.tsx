"use client";

import React, { useState, useEffect, useRef } from "react";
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
  classification: "oem" | "depot" | "refurb" | "aftermarket";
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

export default function SellerLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "register" ? "register" : "login";

  const lang = useCookieLanguage();
  const tl = (key: string) => tLogin(lang, key);

  // Auth tab state
  const [authTab, setAuthTab] = useState<"login" | "register">(initialTab);

  // Registered companies fetched from backend
  const [companies, setCompanies] = useState<Company[]>([]);

  // Register Form State
  const [companyName, setCompanyName] = useState<string>("");
  const [linkedCompany, setLinkedCompany] = useState<Company | null>(null);
  const [classification, setClassification] = useState<"oem" | "depot" | "refurb" | "aftermarket">("oem");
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

  // UI feedback and controls
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Registration verification step flow
  type RegistrationStep = "form" | "verify" | "waiting" | "done";
  const [registrationStep, setRegistrationStep] = useState<RegistrationStep>("form");
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [devCode, setDevCode] = useState<string | null>(null);

  // Load companies on mount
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
      setErrorMessage("Please agree to the Terms of Service.");
      return;
    }
    setIsSubmitting(true);

    try {
      const payload = {
        company_id: linkedCompany ? linkedCompany.id : null,
        company_name: companyName.trim(),
        classification,
        vat_id: vatId.trim(),
        lei: lei.trim(),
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
      <header className="h-20 bg-surface-container-lowest border-b border-outline-variant/30 flex items-center justify-between px-6 lg:px-12">
        <Link href="/seller" className="flex items-center gap-3">
          <BrandMark className="h-8 w-8" />
          <span className="font-title-md text-title-md text-primary font-bold">Howdowo Seller Portal</span>
        </Link>
        <LanguageSwitcher />
      </header>

      <main className="max-w-xl mx-auto w-full px-6 py-12 flex-grow flex flex-col justify-center">
        <div className="bg-surface-container-lowest p-8 rounded-xl border border-outline-variant/30 shadow-md">
          {registrationStep === "form" && (
            <>
              {/* Tab Selector */}
              <div className="flex border-b border-outline-variant/30 mb-6">
                <button
                  className={`flex-1 py-3 font-title-md text-center border-b-2 transition-colors ${
                    authTab === "login"
                      ? "border-primary text-primary font-bold"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
                  onClick={() => setAuthTab("login")}
                >
                  Sign In
                </button>
                <button
                  className={`flex-1 py-3 font-title-md text-center border-b-2 transition-colors ${
                    authTab === "register"
                      ? "border-primary text-primary font-bold"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
                  onClick={() => setAuthTab("register")}
                >
                  Register Company
                </button>
              </div>

              {errorMessage && (
                <div className="mb-4 p-3 bg-error-container text-on-error-container rounded-lg text-sm">
                  {errorMessage}
                </div>
              )}

              {authTab === "login" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1">Corporate Email</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="e.g. marcus.vance@bsh-distribution.de"
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Password</label>
                    <input
                      type={showLoginPassword ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-primary text-on-primary rounded-lg font-semibold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50"
                  >
                    {isSubmitting ? "Signing in..." : "Sign In to Seller Central"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterStart} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1">Company Legal Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Bosch Home Appliances Distribution GmbH"
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Company Classification</label>
                    <select
                      value={classification}
                      onChange={(e) => setClassification(e.target.value as any)}
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="oem">OEM Manufacturer &amp; Tier 1 Supplier</option>
                      <option value="depot">Independent Repair Depot (Large Scale)</option>
                      <option value="refurb">Authorized Refurbisher (Certified Grade-A)</option>
                      <option value="aftermarket">Aftermarket Precision Fabricator</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1">VAT / Tax ID</label>
                      <input
                        type="text"
                        required
                        value={vatId}
                        onChange={(e) => setVatId(e.target.value)}
                        placeholder="DE283910482"
                        className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-1">GLEIF LEI (Optional)</label>
                      <input
                        type="text"
                        value={lei}
                        onChange={(e) => setLei(e.target.value)}
                        placeholder="52990012345678901234"
                        className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Warehouse / Logistics Hub Location</label>
                    <input
                      type="text"
                      required
                      value={warehouse}
                      onChange={(e) => setWarehouse(e.target.value)}
                      placeholder="e.g. Munich Central Depot #1 (Postal Code 81739)"
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1">Representative Name</label>
                      <input
                        type="text"
                        required
                        value={representativeName}
                        onChange={(e) => setRepresentativeName(e.target.value)}
                        placeholder="Marcus Vance"
                        className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-1">Corporate Email</label>
                      <input
                        type="email"
                        required
                        value={workEmail}
                        onChange={(e) => setWorkEmail(e.target.value)}
                        placeholder="marcus@bsh-distribution.de"
                        className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full px-4 py-2 bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <label htmlFor="terms" className="text-sm text-on-surface-variant">
                      I agree to the Howdowo Seller Terms of Service and Partner Verification Agreement.
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-primary text-on-primary rounded-lg font-semibold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50"
                  >
                    {isSubmitting ? "Starting Registration..." : "Register Company & Start Verification"}
                  </button>
                </form>
              )}
            </>
          )}

          {registrationStep === "verify" && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <h2 className="text-2xl font-bold">Verify Your Work Email</h2>
              <p className="text-sm text-on-surface-variant">
                We sent a 6-digit verification code to <strong>{workEmail}</strong>.
              </p>
              {devCode && (
                <div className="p-3 bg-surface-container-high rounded-lg text-xs font-mono text-primary font-bold">
                  Dev OTP Code: {devCode}
                </div>
              )}
              {errorMessage && (
                <div className="p-3 bg-error-container text-on-error-container rounded-lg text-sm">
                  {errorMessage}
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold mb-1">6-Digit Code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-4 py-3 text-center text-2xl tracking-widest font-mono bg-surface-container rounded-lg border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-primary text-on-primary rounded-lg font-semibold hover:bg-primary-container transition-colors shadow-sm"
              >
                {isSubmitting ? "Verifying..." : "Verify Code"}
              </button>
            </form>
          )}

          {registrationStep === "waiting" && (
            <div className="text-center space-y-4 py-4">
              <span className="material-symbols-outlined text-5xl text-amber-500">pending_actions</span>
              <h2 className="text-2xl font-bold">Company Pending Verification</h2>
              <p className="text-sm text-on-surface-variant">
                Your email is verified. Your company registration is currently undergoing partner review. You will receive an email once approved.
              </p>
              <Link
                href="/seller"
                className="inline-block px-6 py-2.5 bg-primary text-on-primary rounded-lg font-semibold"
              >
                Back to Seller Portal
              </Link>
            </div>
          )}

          {registrationStep === "done" && (
            <div className="text-center space-y-4 py-4">
              <span className="material-symbols-outlined text-5xl text-emerald-500">check_circle</span>
              <h2 className="text-2xl font-bold">Company Verified!</h2>
              <p className="text-sm text-on-surface-variant">
                Your company registration is active. You can now sign in to Seller Central.
              </p>
              <button
                onClick={() => {
                  setRegistrationStep("form");
                  setAuthTab("login");
                }}
                className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-semibold"
              >
                Proceed to Sign In
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
