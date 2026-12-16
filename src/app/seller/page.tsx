"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "../_components/BrandMark";
import { LanguageSwitcher, useCookieLanguage } from "../_components/LanguageSwitcher";
import { tLogin } from "../_lib/seller-login-i18n";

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

export default function SellerPortalPage() {
  const router = useRouter();
  const lang = useCookieLanguage();
  const tl = (key: string) => tLogin(lang, key);

  // Auth tab state
  const [authTab, setAuthTab] = useState<"login" | "register">("register");

  // Registered companies fetched from backend
  const [companies, setCompanies] = useState<Company[]>([]);

  // Register Form State (clean empty initial values)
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
  const [rememberDevice, setRememberDevice] = useState<boolean>(true);

  // UI feedback and controls
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Email verification / company verification flow
  type RegistrationStep = "form" | "verify" | "waiting" | "done";
  type VerificationInfo = {
    status: string;
    message: string;
    companyId?: string | null;
    domain?: string;
    gleif?: {
      found?: boolean | null;
      message?: string;
      match?: {
        lei?: string;
        legal_name?: string;
        country?: string;
      } | null;
    };
  };
  const [registrationStep, setRegistrationStep] = useState<RegistrationStep>("form");
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [verificationInfo, setVerificationInfo] = useState<VerificationInfo | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  // Load companies from backend on mount
  useEffect(() => {
    let active = true;
    fetch("/api/sellers/companies")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.companies)) {
          setCompanies(data.companies);
        }
      })
      .catch(() => {
        // Backend might be offline; ignore silently until submit
      });
    return () => {
      active = false;
    };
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

    if (linkedCompany && value.toLowerCase() !== linkedCompany.legal_name.toLowerCase()) {
      setLinkedCompany(null);
    }
  };

  // Submit Registration to real backend: step 1 asks for the email code.
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/sellers/register/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_id: linkedCompany?.id || null,
          company_name: companyName.trim(),
          classification,
          vat_id: vatId.trim(),
          lei: lei.trim() || null,
          warehouse_location: warehouse.trim(),
          phone: phone.trim(),
          contact_name: representativeName.trim(),
          email: workEmail.trim(),
          password: regPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, tl("errRegisterFailed")));
        setIsSubmitting(false);
        return;
      }

      setRegistrationId(data.registration_id);
      setDevCode(data.dev_code || null);
      setEmailConfigured(
        typeof data.email_configured === "boolean" ? data.email_configured : null
      );
      setResendNotice(null);
      setVerificationInfo({
        status: "pending_email",
        message: data.message || tl("errCodeSent"),
        companyId: data.company_id,
        domain: data.domain,
      });
      setVerificationCode("");
      setRegistrationStep("verify");
    } catch {
      setErrorMessage(tl("errBackendRunning"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: consume the emailed code and check the company in GLEIF.
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registrationId) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/sellers/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registration_id: registrationId,
          code: verificationCode.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, tl("errCodeIncorrect")));
        return;
      }

      const info = data.verification || {};
      setVerificationInfo({
        status: data.status,
        message: info.message || tl("errEmailVerified"),
        companyId: info.company_id || data.company?.id,
        domain: info.domain,
        gleif: info.gleif,
      });
      if (data.status === "active") {
        setRegistrationStep("done");
      } else {
        setRegistrationStep("waiting");
      }
    } catch {
      setErrorMessage(tl("errBackendRetry"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ask the backend to rotate and resend the email code.
  const handleResendCode = async () => {
    if (!registrationId) return;
    setErrorMessage(null);
    setIsResending(true);
    try {
      const response = await fetch("/api/sellers/register/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: registrationId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, tl("errResendFailed")));
        return;
      }
      setDevCode(data.dev_code || null);
      setEmailConfigured(
        typeof data.email_configured === "boolean" ? data.email_configured : null
      );
      setResendNotice(data.message || tl("errCodeResent"));
      setVerificationCode("");
    } catch {
      setErrorMessage(tl("errBackendRetry"));
    } finally {
      setIsResending(false);
    }
  };

  const resetRegistration = () => {
    setRegistrationStep("form");
    setRegistrationId(null);
    setVerificationCode("");
    setDevCode(null);
    setEmailConfigured(null);
    setIsResending(false);
    setResendNotice(null);
    setVerificationInfo(null);
    setErrorMessage(null);
  };

  const resumeVerification = async (email: string, password: string) => {
    try {
      const response = await fetch("/api/sellers/register/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, tl("errResumeFailed")));
        return;
      }
      const info = data.verification || {};
      setWorkEmail(email);
      setAuthTab("register");
      setVerificationInfo({
        status: data.status,
        message: info.message || tl("errStillPending"),
        companyId: info.company_id,
        domain: info.domain,
        gleif: info.gleif,
      });
      setRegistrationStep(data.status === "active" ? "done" : "waiting");
    } catch {
      setErrorMessage(tl("errBackendRetry"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Login to real backend
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/sellers/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const detail = data?.detail;
        const pendingStatus =
          detail && typeof detail === "object" && "status" in detail
            ? (detail as { status?: unknown }).status
            : undefined;
        if (
          response.status === 403 &&
          typeof pendingStatus === "string" &&
          pendingStatus.startsWith("pending")
        ) {
          await resumeVerification(loginEmail.trim(), loginPassword);
          return;
        }
        setErrorMessage(detailMessage(data, tl("errInvalidLogin")));
        setIsSubmitting(false);
        return;
      }

      localStorage.setItem(
        "hodowo_seller_session",
        JSON.stringify({
          seller: data.seller,
          company: data.company,
          token: data.token,
        })
      );

      router.push("/seller/dashboard");
    } catch {
      setErrorMessage(tl("errBackendRunning"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body-md">
      {/* Global Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(15,23,42,0.04)] border-b border-outline-variant/30">
        <div className="h-16 max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop flex items-center justify-between">
          <div className="flex items-center gap-space-md">
            <Link href="/" className="flex items-center gap-space-sm group">
              <BrandMark className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="font-title-md text-title-md tracking-tight text-on-surface leading-none">
                  Howdowo
                </span>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest mt-0.5 font-bold">
                  {tl("sellerCentral")}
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
              <span className="hidden sm:inline">{tl("backToMarketplace")}</span>
            </Link>
            <a
              href="#help"
              className="font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors px-space-sm py-1.5 rounded-lg hover:bg-surface-container-low"
            >
              {tl("helpSupport")}
            </a>
            <div className="h-5 w-px bg-outline-variant/40 ml-space-xs hidden sm:block" />
            <LanguageSwitcher />
            <span className="inline-flex items-center gap-1 text-primary bg-primary-fixed px-2.5 py-1 rounded-full text-label-sm font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-sm">verified</span>
              <span>{tl("oemVerified")}</span>
            </span>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full pt-16 flex-1 flex flex-col justify-center items-center bg-surface relative">
        <div className="relative w-full max-w-7xl mx-auto px-margin md:px-margin-tablet lg:px-margin-desktop py-space-xl lg:py-space-xl flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg lg:gap-space-xl items-start">
            {/* Left Column: Simplified & Summarized Informative Text (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-space-md order-2 lg:order-1 pt-space-xs">
              <div className="flex flex-col gap-space-xs">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-sm font-bold uppercase tracking-wider self-start">
                  <span className="material-symbols-outlined text-sm">verified_user</span>
                  <span>{tl("merchantOnboarding")}</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface font-extrabold tracking-tight">
                  Howdowo Seller Central
                </h1>
                <p className="font-body-md text-secondary leading-relaxed">
                  {tl("heroText")}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                  <span className="material-symbols-outlined text-primary text-xl">hub</span>
                  <div className="flex flex-col">
                    <span className="font-label-md font-bold text-on-surface">{tl("feat1Title")}</span>
                    <span className="font-body-sm text-secondary">{tl("feat1Text")}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                  <span className="material-symbols-outlined text-primary text-xl">corporate_fare</span>
                  <div className="flex flex-col">
                    <span className="font-label-md font-bold text-on-surface">{tl("feat2Title")}</span>
                    <span className="font-body-sm text-secondary">{tl("feat2Text")}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                  <span className="material-symbols-outlined text-primary text-xl">verified</span>
                  <div className="flex flex-col">
                    <span className="font-label-md font-bold text-on-surface">{tl("feat3Title")}</span>
                    <span className="font-body-sm text-secondary">{tl("feat3Text")}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant/30 font-label-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{tl("networkActive")}</span>
                </div>
                <span className="text-secondary font-mono">{tl("depots")}</span>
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
                    onClick={() => {
                      setAuthTab("login");
                      setErrorMessage(null);
                    }}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-base">login</span>
                    <span>{tl("signInTab")}</span>
                  </button>
                  <button
                    className={`flex-1 py-2.5 px-space-md rounded-lg font-label-lg text-label-lg transition-all duration-200 text-center flex items-center justify-center gap-space-xs ${
                      authTab === "register"
                        ? "bg-surface-container-lowest text-on-surface shadow-sm font-bold"
                        : "text-secondary hover:text-on-surface"
                    }`}
                    id="tab-register"
                    onClick={() => {
                      setAuthTab("register");
                      setErrorMessage(null);
                    }}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-base">domain_add</span>
                    <span>{tl("createAccountTab")}</span>
                  </button>
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-lg bg-error-container text-on-error-container font-label-md flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg">error</span>
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* VIEW: SIGN IN */}
                {authTab === "login" && (
                  <div className="flex flex-col gap-space-lg" id="view-login">
                    <div className="flex flex-col gap-space-xs">
                      <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                        {tl("loginTitle")}
                      </h2>
                      <p className="font-body-md text-body-md text-secondary">
                        {tl("loginText")}
                      </p>
                    </div>

                    <form className="flex flex-col gap-space-md" onSubmit={handleLogin}>
                      <div className="flex flex-col gap-1.5">
                        <label
                          className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                          htmlFor="signin-email"
                        >
                          <span>{tl("businessEmail")}</span>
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

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold"
                            htmlFor="signin-password"
                          >
                            {tl("password")}
                          </label>
                          <a
                            className="font-label-md text-label-md text-primary font-semibold hover:underline"
                            href="#forgot-password"
                          >
                            {tl("forgotPassword")}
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
                            aria-label={tl("togglePassword")}
                          >
                            <span className="material-symbols-outlined text-lg">
                              {showLoginPassword ? "visibility_off" : "visibility"}
                            </span>
                          </button>
                        </div>
                      </div>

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
                          {tl("rememberDevice")}
                        </label>
                      </div>

                      <button
                        className="w-full h-12 mt-space-sm rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-space-sm disabled:opacity-60"
                        type="submit"
                        disabled={isSubmitting}
                      >
                        <span>{isSubmitting ? tl("signingIn") : tl("signInCta")}</span>
                        <span className="material-symbols-outlined text-lg">arrow_forward</span>
                      </button>
                    </form>

                    <div className="flex items-center justify-center gap-space-xs text-secondary font-body-sm text-body-sm">
                      <span>{tl("needEnterprise")}</span>
                      <button
                        className="text-primary font-label-md text-label-md font-bold hover:underline"
                        onClick={() => {
                          setAuthTab("register");
                          setErrorMessage(null);
                        }}
                        type="button"
                      >
                        {tl("createSellerAccountLink")}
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
                        <span>{tl("tierOnboarding")}</span>
                      </div>
                      <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                        {tl("registerTitle")}
                      </h2>
                      <p className="font-body-md text-body-md text-secondary">
                        {tl("registerText")}
                      </p>
                    </div>

                    {registrationStep !== "form" && verificationInfo ? (
                      <div className="flex flex-col gap-space-md">
                        <div className="flex flex-col gap-space-xs">
                          <div className="flex items-center gap-space-xs text-primary-container font-label-sm text-label-sm font-bold uppercase tracking-wider">
                            <span className="material-symbols-outlined text-base">
                              {registrationStep === "done" ? "task_alt" : "mark_email_read"}
                            </span>
                            <span>
                              {registrationStep === "verify"
                                ? tl("verifyEyebrow")
                                : tl("verificationInProgress")}
                            </span>
                          </div>
                          <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                            {registrationStep === "verify"
                              ? tl("enterCodeTitle")
                              : registrationStep === "done"
                                ? tl("verifiedTitle")
                                : tl("waitingTitle")}
                          </h2>
                          <p className="font-body-md text-body-md text-secondary">
                            {verificationInfo.message}
                          </p>
                        </div>

                        {registrationStep === "verify" && (
                          <form className="flex flex-col gap-space-md" onSubmit={handleVerifyCode}>
                            <div className="flex flex-col gap-1.5">
                              <label
                                className="font-label-md text-label-md text-on-surface font-semibold"
                                htmlFor="reg-code"
                              >
                                {tl("codeLabel").replace("{email}", workEmail)}
                              </label>
                              <div className="relative flex items-center">
                                <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                                  password
                                </span>
                                <input
                                  className="w-full h-12 pl-11 pr-space-md rounded-lg border border-outline-variant/60 bg-surface-container-lowest shadow-sm text-on-surface font-body-md text-body-md tracking-[0.4em] placeholder:tracking-normal placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
                                  id="reg-code"
                                  required
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  maxLength={10}
                                  value={verificationCode}
                                  onChange={(e) => setVerificationCode(e.target.value)}
                                  placeholder="123456"
                                />
                              </div>
                              {devCode && (
                                <p className="font-body-sm text-body-sm text-secondary">
                                  {tl("devCodeLabel")}{" "}
                                  <span className="font-mono font-bold text-on-surface">{devCode}</span>
                                </p>
                              )}
                              {emailConfigured === false && !devCode && (
                                <p className="font-body-sm text-body-sm text-amber-700">
                                  {tl("emailNotConfiguredA")}
                                  <span className="font-mono"> RESEND_API_KEY </span>
                                  {tl("emailNotConfiguredOr")}
                                  <span className="font-mono"> SMTP_HOST</span>.
                                </p>
                              )}
                              {resendNotice && (
                                <p className="font-body-sm text-body-sm text-secondary">
                                  {resendNotice}
                                </p>
                              )}
                            </div>

                            <button
                              className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md transition-all flex items-center justify-center gap-space-sm disabled:opacity-60"
                              type="submit"
                              disabled={isSubmitting}
                            >
                              <span>{isSubmitting ? tl("checkingCode") : tl("verifyEmail")}</span>
                              <span className="material-symbols-outlined text-lg">arrow_forward</span>
                            </button>
                            <div className="flex items-center justify-between gap-space-sm">
                              <button
                                className="text-primary font-label-md text-label-md font-semibold hover:underline disabled:opacity-60"
                                type="button"
                                onClick={handleResendCode}
                                disabled={isResending || isSubmitting}
                              >
                                {isResending ? tl("sending") : tl("resendCode")}
                              </button>
                              <button
                                className="text-secondary font-label-md text-label-md font-semibold hover:text-on-surface"
                                type="button"
                                onClick={resetRegistration}
                              >
                                {tl("startOver")}
                              </button>
                            </div>
                          </form>
                        )}

                        {registrationStep === "waiting" && (
                          <div className="flex flex-col gap-space-md">
                            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low p-space-md flex items-start gap-space-sm">
                              <span className="material-symbols-outlined text-primary">hourglass_top</span>
                              <p className="font-body-sm text-body-sm text-secondary">
                                {verificationInfo.status === "pending_admin_approval"
                                  ? tl("waitingAdmin")
                                  : verificationInfo.gleif?.found === false
                                    ? tl("waitingGleif")
                                    : tl("waitingPartner")}
                              </p>
                            </div>
                            <button
                              className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md transition-all flex items-center justify-center gap-space-sm"
                              type="button"
                              onClick={() => {
                                setAuthTab("login");
                                setErrorMessage(null);
                              }}
                            >
                              <span>{tl("goSignIn")}</span>
                              <span className="material-symbols-outlined text-lg">login</span>
                            </button>
                          </div>
                        )}

                        {registrationStep === "done" && (
                          <button
                            className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md transition-all flex items-center justify-center gap-space-sm"
                            type="button"
                            onClick={() => {
                              setAuthTab("login");
                              setLoginEmail(workEmail);
                              setErrorMessage(null);
                            }}
                          >
                            <span>{tl("signInCta")}</span>
                            <span className="material-symbols-outlined text-lg">login</span>
                          </button>
                        )}
                      </div>
                    ) : (
                    <form className="flex flex-col gap-space-md" onSubmit={handleRegister}>
                      {/* Company Legal Name with AJAX live search / autocomplete */}
                      <div className="flex flex-col gap-1.5 relative" ref={companySearchRef}>
                        <label
                          className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                          htmlFor="reg-company"
                        >
                          <span>{tl("companyLegalName")}</span>
                          {linkedCompany ? (
                            <span className="font-label-sm text-primary font-bold bg-primary-fixed px-2 py-0.5 rounded flex items-center gap-1">
                              <span className="material-symbols-outlined text-xs">check</span>
                              {tl("verifiedLinked")}
                            </span>
                          ) : (
                            <span className="font-body-sm text-body-sm text-secondary">
                              {tl("typeToFind")}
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
                                setLei("");
                                setWarehouse("");
                                setPhone("");
                              }}
                              title={tl("clearCompanyTitle")}
                              className="absolute right-3 text-secondary hover:text-on-surface p-1"
                            >
                              <span className="material-symbols-outlined text-sm">close</span>
                            </button>
                          )}
                        </div>

                        {showCompanySuggestions && companyName.trim().length > 0 && (
                          <div className="absolute top-[100%] left-0 w-full mt-1 bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-xl z-30 overflow-hidden max-h-60 overflow-y-auto divide-y divide-surface-container">
                            <div className="px-3 py-1.5 bg-surface-container-low text-secondary font-label-sm uppercase font-semibold">
                              {tl("registryHeader")}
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
                                {tl("noMatchingCompany").replace("{name}", companyName)}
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
                              <span>{tl("createNewCompany").replace("{name}", companyName)}</span>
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
                            {tl("classificationLabel")}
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
                              <option value="oem">{tl("optOem")}</option>
                              <option value="depot">{tl("optDepot")}</option>
                              <option value="refurb">{tl("optRefurb")}</option>
                              <option value="aftermarket">{tl("optAftermarket")}</option>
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
                            <span>{tl("vatLabel")}</span>
                            {linkedCompany && (
                              <span className="font-label-sm text-primary font-bold">{tl("autofilled")}</span>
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

                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold flex items-center justify-between"
                            htmlFor="reg-lei"
                          >
                            <span>{tl("leiLabel")}</span>
                            <span className="font-body-sm text-body-sm text-secondary">
                              {tl("leiHint")}
                            </span>
                          </label>
                          <div className="relative flex items-center">
                            <span className="material-symbols-outlined absolute left-3.5 text-secondary text-lg pointer-events-none">
                              fingerprint
                            </span>
                            <input
                              className="w-full h-12 pl-11 pr-space-md rounded-lg border border-outline-variant/60 shadow-sm text-on-surface font-body-md text-body-md placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-container transition-all bg-surface-container-lowest"
                              id="reg-lei"
                              type="text"
                              value={lei}
                              onChange={(e) => setLei(e.target.value)}
                              placeholder="e.g. 529900T8BM49AURSDO55"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                        <div className="flex flex-col gap-1.5">
                          <label
                            className="font-label-md text-label-md text-on-surface font-semibold"
                            htmlFor="reg-contact"
                          >
                            {tl("representativeLabel")}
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
                            Minimum 6 characters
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
                            minLength={6}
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

                      <button
                        className="w-full h-12 mt-space-xs rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-space-sm disabled:opacity-60"
                        type="submit"
                        disabled={isSubmitting}
                      >
                        <span>{isSubmitting ? "Processing Registration..." : "Submit Registration for Verification"}</span>
                        <span className="material-symbols-outlined text-lg">arrow_forward</span>
                      </button>
                    </form>
                    )}

                    <div className="flex items-center justify-center gap-space-xs text-secondary font-body-sm text-body-sm">
                      <span>Already registered as an authorized merchant?</span>
                      <button
                        className="text-primary font-label-md text-label-md font-bold hover:underline"
                        onClick={() => {
                          setAuthTab("login");
                          setErrorMessage(null);
                        }}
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
