import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "../_components/BrandMark";
import arControlsScreenshot from "../../../img/ar2.png";
import chatScreenshot from "../../../img/chat.png";
import diagnosisScreenshot from "../../../img/diagnosis.png";
import marketScreenshot from "../../../img/market.png";

export const metadata: Metadata = {
  title: "Marketplace | Howdowo",
  description:
    "Explore the Howdowo mobile marketplace: browse current parts and appliance listings, suggested parts, AI diagnosis, and camera-assisted repair guidance.",
};

type Counts = {
  listings: number;
  brands: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function getCounts(): Promise<Counts | null> {
  const backendUrl = (
    process.env.HODOWO_BACKEND_URL || "http://localhost:8000"
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${backendUrl}/api/public/home`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Homepage endpoint returned HTTP ${response.status}.`);
    }

    const value: unknown = await response.json();
    if (!isRecord(value) || !isRecord(value.counts)) {
      throw new Error("The marketplace response has invalid catalogue counts.");
    }

    const { listings, brands } = value.counts;
    if (
      typeof listings !== "number" ||
      !Number.isInteger(listings) ||
      listings < 0 ||
      typeof brands !== "number" ||
      !Number.isInteger(brands) ||
      brands < 0
    ) {
      throw new Error("The marketplace response has invalid catalogue counts.");
    }

    return { listings, brands };
  } catch (error) {
    if (
      isRecord(error) &&
      (error.digest === "DYNAMIC_SERVER_USAGE" ||
        error.digest === "HANGING_PROMISE_REJECTION")
    ) {
      throw error;
    }

    console.error("Could not load live HoDoWo marketplace counts:", error);
    return null;
  }
}

function Icon({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}

function PhoneVideo({ label }: { label: string }) {
  return (
    <video
      src="/part.mp4"
      className="absolute inset-0 h-full w-full object-cover object-top"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      aria-label={label}
    >
      Your browser does not support the video tag.
    </video>
  );
}

function PhoneFrame({
  children,
  size,
  className = "",
  statusIcon = "wifi",
}: {
  children: ReactNode;
  size: "hero" | "showcase";
  className?: string;
  statusIcon?: string;
}) {
  const isHero = size === "hero";

  return (
    <div
      className={`${
        isHero
          ? "w-[230px] rounded-[36px] sm:w-[260px]"
          : "w-full max-w-[220px] rounded-[32px]"
      } bg-inverse-surface p-2 shadow-2xl ring-1 ring-white/10 ${className}`}
    >
      <div
        className={`flex aspect-[9/19.5] flex-col overflow-hidden bg-surface ${
          isHero ? "rounded-[30px]" : "rounded-[26px]"
        }`}
      >
        <div
          className={`flex w-full items-center justify-between bg-surface font-semibold text-on-surface ${
            isHero ? "px-4 pb-1 pt-2.5 text-[11px]" : "px-3.5 pb-1 pt-2 text-[10px]"
          }`}
        >
          <span>09:41</span>
          <div className="flex items-center gap-1">
            <Icon className={isHero ? "text-[13px]" : "text-[12px]"}>
              {statusIcon}
            </Icon>
            <Icon className={isHero ? "text-[13px]" : "text-[12px]"}>
              battery_full
            </Icon>
          </div>
        </div>
        <div className="relative flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

function PhoneImage({
  image,
  alt,
  sizes,
}: {
  image: StaticImageData;
  alt: string;
  sizes: string;
}) {
  return (
    <Image
      src={image}
      alt={alt}
      fill
      sizes={sizes}
      className="object-cover object-top"
    />
  );
}

const showcaseItems: {
  title: string;
  description: string;
  screen: ReactNode;
}[] = [
  {
    title: "Marketplace Home",
    description:
      "Browse parts and appliance listings supplied by HoDoWo sellers.",
    screen: (
      <PhoneImage
        image={marketScreenshot}
        alt="Howdowo marketplace home screen"
        sizes="220px"
      />
    ),
  },
  {
    title: "Suggested Parts",
    description:
      "See a suggested replacement part flow in the mobile app.",
    screen: <PhoneVideo label="Howdowo suggested replacement part flow" />,
  },
  {
    title: "AI Diagnosis",
    description:
      "Describe a fault or error code to explore troubleshooting guidance.",
    screen: (
      <PhoneImage
        image={diagnosisScreenshot}
        alt="Howdowo appliance diagnosis screen"
        sizes="220px"
      />
    ),
  },
  {
    title: "AR Repair Guidance",
    description:
      "Use camera-assisted tools to inspect appliance controls.",
    screen: (
      <PhoneImage
        image={arControlsScreenshot}
        alt="Howdowo camera-assisted appliance controls screen"
        sizes="220px"
      />
    ),
  },
  {
    title: "AI Chat",
    description: "Ask about an appliance problem and review the guidance.",
    screen: (
      <PhoneImage
        image={chatScreenshot}
        alt="Howdowo AI chat screen"
        sizes="220px"
      />
    ),
  },
];

const features = [
  {
    icon: "document_scanner",
    title: "Fitment Details Up Front",
    text: "Review brand, model, listing details and current price from the seller listing before you choose a part.",
  },
  {
    icon: "verified",
    title: "Official Seller Listings",
    text: "Parts and appliances come from sellers in the HoDoWo marketplace, with details retrieved from the live catalogue.",
  },
  {
    icon: "storefront",
    title: "Parts & Appliance Marketplace",
    text: "Browse replacement parts and second-hand appliances, then follow repair guidance in the app.",
  },
];

export default async function Marketplace() {
  const counts = await getCounts();
  const year = new Date().getFullYear();

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-12">
          <Link className="flex items-center gap-3" href="/" aria-label="HoDoWo home">
            <BrandMark className="h-10 w-10" />
            <span className="flex flex-col">
              <span className="font-headline-md text-headline-md leading-tight tracking-tight text-primary">
                Howdowo
              </span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Diagnostic &amp; Parts
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 xl:flex" aria-label="Main navigation">
            <Link className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/">
              Home
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/ai-ar-repair">
              AI &amp; AR Repair
            </Link>
            <Link className="font-label-lg text-label-lg text-primary" href="/marketplace" aria-current="page">
              Marketplace
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/seller">
              Seller Portal
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link
              className="hidden items-center justify-center rounded-lg bg-surface-container px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high sm:inline-flex"
              href="/seller"
            >
              Seller Login
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 font-label-lg text-label-lg text-on-primary shadow-[0_2px_4px_-1px_rgba(38,0,140,0.2)] transition-all hover:bg-primary-container"
              href="/#mobile-app"
            >
              Download App
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full bg-surface pt-20">
        <div className="flex w-full flex-col">
          <section className="w-full border-b border-outline-variant/30 bg-gradient-to-b from-surface-container-lowest to-surface py-space-xl">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-xl px-margin-desktop py-space-lg lg:flex-row">
              <div className="flex flex-1 flex-col gap-space-md">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary-container px-3 py-1.5 font-label-md text-label-md text-primary">
                  <Icon className="text-[18px]">phone_iphone</Icon>
                  <span>Mobile Experience</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg font-bold tracking-tight text-on-surface lg:text-[40px] lg:leading-[48px]">
                  Explore the Howdowo Mobile Marketplace
                </h1>
                <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                  Browse current parts and appliance listings from the
                  HoDoWo marketplace, review seller listing details and
                  prices, and check suggested parts in the mobile app.
                </p>
                <div className="flex flex-wrap items-center gap-space-md pt-space-sm">
                  <Link
                    className="flex h-12 items-center gap-space-sm rounded-xl bg-primary-container px-space-lg font-label-lg text-label-lg text-on-primary shadow-sm transition-all hover:bg-primary"
                    href="/#mobile-app"
                  >
                    <Icon className="text-[22px]">download</Icon>
                    <span>Download for Android</span>
                  </Link>
                  <Link
                    className="flex h-12 items-center gap-space-sm rounded-xl bg-surface-container px-space-lg font-label-lg text-label-lg text-on-surface shadow-sm transition-all hover:bg-surface-container-high"
                    href="/#featured-items"
                  >
                    <Icon className="text-[22px] text-primary">storefront</Icon>
                    <span>See live listings</span>
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-space-lg pt-space-xs font-label-sm text-label-sm text-on-surface-variant">
                  <div className="flex items-center gap-1">
                    <Icon className="text-primary text-[18px]">verified</Icon>
                    <span>
                      {counts
                        ? `${counts.listings} live listings`
                        : "Live HoDoWo marketplace"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Icon className="text-primary text-[18px]">security</Icon>
                    <span>
                      {counts && counts.brands > 0
                        ? `${counts.brands} brands in current listings`
                        : "Official HoDoWo sellers"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative flex flex-1 items-center justify-center">
                <div className="relative flex items-center justify-center gap-4 sm:gap-6">
                  <PhoneFrame size="hero">
                    <PhoneImage
                      image={marketScreenshot}
                      alt="Howdowo marketplace home screen"
                      sizes="(max-width: 640px) 230px, 260px"
                    />
                  </PhoneFrame>
                  <PhoneFrame
                    size="hero"
                    className="-mt-6 hidden sm:block sm:-mt-10"
                    statusIcon="signal_cellular_4_bar"
                  >
                    <PhoneVideo label="Howdowo suggested replacement part flow" />
                  </PhoneFrame>
                </div>
              </div>
            </div>
          </section>

          <section className="w-full border-b border-outline-variant/30 bg-surface-container-lowest py-space-xl">
            <div className="mx-auto max-w-7xl px-margin-desktop">
              <div className="mx-auto mb-space-xl max-w-2xl text-center">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm text-primary">
                  <Icon className="text-[16px]">devices</Icon>
                  <span>App Showcase</span>
                </div>
                <h2 className="font-headline-md text-headline-md font-bold text-on-surface lg:text-[28px] lg:leading-[36px]">
                  Every Step of the Repair Marketplace
                </h2>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                  From part discovery to repair guidance, explore the mobile
                  experience.
                </p>
              </div>

              <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-5">
                {showcaseItems.map((item, index) => (
                  <div
                    className={`flex flex-col items-center gap-3 text-center ${
                      index % 2 === 1 ? "lg:mt-6" : ""
                    }`}
                    key={item.title}
                  >
                    <PhoneFrame size="showcase">{item.screen}</PhoneFrame>
                    <div className="px-1">
                      <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="w-full bg-surface py-space-xl">
            <div className="mx-auto max-w-7xl px-margin-desktop">
              <div className="mx-auto mb-space-xl max-w-2xl text-center">
                <h2 className="font-headline-md text-headline-md font-semibold tracking-tight text-on-surface">
                  Designed for Instant Appliance Problem Solving
                </h2>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                  Diagnosis, repair guidance, and current marketplace
                  listings in one mobile experience.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
                {features.map((feature) => (
                  <div
                    className="flex flex-col gap-space-sm rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm"
                    key={feature.title}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-container text-primary">
                      <Icon className="text-[26px]">{feature.icon}</Icon>
                    </div>
                    <h3 className="font-title-md text-title-md font-semibold text-on-surface">
                      {feature.title}
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {feature.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="w-full border-t border-outline-variant/30 bg-surface-container-lowest py-space-xl">
            <div className="mx-auto max-w-7xl px-margin-desktop">
              <div className="flex flex-col items-center justify-between gap-space-xl lg:flex-row">
                <div className="flex flex-1 flex-col gap-space-md">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm text-on-secondary-container">
                    <Icon className="text-[16px]">play_circle</Icon>
                    <span>Preview</span>
                  </div>
                  <h2 className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface lg:text-[28px] lg:leading-[36px]">
                    Experience the Mobile Marketplace
                  </h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Watch the suggested-part flow in the app, then check
                    current listings and prices in the live marketplace.
                  </p>
                  <ul className="flex flex-col gap-space-sm pt-space-xs font-body-sm text-body-sm text-on-surface">
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>AI appliance diagnosis guidance in chat</span>
                    </li>
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>Camera-assisted AR repair tools</span>
                    </li>
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>Live parts and appliance listings from HoDoWo sellers</span>
                    </li>
                  </ul>
                  <div className="pt-space-sm">
                    <Link
                      className="flex h-11 items-center gap-2 rounded-lg bg-primary-container px-space-lg font-label-md text-label-md text-on-primary transition-colors hover:bg-primary"
                      href="/#mobile-app"
                    >
                      <Icon className="text-[18px]">download</Icon>
                      <span>Get the App Now</span>
                    </Link>
                  </div>
                </div>

                <div className="flex w-full max-w-lg flex-1 flex-col gap-space-md rounded-2xl border border-outline-variant/50 bg-surface-container p-space-md shadow-md">
                  <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-inverse-surface">
                    <video
                      src="/part.mp4"
                      className="absolute inset-0 h-full w-full object-cover object-top"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                      aria-label="Howdowo mobile marketplace tour preview"
                    >
                      Your browser does not support the video tag.
                    </video>
                    <div className="absolute bottom-3 left-3 rounded bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-label-sm font-medium text-on-surface">
                      Howdowo Mobile Tour
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-1 font-label-sm text-label-sm text-on-surface-variant">
                    <span>HoDoWo Android app</span>
                    <Link className="font-semibold text-primary" href="/#mobile-app">
                      Free download
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full bg-surface-container-low py-space-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-md px-margin-desktop md:flex-row">
          <div className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
            © {year} Howdowo Precision Diagnostics. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-space-lg font-body-sm text-body-sm text-on-surface-variant">
            <Link className="transition-colors hover:text-on-surface" href="/ai-ar-repair">
              AI &amp; AR Repair
            </Link>
            <Link className="transition-colors hover:text-on-surface" href="/marketplace" aria-current="page">
              Marketplace
            </Link>
            <Link className="transition-colors hover:text-on-surface" href="/seller">
              Seller Portal
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
