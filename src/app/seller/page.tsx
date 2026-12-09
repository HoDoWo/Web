"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "../_components/BrandMark";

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

  // Auth tab state
  const [authTab, setAuthTab] = useState<"login" | "register">("register");

  // Registered companies fetched from backend
  const [companies, setCompanies] = useState<Company[]>([]);

  // Register Form State (clean empty initial values)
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
  type RegistrationStep = "form" | "verify" | "dns" | "waiting" | "done";
  type VerificationInfo = {
    status: string;
    message: string;
    companyId?: string | null;
    domain?: string;
    recordName?: string;
    recordValue?: string;
    token?: string;
  };
  const [registrationStep, setRegistrationStep] = useState<RegistrationStep>("form");
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState<string>("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [verificationInfo, setVerificationInfo] = useState<VerificationInfo | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [reviewRequestOpen, setReviewRequestOpen] = useState<boolean>(false);
  const [reviewReason, setReviewReason] = useState<string>("");
  const [isRequestingReview, setIsRequestingReview] = useState<boolean>(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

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
          warehouse_location: warehouse.trim(),
          phone: phone.trim(),
          contact_name: representativeName.trim(),
          email: workEmail.trim(),
          password: regPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, "Registration failed. Please check your inputs."));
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
        message: data.message || "Enter the verification code sent to your work email.",
        companyId: data.company_id,
        domain: data.domain,
      });
      setVerificationCode("");
      setRegistrationStep("verify");
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please verify the backend is running.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: consume the emailed code and branch into DNS or admin approval.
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
        setErrorMessage(detailMessage(data, "The verification code is incorrect."));
        return;
      }

      const info = data.verification || {};
      setVerificationInfo({
        status: data.status,
        message: info.message || "Your email is verified.",
        companyId: info.company_id || data.company?.id,
        domain: info.domain,
        recordName: info.record_name,
        recordValue: info.record_value,
        token: info.token,
      });
      if (data.status === "pending_domain" && info.record_name) {
        setRegistrationStep("dns");
      } else if (data.status === "active") {
        setRegistrationStep("done");
      } else {
        setRegistrationStep("waiting");
      }
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please try again.");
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
        setErrorMessage(detailMessage(data, "Could not resend the verification code."));
        return;
      }
      setDevCode(data.dev_code || null);
      setEmailConfigured(
        typeof data.email_configured === "boolean" ? data.email_configured : null
      );
      setResendNotice(data.message || "A new verification code was sent.");
      setVerificationCode("");
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  // Step 3: check the DNS TXT record and activate the company when it matches.
  const handleCheckDomain = async () => {
    if (!verificationInfo?.companyId || !verificationInfo.token) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/sellers/companies/${encodeURIComponent(verificationInfo.companyId)}/domain/check`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domain: verificationInfo.domain,
            token: verificationInfo.token,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, "The DNS record was not found yet."));
        return;
      }

      const activated = Array.isArray(data.activated_sellers) && data.activated_sellers.length > 0;
      if (data.company?.status === "verified" && activated) {
        setVerificationInfo((current) => ({
          ...(current as VerificationInfo),
          status: "active",
          message: "Domain verified. Your company account is active — sign in to continue.",
        }));
        setRegistrationStep("done");
      } else {
        setVerificationInfo((current) => ({
          ...(current as VerificationInfo),
          status: "pending_review",
          message:
            "Your domain is verified, but the company needs a manual review before activation. We will email you when it is ready.",
        }));
        setRegistrationStep("waiting");
      }
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReview = async () => {
    if (!verificationInfo?.companyId || !verificationInfo.token) return;
    setErrorMessage(null);
    setReviewNotice(null);
    if (reviewReason.trim().length < 10) {
      setErrorMessage(
        "Tell us why you cannot publish the DNS record (at least 10 characters)."
      );
      return;
    }
    setIsRequestingReview(true);
    try {
      const response = await fetch(
        `/api/sellers/companies/${encodeURIComponent(verificationInfo.companyId)}/review-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domain: verificationInfo.domain,
            token: verificationInfo.token,
            reason: reviewReason.trim(),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(detailMessage(data, "Could not submit the review request."));
        return;
      }
      setReviewNotice(data.message || "Your company is now in manual review.");
      setVerificationInfo((current) => ({
        ...(current as VerificationInfo),
        status: "pending_review",
        message:
          data.message ||
          "Your company is now in manual review. Our partner team will check the legal details and activate the account.",
      }));
      setReviewRequestOpen(false);
      setRegistrationStep("waiting");
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please try again.");
    } finally {
      setIsRequestingReview(false);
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
    setReviewRequestOpen(false);
    setReviewReason("");
    setReviewNotice(null);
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
        setErrorMessage(detailMessage(data, "Could not resume verification."));
        return;
      }
      const info = data.verification || {};
      setWorkEmail(email);
      setAuthTab("register");
      setVerificationInfo({
        status: data.status,
        message: info.message || "Your account is still pending verification.",
        companyId: info.company_id,
        domain: info.domain,
        recordName: info.record_name,
        recordValue: info.record_value,
        token: info.token,
      });
      setRegistrationStep(
        data.status === "pending_domain" && info.record_name ? "dns" : "waiting"
      );
    } catch {
      setErrorMessage("Unable to connect to the backend server. Please try again.");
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
        setErrorMessage(detailMessage(data, "Invalid business email or password."));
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
      setErrorMessage("Unable to connect to the backend server. Please verify the backend is running.");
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
            <span className="inline-flex items-center gap-1 text-primary bg-primary-fixed px-2.5 py-1 rounded-full text-label-sm font-bold uppercase tracking-wider">
              <span className="material-symbols-outlined text-sm">verified</span>
              <span>OEM Verified</span>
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
                  <span>Merchant Onboarding</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface font-extrabold tracking-tight">
                  Howdowo Seller Central
                </h1>
                <p className="font-body-md text-secondary leading-relaxed">
                  Connect your warehouse dispatch hubs and certified parts catalog directly to real-time appliance repair diagnostics.
                </p>
              </div>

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
                    onClick={() => {
                      setAuthTab("login");
                      setErrorMessage(null);
                    }}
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
                    onClick={() => {
                      setAuthTab("register");
                      setErrorMessage(null);
                    }}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-base">domain_add</span>
                    <span>Create Seller Account</span>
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
                        Sign in to Seller Central
                      </h2>
                      <p className="font-body-md text-body-md text-secondary">
                        Access catalog dispatch, telemetry logs, and repair order feeds.
                      </p>
                    </div>

                    <form className="flex flex-col gap-space-md" onSubmit={handleLogin}>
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

                      <button
                        className="w-full h-12 mt-space-sm rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-space-sm disabled:opacity-60"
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
                        onClick={() => {
                          setAuthTab("register");
                          setErrorMessage(null);
                        }}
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

                    {registrationStep !== "form" && verificationInfo ? (
                      <div className="flex flex-col gap-space-md">
                        <div className="flex flex-col gap-space-xs">
                          <div className="flex items-center gap-space-xs text-primary-container font-label-sm text-label-sm font-bold uppercase tracking-wider">
                            <span className="material-symbols-outlined text-base">
                              {registrationStep === "done" ? "task_alt" : "mark_email_read"}
                            </span>
                            <span>
                              {registrationStep === "verify"
                                ? "Verify your work email"
                                : registrationStep === "dns"
                                  ? "Verify company domain"
                                  : "Verification in progress"}
                            </span>
                          </div>
                          <h2 className="font-headline-md text-headline-md text-on-surface font-bold">
                            {registrationStep === "verify"
                              ? "Enter the 6-digit code"
                              : registrationStep === "dns"
                                ? "Publish one DNS TXT record"
                                : registrationStep === "done"
                                  ? "You are verified"
                                  : "Waiting for verification"}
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
                                Verification code sent to {workEmail}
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
                                  Development code:{" "}
                                  <span className="font-mono font-bold text-on-surface">{devCode}</span>
                                </p>
                              )}
                              {emailConfigured === false && !devCode && (
                                <p className="font-body-sm text-body-sm text-amber-700">
                                  This server has no email transport configured, so the code
                                  cannot be delivered. Ask an administrator to set
                                  <span className="font-mono"> RESEND_API_KEY </span>
                                  or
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
                              <span>{isSubmitting ? "Checking code..." : "Verify email"}</span>
                              <span className="material-symbols-outlined text-lg">arrow_forward</span>
                            </button>
                            <div className="flex items-center justify-between gap-space-sm">
                              <button
                                className="text-primary font-label-md text-label-md font-semibold hover:underline disabled:opacity-60"
                                type="button"
                                onClick={handleResendCode}
                                disabled={isResending || isSubmitting}
                              >
                                {isResending ? "Sending..." : "Resend code"}
                              </button>
                              <button
                                className="text-secondary font-label-md text-label-md font-semibold hover:text-on-surface"
                                type="button"
                                onClick={resetRegistration}
                              >
                                Start over
                              </button>
                            </div>
                          </form>
                        )}

                        {registrationStep === "dns" && (
                          <div className="flex flex-col gap-space-md">
                            <p className="font-body-sm text-body-sm text-secondary">
                              Add this TXT record at your DNS provider. It proves you control{" "}
                              <span className="font-semibold text-on-surface">{verificationInfo.domain}</span>.
                              DNS changes can take a few minutes to propagate.
                            </p>
                            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low p-space-md flex flex-col gap-space-sm">
                              <div>
                                <span className="font-label-sm text-label-sm text-secondary uppercase font-bold">
                                  Record type
                                </span>
                                <p className="font-mono text-body-md text-on-surface">TXT</p>
                              </div>
                              <div>
                                <span className="font-label-sm text-label-sm text-secondary uppercase font-bold">
                                  Name / host
                                </span>
                                <p className="font-mono text-body-md text-on-surface break-all">
                                  {verificationInfo.recordName}
                                </p>
                              </div>
                              <div>
                                <span className="font-label-sm text-label-sm text-secondary uppercase font-bold">
                                  Value
                                </span>
                                <p className="font-mono text-body-md text-on-surface break-all">
                                  {verificationInfo.recordValue}
                                </p>
                              </div>
                            </div>
                            <button
                              className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg font-bold shadow-md transition-all flex items-center justify-center gap-space-sm disabled:opacity-60"
                              type="button"
                              onClick={handleCheckDomain}
                              disabled={isSubmitting}
                            >
                              <span>{isSubmitting ? "Checking DNS..." : "Check DNS verification"}</span>
                              <span className="material-symbols-outlined text-lg">dns</span>
                            </button>

                            {!reviewRequestOpen ? (
                              <div className="rounded-lg border border-outline-variant/40 p-space-md flex flex-col gap-space-sm">
                                <p className="font-body-sm text-body-sm text-secondary">
                                  Using a university or company subdomain where you cannot add
                                  DNS records? Request a manual review and our partner team will
                                  verify your legal details instead.
                                </p>
                                <button
                                  className="self-start px-4 py-2 rounded-lg border border-outline-variant/60 font-label-md text-label-md font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
                                  type="button"
                                  onClick={() => {
                                    setReviewRequestOpen(true);
                                    setReviewNotice(null);
                                  }}
                                >
                                  Request manual review
                                </button>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low p-space-md flex flex-col gap-space-sm">
                                <label
                                  className="font-label-sm text-label-sm text-secondary uppercase font-bold"
                                  htmlFor="review-reason"
                                >
                                  Why can&apos;t you add the DNS record?
                                </label>
                                <textarea
                                  id="review-reason"
                                  className="w-full min-h-24 rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-3 text-body-sm font-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                                  value={reviewReason}
                                  maxLength={1000}
                                  onChange={(e) => setReviewReason(e.target.value)}
                                  placeholder="e.g. This is a university subdomain and only central IT can publish DNS records."
                                />
                                <div className="flex items-center gap-space-sm">
                                  <button
                                    className="px-4 py-2 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-bold disabled:opacity-60"
                                    type="button"
                                    onClick={handleRequestReview}
                                    disabled={isRequestingReview || isSubmitting}
                                  >
                                    {isRequestingReview ? "Submitting..." : "Submit for review"}
                                  </button>
                                  <button
                                    className="px-4 py-2 rounded-lg font-label-md text-label-md font-semibold text-secondary hover:text-on-surface"
                                    type="button"
                                    onClick={() => setReviewRequestOpen(false)}
                                    disabled={isRequestingReview}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            <button
                              className="text-secondary font-label-md text-label-md font-semibold hover:text-on-surface self-center"
                              type="button"
                              onClick={resetRegistration}
                            >
                              Start over
                            </button>
                          </div>
                        )}

                        {registrationStep === "waiting" && (
                          <div className="flex flex-col gap-space-md">
                            <div className="rounded-lg border border-outline-variant/40 bg-surface-container-low p-space-md flex items-start gap-space-sm">
                              <span className="material-symbols-outlined text-primary">hourglass_top</span>
                              <p className="font-body-sm text-body-sm text-secondary">
                                {verificationInfo.status === "pending_admin_approval"
                                  ? "An existing administrator of this company must approve your account. They have been notified."
                                  : "Our partner team reviews the company details manually. You will be able to sign in once approved."}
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
                              <span>Go to sign in</span>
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
                            <span>Sign in to Seller Central</span>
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

                      {/* Authorized Representative & Email */}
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
