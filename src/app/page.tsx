import Image, { type StaticImageData } from "next/image";
import QRCode from "qrcode";
import { BrandMark } from "./_components/BrandMark";
import { DeviceFrame } from "./_components/DeviceFrame";
import { ScreenImage, ScreenVideo } from "./_components/DeviceFrameContent";
import { Icon } from "./_components/Icon";
import { PublicHeader } from "./_components/PublicHeader";
import type { Language } from "./_lib/i18n";
import { getLanguage } from "./_lib/language-server";
import { getMessages } from "./_lib/messages";
import { getBackendUrl, isDynamicServerError, isRecord } from "./_lib/utils";
import arScreenshot from "../../img/ar.png";
import arControlsScreenshot from "../../img/ar2.png";
import chatScreenshot from "../../img/chat.png";
import diagnosisScreenshot from "../../img/diagnosis.png";
import homeScreenshot from "../../img/home.png";
import marketScreenshot from "../../img/market.png";
import profileScreenshot from "../../img/profile.png";

/**
 * Android APK download. By default it points at the asset "hodowo.apk" of the
 * latest GitHub release of HoDoWo/app-kotlin, so publishing a new release is
 * enough to update the button. Set NEXT_PUBLIC_ANDROID_APK_URL to override it
 * (for example "/downloads/hodowo.apk" for a file in public/).
 */
const ANDROID_APK_URL =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
  "https://github.com/HoDoWo/app-kotlin/releases/latest/download/hodowo.apk";

type MarketplaceItem = {
  id: string;
  title: string;
  category: string;
  brand: string | null;
  model: string | null;
  type: string;
  listing_kind: string;
  price: number;
  image_urls: string[];
};

type HomepageData = {
  items: MarketplaceItem[];
  counts: {
    listings: number;
    brands: number;
  };
  currency: string;
};

type DataResult =
  | { state: "loaded"; data: HomepageData; backendUrl: string }
  | { state: "unavailable" };

const ANDROID_APK_URL =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
  "https://github.com/HoDoWo/app-kotlin/releases/latest/download/hodowo.apk";

function parseHomepageCounts(value: unknown): HomepageData["counts"] {
  if (!isRecord(value)) {
    throw new Error("The homepage response has invalid catalogue counts.");
  }

  const listings = value.listings;
  const brands = value.brands;

  if (
    typeof listings !== "number" ||
    !Number.isInteger(listings) ||
    listings < 0 ||
    typeof brands !== "number" ||
    !Number.isInteger(brands) ||
    brands < 0
  ) {
    throw new Error("The homepage response has invalid catalogue counts.");
  }

  return { listings, brands };
}

function parseHomepageData(value: unknown): HomepageData {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw new Error("The homepage response has an invalid shape.");
  }

  if (
    typeof value.currency !== "string" ||
    !/^[A-Z]{3}$/.test(value.currency)
  ) {
    throw new Error("The homepage response has an invalid currency.");
  }

  const counts = parseHomepageCounts(value.counts);
  const items = value.items.map((item): MarketplaceItem => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.title !== "string" ||
      typeof item.category !== "string" ||
      (item.brand !== null && typeof item.brand !== "string") ||
      (item.model !== null && typeof item.model !== "string") ||
      typeof item.type !== "string" ||
      typeof item.listing_kind !== "string" ||
      typeof item.price !== "number" ||
      !Number.isFinite(item.price) ||
      !Array.isArray(item.image_urls) ||
      !item.image_urls.every((url) => typeof url === "string")
    ) {
      throw new Error("The homepage response contains an invalid catalogue item.");
    }

    return {
      id: item.id,
      title: item.title,
      category: item.category,
      brand: item.brand,
      model: item.model,
      type: item.type,
      listing_kind: item.listing_kind,
      price: item.price,
      image_urls: item.image_urls,
    };
  });

  return { items, counts, currency: value.currency };
}

async function getHomepageData(): Promise<DataResult> {
  const backendUrl = getBackendUrl();

  try {
    const response = await fetch(`${backendUrl}/api/public/home`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Homepage endpoint returned HTTP ${response.status}.`);
    }

    return {
      state: "loaded",
      data: parseHomepageData(await response.json()),
      backendUrl,
    };
  } catch (error) {
    if (isDynamicServerError(error)) {
      throw error;
    }

    console.error("Could not load live HoDoWo homepage data:", error);
    return { state: "unavailable" };
  }
}

function imageSource(path: string | undefined, backendUrl: string) {
  if (!path) {
    return null;
  }

  try {
    const url = new URL(path, backendUrl);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

const LOCALE_TAGS: Record<Language, string> = {
  en: "en-US",
  es: "es-ES",
  ca: "ca-ES",
  de: "de-DE",
  fr: "fr-FR",
  it: "it-IT",
};

function formatPrice(price: number, currency: string, lang: Language) {
  return new Intl.NumberFormat(LOCALE_TAGS[lang], {
    style: "currency",
    currency,
  }).format(price);
}

function ProductCard({
  item,
  currency,
  backendUrl,
  lang,
}: {
  item: MarketplaceItem;
  currency: string;
  backendUrl: string;
  lang: Language;
}) {
  const h = getMessages(lang).home;
  const image = imageSource(item.image_urls[0], backendUrl);
  const kind =
    item.listing_kind === "part"
      ? h.kindPart
      : item.type === "used"
        ? h.kindUsed
        : h.kindAppliance;

  return (
    <article className="group overflow-hidden rounded-2xl bg-surface-container-lowest shadow-md transition-shadow hover:shadow-xl">
      <div className="relative flex h-48 items-center justify-center overflow-hidden bg-surface-container-low">
        {image ? (
          <Image
            src={image}
            alt={item.title}
            fill
            sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-primary/50">
            <Icon className="text-6xl">home_repair_service</Icon>
          </div>
        )}
      </div>
      <div className="p-5">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
          {kind}
        </p>
        <h3 className="mt-2 line-clamp-2 font-title-md text-title-md text-on-surface">
          {item.title}
        </h3>
        <p className="mt-1 min-h-5 font-body-sm text-body-sm text-on-surface-variant">
          {[item.brand, item.model, item.category].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-4 font-headline-md text-headline-md font-bold text-primary">
          {formatPrice(item.price, currency, lang)}
        </p>
      </div>
    </article>
  );
}

function ProductPreview({
  result,
  item,
  lang,
}: {
  result: DataResult;
  item: MarketplaceItem | undefined;
  lang: Language;
}) {
  const h = getMessages(lang).home;
  const image =
    result.state === "loaded" && item
      ? imageSource(item.image_urls[0], result.backendUrl)
      : null;

  if (result.state === "unavailable") {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
        <Icon className="mb-3 text-3xl text-secondary">cloud_off</Icon>
        <p className="font-title-md text-title-md text-on-surface">
          {h.previewUnavailableTitle}
        </p>
        <p className="mt-1 max-w-xs font-body-sm text-body-sm text-on-surface-variant">
          {h.previewUnavailableText}
        </p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
        <Icon className="mb-3 text-3xl text-secondary">inventory_2</Icon>
        <p className="font-title-md text-title-md text-on-surface">
          {h.previewEmptyTitle}
        </p>
        <p className="mt-1 max-w-xs font-body-sm text-body-sm text-on-surface-variant">
          {h.previewEmptyText}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-surface-container bg-surface-container-low p-4">
      <div className="flex items-center gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-container-highest">
          {image ? (
            <Image
              src={image}
              alt={item.title}
              fill
              sizes="64px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <Icon className="text-3xl text-primary">home_repair_service</Icon>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-label-sm text-label-sm text-primary">
            {item.listing_kind === "part" ? h.previewPartLabel : h.previewItemLabel}
          </p>
          <p className="mt-1 line-clamp-2 font-label-lg text-label-lg text-on-surface">
            {item.title}
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            {formatPrice(item.price, result.data.currency, lang)}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-lg bg-primary px-4 py-2.5 font-label-md text-label-md text-on-primary">
        <span>{h.previewView}</span>
        <Icon className="text-base">arrow_forward</Icon>
      </div>
    </div>
  );
}

function AppScreenshot({
  image,
  alt,
  className = "",
}: {
  image: StaticImageData;
  alt: string;
  className?: string;
}) {
  return (
    <Image
      src={image}
      alt={alt}
      sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 220px"
      className={`block ${className}`}
    />
  );
}

function AppScreenFrame({
  image,
  alt,
}: {
  image: StaticImageData;
  alt: string;
}) {
  return (
    <DeviceFrame zoom={0.5}>
      <ScreenImage image={image} alt={alt} sizes="220px" />
    </DeviceFrame>
  );
}

export default async function Home() {
  const lang = await getLanguage();
  const h = getMessages(lang).home;
  const result = await getHomepageData();
  const items = result.state === "loaded" ? result.data.items : [];
  const item = items[0];
  const brands =
    result.state === "loaded"
      ? Array.from(
          new Set(
            items
              .map((entry) => entry.brand)
              .filter((brand): brand is string => Boolean(brand)),
          ),
        )
      : [];

  const qrDataUrl = await QRCode.toDataURL(ANDROID_APK_URL, {
    width: 256,
    margin: 2,
    color: { dark: "#000000", light: "#FFFFFFFF" },
  });

  return (
    <>
      <PublicHeader currentPath="home" />

      <main id="home" className="min-h-screen w-full bg-surface pt-20">
        <div className="flex w-full flex-col">
          <section className="relative w-full overflow-hidden bg-gradient-to-b from-surface-container-low via-surface to-surface pb-20 pt-8 lg:min-h-screen lg:pb-[92px] lg:pt-14">
            <div className="pointer-events-none absolute -top-32 left-1/2 -z-0 h-[460px] w-[780px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
            <div className="pointer-events-none absolute right-12 top-48 -z-0 h-72 w-72 rounded-full bg-tertiary-fixed/30 blur-2xl" />
            <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-12">
              <div className="mb-6 flex items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-highest px-3 py-1 font-label-md text-label-md text-primary shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                  </span>
                  {h.heroTelemetry}
                </span>
                <span className="hidden items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant sm:inline-flex">
                  <Icon className="text-sm text-secondary">verified_user</Icon>
                  {h.heroOfficialMarketplace}
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
                <div className="flex flex-col items-start text-left lg:col-span-6">
                  <h1 className="mb-6 font-display-lg text-display-lg font-extrabold tracking-tight text-on-surface lg:text-[48px] lg:leading-[54px]">
                    {h.heroTitleLead}{" "}
                    <span className="text-primary underline decoration-secondary-container decoration-wavy decoration-2">
                      {h.heroTitleAccent}
                    </span>
                  </h1>
                  <p className="mb-8 max-w-xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                    {h.heroDescription}
                  </p>
                  <div className="mb-10 flex w-full flex-col items-stretch gap-4 sm:w-auto sm:flex-row sm:items-center">
                    <a
                      className="group flex items-center justify-center gap-3 rounded-xl bg-primary px-6 py-4 font-label-lg text-label-lg text-on-primary shadow-lg transition-all duration-200 hover:bg-primary-container hover:shadow-xl"
                      href="#mobile-app"
                    >
                      <Icon className="text-xl transition-transform group-hover:scale-110">android</Icon>
                      <span>{h.heroDownloadMobileApp}</span>
                      <Icon className="text-sm">arrow_forward</Icon>
                    </a>
                    <a
                      className="flex items-center justify-center gap-2 rounded-xl bg-surface-container px-6 py-4 font-label-lg text-label-lg text-on-surface shadow-sm transition-all duration-200 hover:bg-surface-container-high hover:shadow"
                      href="/seller"
                    >
                      <Icon className="text-lg text-primary">storefront</Icon>
                      <span>{h.heroBecomeSeller}</span>
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-label-sm text-label-sm text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">android</Icon>
                      {h.heroAndroidApp}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">chat</Icon>
                      {h.heroAiDiagnosis}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">verified</Icon>
                      {h.heroLiveListingsChip}
                    </span>
                  </div>
                  <div className="mt-10 flex w-full items-center gap-4 border-t border-surface-container-high pt-6">
                    <div className="flex -space-x-2.5">
                      {brands.length > 0 ? (
                        brands.slice(0, 3).map((brand, index) => (
                          <span
                            key={`${brand}-${index}`}
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-surface ${index === 0 ? "bg-primary" : index === 1 ? "bg-secondary" : "bg-tertiary-container"}`}
                          >
                            {brand.slice(0, 2).toUpperCase()}
                          </span>
                        ))
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed text-primary ring-2 ring-surface">
                          <Icon className="text-xl">inventory_2</Icon>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <p className="font-label-md text-label-md font-semibold text-on-surface">
                        {result.state === "loaded"
                          ? h.heroCountsLine
                              .replace("{listings}", String(result.data.counts.listings))
                              .replace("{brands}", String(result.data.counts.brands))
                          : h.heroCountsFallback}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {result.state === "loaded"
                          ? brands.slice(0, 3).join(" · ") || h.heroCatalogueCurrent
                          : h.heroCountsSubUnavailable}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center justify-center py-4 lg:col-span-6">
                  <div className="relative w-full max-w-[376px]">
                    <DeviceFrame zoom={0.82}>
                      <ScreenVideo label={h.heroVideoLabel} />
                    </DeviceFrame>
                    <div className="absolute -bottom-4 -left-10 z-30 hidden items-center gap-3 rounded-xl border border-surface-container bg-surface-container-lowest/95 p-3 shadow-xl backdrop-blur-xl sm:flex">
                      <BrandMark className="h-10 w-10" />
                      <span>
                        <span className="block font-label-md text-label-md font-bold text-on-surface">
                          {h.heroAppCardTitle}
                        </span>
                        <span className="block font-body-sm text-body-sm text-on-surface-variant">
                          {h.heroAppCardSub}
                        </span>
                      </span>
                    </div>
                    <div className="absolute -right-4 -top-3 z-30 hidden items-center gap-2 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-lg sm:flex">
                      <span className="h-2 w-2 rounded-full bg-primary-fixed" />
                      {h.heroPreviewPill}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="min-h-[92px] w-full bg-surface-container-low py-8">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-6 px-6 md:flex-row lg:px-12">
              <span className="max-w-[280px] shrink-0 whitespace-normal text-center font-label-md text-label-md font-semibold uppercase tracking-wider text-secondary md:max-w-none md:text-left">
                {h.brandsStripLabel}
              </span>
              <div className="flex min-h-[148px] w-full flex-wrap items-center justify-center gap-8 opacity-75 transition-all md:min-h-0 md:w-auto md:justify-end">
                {result.state === "unavailable" ? (
                  <div className="max-w-xs text-center md:text-right">
                    <span className="block font-headline-md text-headline-md font-bold tracking-tight text-on-surface-variant">
                      {h.brandsUnavailable}
                    </span>
                    <span className="mt-2 block font-body-sm text-body-sm text-on-surface-variant md:hidden">
                      {h.brandsUnavailableHint}
                    </span>
                  </div>
                ) : brands.length > 0 ? (
                  brands.map((brand) => (
                    <span
                      className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface-variant"
                      key={brand}
                    >
                      {brand}
                    </span>
                  ))
                ) : (
                  <div className="max-w-xs text-center md:text-right">
                    <span className="block font-headline-md text-headline-md font-bold tracking-tight text-on-surface-variant">
                      {h.brandsEmpty}
                    </span>
                    <span className="mt-2 block font-body-sm text-body-sm text-on-surface-variant md:hidden">
                      {h.brandsEmptyHint}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="w-full bg-surface py-20 lg:min-h-[1076px] lg:py-28">
            <div className="mx-auto max-w-7xl px-6 lg:px-12">
              <div className="mb-16 max-w-2xl">
                <span className="mb-2 block font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                  {h.threeWaysEyebrow}
                </span>
                <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg lg:leading-tight">
                  {h.threeWaysTitle}
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  {h.threeWaysText}
                </p>
              </div>
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                      <Icon className="text-2xl">chat</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      {h.card1Tag}
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    {h.card1Title}
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    {h.card1Text}
                  </p>
                  <div id="ai-diagnosis" className="relative mt-auto flex h-[340px] justify-center overflow-hidden rounded-2xl border-2 border-inverse-surface/10 bg-surface-container-low shadow-lg">
                    <AppScreenshot
                      image={diagnosisScreenshot}
                      alt={h.imageAltDiagnosis}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#mobile-app"
                  >
                    {h.card1Link} <Icon className="text-sm">arrow_forward</Icon>
                  </a>
                </article>

                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed">
                      <Icon className="text-2xl">view_in_ar</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      {h.card2Tag}
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    {h.card2Title}
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    {h.card2Text}
                  </p>
                  <div id="ar-repair" className="relative mt-auto flex h-[340px] justify-center overflow-hidden rounded-2xl border-2 border-inverse-surface/10 bg-surface-container-low shadow-lg">
                    <AppScreenshot
                      image={arControlsScreenshot}
                      alt={h.imageAltArControls}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#mobile-app"
                  >
                    {h.card2Link} <Icon className="text-sm">arrow_forward</Icon>
                  </a>
                </article>

                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary-fixed text-tertiary">
                      <Icon className="text-2xl">storefront</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      {h.card3Tag}
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    {h.card3Title}
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    {h.card3Text}
                  </p>
                  <div id="marketplace" className="relative mt-auto flex h-[340px] items-center justify-center overflow-hidden rounded-2xl border-2 border-inverse-surface/10 bg-surface-container-low p-3 shadow-lg">
                    <video
                      src="/part.mp4"
                      className="h-full w-full object-cover object-top"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                      aria-label={h.card3VideoLabel}
                    >
                      {getMessages(lang).marketplace.videoUnsupported}
                    </video>
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#featured-items"
                  >
                    {h.card3Link} <Icon className="text-sm">arrow_forward</Icon>
                  </a>
                </article>
              </div>
            </div>
          </section>

          <section id="mobile-app" className="w-full overflow-hidden bg-surface-container-low py-20 lg:min-h-[872px]">
            <div className="mx-auto max-w-7xl px-6 lg:px-12">
              <div className="mx-auto mb-16 max-w-3xl text-center">
                <div>
                  <div className="mb-3 flex items-center gap-2 font-label-sm text-label-sm font-bold uppercase leading-6 tracking-wider text-primary">
                    <BrandMark className="h-4 w-4 rounded-md border-2 p-0.5" />
                    {h.suiteEyebrow}
                  </div>
                  <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg">
                    {h.suiteTitle}
                  </h2>
                  <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                    {h.suiteText}
                    <span className="lg:hidden">
                      {h.suiteTextMobile}
                    </span>
                  </p>
                </div>
                <div
                  id="download-apk"
                  className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-surface-container bg-surface-container-lowest p-6 shadow-md"
                >
                  <div className="flex items-center gap-2 font-title-md text-title-md text-on-surface">
                    <Icon className="text-[22px] text-primary">android</Icon>
                    {h.apkTitle}
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant">{h.apkText}</p>
                  <a
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary-container"
                    href={ANDROID_APK_URL}
                    download
                    rel="noopener"
                  >
                    <Icon className="text-[20px]">download</Icon>
                    {h.apkButton}
                  </a>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{h.apkNote}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-5">
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">{h.suiteCardHomeTitle}</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    {h.suiteCardHomeText}
                  </p>
                  <div className="relative mt-auto">
                    <AppScreenFrame
                      image={homeScreenshot}
                      alt={h.imageAltHomeScreen}
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">{h.suiteCardChatTitle}</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    {h.suiteCardChatText}
                  </p>
                  <div className="relative mt-auto">
                    <AppScreenFrame
                      image={chatScreenshot}
                      alt={h.imageAltChatScreen}
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">{h.suiteCardMarketTitle}</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    {h.suiteCardMarketText}
                  </p>
                  <div className="relative mt-auto">
                    <AppScreenFrame
                      image={marketScreenshot}
                      alt={h.imageAltMarketScreen}
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">{h.suiteCardArTitle}</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    {h.suiteCardArText}
                  </p>
                  <div className="relative mt-auto">
                    <AppScreenFrame
                      image={arScreenshot}
                      alt={h.imageAltArScreen}
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">{h.suiteCardProfileTitle}</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    {h.suiteCardProfileText}
                  </p>
                  <div className="relative mt-auto">
                    <AppScreenFrame
                      image={profileScreenshot}
                      alt={h.imageAltProfileScreen}
                    />
                  </div>
                </article>
              </div>
            </div>
          </section>

          <section className="w-full bg-surface py-20 lg:min-h-[1033px]">
            <div className="mx-auto max-w-7xl px-6 lg:px-12">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#1e0066] via-[#2f019e] to-[#3b02c7] p-10 text-white shadow-2xl md:p-14">
                <div className="pointer-events-none absolute -right-20 -bottom-20 h-96 w-96 rounded-full bg-primary-fixed/10 blur-3xl" />
                <div className="pointer-events-none absolute -left-20 -top-20 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
                <div className="relative z-10">
                  <div className="mb-4 max-w-3xl">
                    <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-white/10 px-3.5 py-1 font-label-md text-label-md font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur-sm">
                      {h.workflowPill}
                    </span>
                    <h2 className="mb-3 font-display-lg text-display-lg font-extrabold tracking-tight text-white lg:text-[42px] lg:leading-[48px]">
                      <span className="lg:hidden">
                        {h.workflowTitleMobile}
                      </span>
                      <span className="hidden lg:inline">
                        {h.workflowTitleDesktop}
                      </span>
                    </h2>
                    <p className="font-body-lg text-body-lg leading-relaxed text-primary-fixed">
                      {h.workflowText}
                    </p>
                  </div>
                  <div className="my-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                    <article className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-all hover:bg-white/10">
                      <div>
                        <div className="mb-5 flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-300">
                            <Icon className="text-2xl">photo_camera</Icon>
                          </span>
                          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary-fixed">
                            {h.step01}
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          {h.wfStep1Title}
                        </h3>
                        <p className="font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          {h.wfStep1Text}
                        </p>
                      </div>
                      <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="flex items-center gap-3">
                          <Icon className="text-xl text-cyan-300">image_search</Icon>
                          <span className="font-label-md text-label-md text-white">
                            {h.wfStep1InnerTitle}
                          </span>
                        </div>
                        <p className="mt-2 font-body-sm text-body-sm text-white/70">
                          {h.wfStep1InnerText}
                        </p>
                      </div>
                    </article>

                    <article className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-all hover:bg-white/10">
                      <div>
                        <div className="mb-5 flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-400/20 text-purple-300">
                            <Icon className="text-2xl">view_in_ar</Icon>
                          </span>
                          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary-fixed">
                            {h.step02}
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          {h.wfStep2Title}
                        </h3>
                        <p className="font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          <span className="lg:hidden">
                            {h.wfStep2TextMobile}
                          </span>
                          <span className="hidden lg:inline">
                            {h.wfStep2TextDesktop}
                          </span>
                        </p>
                      </div>
                      <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="flex items-center gap-3">
                          <Icon className="text-xl text-purple-300">fact_check</Icon>
                          <span className="font-label-md text-label-md text-white">
                            {h.wfStep2InnerTitle}
                          </span>
                        </div>
                        <p className="mt-2 font-body-sm text-body-sm text-white/70">
                          {h.wfStep2InnerText}
                        </p>
                      </div>
                    </article>

                    <article id="featured-items" className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-all hover:bg-white/10">
                      <div>
                        <div className="mb-5 flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                            <Icon className="text-2xl">storefront</Icon>
                          </span>
                          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary-fixed">
                            {h.step03}
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          {h.wfStep3Title}
                        </h3>
                        <p className="mb-5 font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          <span className="lg:hidden">
                            {h.wfStep3TextMobile}
                          </span>
                          <span className="hidden lg:inline">
                            {h.wfStep3TextDesktop}
                          </span>
                        </p>
                      </div>
                      {result.state === "loaded" && item ? (
                        <ProductCard
                          item={item}
                          currency={result.data.currency}
                          backendUrl={result.backendUrl}
                          lang={lang}
                        />
                      ) : (
                        <ProductPreview result={result} item={undefined} lang={lang} />
                      )}
                    </article>
                  </div>
                  <div
                    className="border-t border-white/10 pt-4"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="w-full bg-surface-container-low py-16 lg:min-h-[1092px] lg:py-24">
            <div className="mx-auto max-w-7xl px-6 lg:px-12">
              <div className="mx-auto mb-16 max-w-3xl text-center">
                <span className="mb-3 block font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                  {h.statsEyebrow}
                </span>
                <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg">
                  {h.statsTitle}
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  {h.statsText}
                </p>
              </div>
              <div className="mb-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
                <article className="flex flex-col items-center rounded-2xl bg-surface-container-lowest p-8 text-center shadow-md">
                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                    <Icon className="text-2xl">inventory_2</Icon>
                  </span>
                  <p className="mb-1 font-display-lg text-display-lg font-extrabold text-primary">
                    {result.state === "loaded" ? result.data.counts.listings : "—"}
                  </p>
                  <h3 className="mb-2 font-title-md text-title-md font-bold text-on-surface">
                    {h.statListingsTitle}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {h.statListingsText}
                  </p>
                </article>
                <article className="flex flex-col items-center rounded-2xl bg-surface-container-lowest p-8 text-center shadow-md">
                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed">
                    <Icon className="text-2xl">verified</Icon>
                  </span>
                  <p className="mb-1 font-display-lg text-display-lg font-extrabold text-on-surface">
                    {result.state === "loaded" ? result.data.counts.brands : "—"}
                  </p>
                  <h3 className="mb-2 font-title-md text-title-md font-bold text-on-surface">
                    {h.statBrandsTitle}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {h.statBrandsText}
                  </p>
                </article>
                <article className="flex flex-col items-center rounded-2xl bg-surface-container-lowest p-8 text-center shadow-md">
                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-container-highest text-primary">
                    <Icon className="text-2xl">payments</Icon>
                  </span>
                  <p className="mb-1 font-display-lg text-display-lg font-extrabold uppercase text-primary">
                    {result.state === "loaded" ? result.data.currency : "—"}
                  </p>
                  <h3 className="mb-2 font-title-md text-title-md font-bold text-on-surface">
                    {h.statCurrencyTitle}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {h.statCurrencyText}
                  </p>
                </article>
              </div>
              <div className="flex flex-col items-center justify-between gap-10 rounded-3xl bg-surface-container-lowest p-8 shadow-xl lg:flex-row lg:p-12">
                <div className="max-w-2xl space-y-4">
                  <span className="block font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                    {h.fieldEyebrow}
                  </span>
                  <h3 className="font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface">
                    {h.fieldTitle}
                  </h3>
                  <p className="font-body-lg text-body-lg text-on-surface-variant">
                    {h.fieldText}
                  </p>
                  <a
                    className="inline-flex items-center gap-3 rounded-xl bg-inverse-surface px-5 py-3 font-label-md text-label-md text-on-primary shadow-sm transition-colors hover:bg-inverse-surface/90"
                    href="#mobile-app"
                  >
                    <Icon className="text-2xl">android</Icon>
                    <span className="text-left leading-tight">
                      <span className="block text-[10px] uppercase text-surface-dim">
                        Howdowo
                      </span>
                      {h.fieldButtonSub}
                    </span>
                  </a>
                </div>
                <div className="flex shrink-0 flex-col items-center rounded-2xl bg-surface-container-low p-5 text-center">
                  <div className="mb-3 h-36 w-36 overflow-hidden rounded-xl bg-surface-container-lowest shadow-inner">
                    <img
                      src={qrDataUrl}
                      alt="QR code to download the Howdowo APK"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span className="font-label-md text-label-md font-semibold text-on-surface">
                    {h.fieldCaptionTitle}
                  </span>
                  <span className="mt-1 max-w-40 font-body-sm text-body-sm text-on-surface-variant">
                    {h.fieldCaptionText}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="mt-20 w-full bg-surface-container-low">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:px-12">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="space-y-4">
              <a className="flex items-center gap-2" href="#home" aria-label="Howdowo home">
                <BrandMark className="h-8 w-8" />
                <span className="font-headline-md text-headline-md text-primary">
                  Howdowo
                </span>
              </a>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {h.footerTagline}
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                {h.footerColProducts}
              </h4>
              <ul className="space-y-3 font-body-md text-body-md text-on-surface-variant">
                <li><a className="transition-colors hover:text-primary" href="#ai-diagnosis">{h.footerAiTroubleshooting}</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ar-repair">{h.footerCameraRepair}</a></li>
                <li><a className="transition-colors hover:text-primary" href="#marketplace">{h.footerMarketplaceListings}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                {h.footerColPlatform}
              </h4>
              <ul className="space-y-3 font-body-md text-body-md text-on-surface-variant">
                <li><a className="transition-colors hover:text-primary" href="#marketplace">{h.footerMarketplaceListings}</a></li>
                <li><a className="transition-colors hover:text-primary" href="/seller">{h.footerSellerPortal}</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ai-diagnosis">{h.footerDiagnostics}</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ar-repair">{h.footerCameraRepair}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                {h.footerColMobile}
              </h4>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                {h.footerMobileText}
              </p>
              <a
                className="inline-flex items-center gap-2 rounded-lg bg-surface-container-highest px-4 py-2.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-variant"
                href="#mobile-app"
              >
                <Icon className="text-lg">android</Icon>
                {h.footerExploreApp}
              </a>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-outline-variant/50 pt-8 font-body-sm text-body-sm text-on-surface-variant md:flex-row">
            <p>© {new Date().getFullYear()} Howdowo</p>
            <a className="transition-colors hover:text-on-surface" href="#home">
              {h.footerBackToTop}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
