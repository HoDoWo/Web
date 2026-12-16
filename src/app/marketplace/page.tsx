import type { Metadata } from "next";
import type { StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DeviceFrame } from "../_components/DeviceFrame";
import { ScreenImage, ScreenVideo } from "../_components/DeviceFrameContent";
import { Icon } from "../_components/Icon";
import { PublicFooter } from "../_components/PublicFooter";
import { PublicHeader } from "../_components/PublicHeader";
import { getLanguage } from "../_lib/language-server";
import { getMessages, type Messages } from "../_lib/messages";
import { getBackendUrl, isDynamicServerError, isRecord } from "../_lib/utils";
import arControlsScreenshot from "../../../img/ar2.png";
import chatScreenshot from "../../../img/chat.png";
import diagnosisScreenshot from "../../../img/diagnosis.png";
import marketScreenshot from "../../../img/market.png";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLanguage();
  const messages = getMessages(lang);
  return { title: messages.marketplace.title, description: messages.marketplace.description };
}

type Counts = {
  listings: number;
  brands: number;
};

async function getCounts(): Promise<Counts | null> {
  const backendUrl = getBackendUrl();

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
    if (isDynamicServerError(error)) {
      throw error;
    }

    console.error("Could not load live HoDoWo marketplace counts:", error);
    return null;
  }
}

type ShowcaseItem =
  | {
      title: string;
      description: string;
      videoLabel: string;
    }
  | {
      title: string;
      description: string;
      image: StaticImageData;
      imageAlt: string;
    };

function buildShowcaseItems(m: Messages["marketplace"]): ShowcaseItem[] {
  return [
    {
      title: m.marketplaceHome,
      description: m.marketplaceHomeDesc,
      image: marketScreenshot,
      imageAlt: m.imageAltMarket,
    },
    {
      title: m.suggestedParts,
      description: m.suggestedPartsDesc,
      videoLabel: m.videoLabelSuggested,
    },
    {
      title: m.aiDiagnosisTitle,
      description: m.aiDiagnosisDesc,
      image: diagnosisScreenshot,
      imageAlt: m.imageAltDiagnosis,
    },
    {
      title: m.arRepairGuidance,
      description: m.arRepairGuidanceDesc,
      image: arControlsScreenshot,
      imageAlt: m.imageAltArControls,
    },
    {
      title: m.aiChat,
      description: m.aiChatDesc,
      image: chatScreenshot,
      imageAlt: m.imageAltChatScreen,
    },
  ];
}

function showcaseScreen(item: ShowcaseItem): ReactNode {
  if ("videoLabel" in item) {
    return <ScreenVideo label={item.videoLabel} />;
  }
  return <ScreenImage image={item.image} alt={item.imageAlt} sizes="220px" />;
}

function buildFeatures(m: Messages["marketplace"]) {
  return [
    { icon: "document_scanner", title: m.fitmentDetails, text: m.fitmentDetailsDesc },
    { icon: "verified", title: m.officialSellerListings, text: m.officialSellerListingsDesc },
    { icon: "storefront", title: m.partsMarketplace, text: m.partsMarketplaceDesc },
  ];
}

export default async function Marketplace() {
  const lang = await getLanguage();
  const messages = getMessages(lang);
  const m = messages.marketplace;
  const showcaseItems = buildShowcaseItems(m);
  const features = buildFeatures(m);
  const counts = await getCounts();

  return (
    <>
      <PublicHeader currentPath="marketplace" />

      <main className="w-full bg-surface pt-20">
        <div className="flex w-full flex-col">
          <section className="w-full border-b border-outline-variant/30 bg-gradient-to-b from-surface-container-lowest to-surface py-space-xl">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-space-xl px-margin-desktop py-space-lg lg:flex-row">
              <div className="flex flex-1 flex-col gap-space-md">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary-container px-3 py-1.5 font-label-md text-label-md text-primary">
                  <Icon className="text-[18px]">phone_iphone</Icon>
                  <span>{m.mobileExperience}</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg font-bold tracking-tight text-on-surface lg:text-[40px] lg:leading-[48px]">
                  {m.exploreMarketplace}
                </h1>
                <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                  {m.browsePartsDesc}
                </p>
                <div className="flex flex-wrap items-center gap-space-md pt-space-sm">
                  <Link
                    className="flex h-12 items-center gap-space-sm rounded-xl bg-primary-container px-space-lg font-label-lg text-label-lg text-on-primary shadow-sm transition-all hover:bg-primary"
                    href="/#mobile-app"
                  >
                    <Icon className="text-[22px]">download</Icon>
                    <span>{m.downloadAndroid}</span>
                  </Link>
                  <Link
                    className="flex h-12 items-center gap-space-sm rounded-xl bg-surface-container px-space-lg font-label-lg text-label-lg text-on-surface shadow-sm transition-all hover:bg-surface-container-high"
                    href="/#featured-items"
                  >
                    <Icon className="text-[22px] text-primary">storefront</Icon>
                    <span>{m.seeLiveListings}</span>
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-space-lg pt-space-xs font-label-sm text-label-sm text-on-surface-variant">
                  <div className="flex items-center gap-1">
                    <Icon className="text-primary text-[18px]">verified</Icon>
                    <span>
                      {counts
                        ? m.liveListings.replace("{count}", String(counts.listings))
                        : m.liveMarketplaceFallback}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Icon className="text-primary text-[18px]">security</Icon>
                    <span>
                      {counts && counts.brands > 0
                        ? m.brandsInCatalogue.replace("{count}", String(counts.brands))
                        : m.officialSellers}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative flex flex-1 items-center justify-center">
                <div className="relative flex items-center justify-center gap-4 sm:gap-6">
                  <DeviceFrame zoom={0.52} className="z-10">
                    <ScreenImage
                      image={marketScreenshot}
                      alt={m.imageAltMarket}
                      sizes="(max-width: 640px) 230px, 260px"
                    />
                  </DeviceFrame>
                  <DeviceFrame
                    zoom={0.48}
                    className="z-0 -mt-6 hidden sm:block sm:-mt-10"
                  >
                    <ScreenVideo label={m.videoLabelSuggested} />
                  </DeviceFrame>
                </div>
              </div>
            </div>
          </section>

          <section className="w-full border-b border-outline-variant/30 bg-surface-container-lowest py-space-xl">
            <div className="mx-auto max-w-7xl px-margin-desktop">
              <div className="mx-auto mb-space-xl max-w-2xl text-center">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm text-primary">
                  <Icon className="text-[16px]">devices</Icon>
                  <span>{m.appShowcase}</span>
                </div>
                <h2 className="font-headline-md text-headline-md font-bold text-on-surface lg:text-[28px] lg:leading-[36px]">
                  {m.everyStepRepair}
                </h2>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                  {m.fromDiscoveryGuidance}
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
                    <DeviceFrame zoom={0.48}>{showcaseScreen(item)}</DeviceFrame>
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
                  {m.designedForSolving}
                </h2>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                  {m.diagnosisRepairListings}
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
                    <span>{m.preview}</span>
                  </div>
                  <h2 className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface lg:text-[28px] lg:leading-[36px]">
                    {m.experienceMarketplace}
                  </h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {m.watchSuggestedPart}
                  </p>
                  <ul className="flex flex-col gap-space-sm pt-space-xs font-body-sm text-body-sm text-on-surface">
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>{m.aiDiagnosisGuidance}</span>
                    </li>
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>{m.cameraAssistedAr}</span>
                    </li>
                    <li className="flex items-center gap-space-sm">
                      <Icon className="text-primary text-[20px]">check_circle</Icon>
                      <span>{m.livePartsListings}</span>
                    </li>
                  </ul>
                  <div className="pt-space-sm">
                    <Link
                      className="flex h-11 items-center gap-2 rounded-lg bg-primary-container px-space-lg font-label-md text-label-md text-on-primary transition-colors hover:bg-primary"
                      href="/#mobile-app"
                    >
                      <Icon className="text-[18px]">download</Icon>
                      <span>{m.getAppNow}</span>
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
                      aria-label={m.videoTourLabel}
                    >
                      {m.videoUnsupported}
                    </video>
                    <div className="absolute bottom-3 left-3 rounded bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-label-sm font-medium text-on-surface">
                      {m.mobileTour}
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-1 font-label-sm text-label-sm text-on-surface-variant">
                    <span>{m.androidApp}</span>
                    <Link className="font-semibold text-primary" href="/#mobile-app">
                      {m.freeDownload}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter currentPath="marketplace" />
    </>
  );
}
