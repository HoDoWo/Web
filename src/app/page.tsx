import Image, { type StaticImageData } from "next/image";
import { BrandMark } from "./_components/BrandMark";
import arScreenshot from "../../img/ar.png";
import arControlsScreenshot from "../../img/ar2.png";
import chatScreenshot from "../../img/chat.png";
import diagnosisScreenshot from "../../img/diagnosis.png";
import homeScreenshot from "../../img/home.png";
import marketScreenshot from "../../img/market.png";
import profileScreenshot from "../../img/profile.png";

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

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

    return {
      state: "loaded",
      data: parseHomepageData(await response.json()),
      backendUrl,
    };
  } catch (error) {
    if (
      isRecord(error) &&
      (error.digest === "DYNAMIC_SERVER_USAGE" ||
        error.digest === "HANGING_PROMISE_REJECTION")
    ) {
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

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(price);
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

function ProductCard({
  item,
  currency,
  backendUrl,
}: {
  item: MarketplaceItem;
  currency: string;
  backendUrl: string;
}) {
  const image = imageSource(item.image_urls[0], backendUrl);
  const kind =
    item.listing_kind === "part"
      ? "Replacement part"
      : item.type === "used"
        ? "Second-hand appliance"
        : "Appliance listing";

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
          {formatPrice(item.price, currency)}
        </p>
      </div>
    </article>
  );
}

function ProductPreview({
  result,
  item,
}: {
  result: DataResult;
  item: MarketplaceItem | undefined;
}) {
  const image =
    result.state === "loaded" && item
      ? imageSource(item.image_urls[0], result.backendUrl)
      : null;

  if (result.state === "unavailable") {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
        <Icon className="mb-3 text-3xl text-secondary">cloud_off</Icon>
        <p className="font-title-md text-title-md text-on-surface">
          Live catalogue unavailable
        </p>
        <p className="mt-1 max-w-xs font-body-sm text-body-sm text-on-surface-variant">
          Connect the HoDoWo backend to show current products and prices.
        </p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
        <Icon className="mb-3 text-3xl text-secondary">inventory_2</Icon>
        <p className="font-title-md text-title-md text-on-surface">
          No items in stock
        </p>
        <p className="mt-1 max-w-xs font-body-sm text-body-sm text-on-surface-variant">
          Live marketplace items will appear here when they are available.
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
            {item.listing_kind === "part" ? "Marketplace part" : "Marketplace item"}
          </p>
          <p className="mt-1 line-clamp-2 font-label-lg text-label-lg text-on-surface">
            {item.title}
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            {formatPrice(item.price, result.data.currency)}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-lg bg-primary px-4 py-2.5 font-label-md text-label-md text-on-primary">
        <span>View in marketplace</span>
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

export default async function Home() {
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

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-12">
          <a className="flex items-center gap-3" href="#home" aria-label="HoDoWo home">
            <BrandMark className="h-10 w-10" />
            <span className="flex flex-col">
              <span className="font-headline-md text-headline-md leading-tight tracking-tight text-primary">
                Howdowo
              </span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Diagnostic &amp; Parts
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-8 xl:flex" aria-label="Main navigation">
            <a className="font-label-lg text-label-lg text-primary" href="#home" aria-current="page">
              Home
            </a>
            <a className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/ai-ar-repair">
              AI &amp; AR Repair
            </a>
            <a className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/marketplace">
              Marketplace
            </a>
            <a className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/seller">
              Seller Portal
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <a
              className="hidden items-center justify-center rounded-lg bg-surface-container px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high sm:inline-flex"
              href="/seller"
            >
              Seller Login
            </a>
            <a
              className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 font-label-lg text-label-lg text-on-primary shadow-[0_2px_4px_-1px_rgba(38,0,140,0.2)] transition-all hover:bg-primary-container"
              href="#mobile-app"
            >
              Download App
            </a>
          </div>
        </div>
      </header>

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
                  Next-Gen Appliance Telemetry
                </span>
                <span className="hidden items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant sm:inline-flex">
                  <Icon className="text-sm text-secondary">verified_user</Icon>
                  Official marketplace
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
                <div className="flex flex-col items-start text-left lg:col-span-6">
                  <h1 className="mb-6 font-display-lg text-display-lg font-extrabold tracking-tight text-on-surface lg:text-[48px] lg:leading-[54px]">
                    Repair Any Home Appliance in Minutes with{" "}
                    <span className="text-primary underline decoration-secondary-container decoration-wavy decoration-2">
                      AI &amp; AR
                    </span>
                  </h1>
                  <p className="mb-8 max-w-xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                    Use appliance diagnostics, camera-assisted repair
                    guidance, and browse current parts and appliance listings
                    from the connected HoDoWo marketplace.
                  </p>
                  <div className="mb-10 flex w-full flex-col items-stretch gap-4 sm:w-auto sm:flex-row sm:items-center">
                    <a
                      className="group flex items-center justify-center gap-3 rounded-xl bg-primary px-6 py-4 font-label-lg text-label-lg text-on-primary shadow-lg transition-all duration-200 hover:bg-primary-container hover:shadow-xl"
                      href="#mobile-app"
                    >
                      <Icon className="text-xl transition-transform group-hover:scale-110">android</Icon>
                      <span>Download Mobile App</span>
                      <Icon className="text-sm">arrow_forward</Icon>
                    </a>
                    <a
                      className="flex items-center justify-center gap-2 rounded-xl bg-surface-container px-6 py-4 font-label-lg text-label-lg text-on-surface shadow-sm transition-all duration-200 hover:bg-surface-container-high hover:shadow"
                      href="/seller"
                    >
                      <Icon className="text-lg text-primary">storefront</Icon>
                      <span>Become an Official Seller</span>
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-label-sm text-label-sm text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">android</Icon>
                      Android app
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">chat</Icon>
                      AI diagnosis
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Icon className="text-base text-primary">verified</Icon>
                      Live listings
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
                          ? `${result.data.counts.listings} live listings across ${result.data.counts.brands} brands`
                          : "Live marketplace data"}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {result.state === "loaded"
                          ? brands.slice(0, 3).join(" · ") || "Current catalogue"
                          : "Listings and brands load directly from HoDoWo"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center justify-center py-4 lg:col-span-6">
                  <div className="relative w-full max-w-[376px]">
                    <div className="overflow-hidden rounded-[46px] bg-inverse-surface p-3 shadow-2xl ring-4 ring-primary/20">
                      <video
                        src="/part.mp4"
                        className="block h-[640px] w-full rounded-[38px] object-cover object-top"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="auto"
                        aria-label="HoDoWo mobile app showing a repair guide and suggested part"
                      >
                        Your browser does not support the video tag.
                      </video>
                    </div>
                    <div className="absolute -bottom-4 -left-10 z-30 hidden items-center gap-3 rounded-xl border border-surface-container bg-surface-container-lowest/95 p-3 shadow-xl backdrop-blur-xl sm:flex">
                      <BrandMark className="h-10 w-10" />
                      <span>
                        <span className="block font-label-md text-label-md font-bold text-on-surface">
                          HoDoWo Mobile App
                        </span>
                        <span className="block font-body-sm text-body-sm text-on-surface-variant">
                          App screen preview
                        </span>
                      </span>
                    </div>
                    <div className="absolute -right-4 -top-3 z-30 hidden items-center gap-2 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary shadow-lg sm:flex">
                      <span className="h-2 w-2 rounded-full bg-primary-fixed" />
                      Mobile App Preview
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="min-h-[92px] w-full bg-surface-container-low py-8">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-6 px-6 md:flex-row lg:px-12">
              <span className="max-w-[280px] shrink-0 whitespace-normal text-center font-label-md text-label-md font-semibold uppercase tracking-wider text-secondary md:max-w-none md:text-left">
                Brands in current marketplace listings
              </span>
              <div className="flex min-h-[148px] w-full flex-wrap items-center justify-center gap-8 opacity-75 transition-all md:min-h-0 md:w-auto md:justify-end">
                {result.state === "unavailable" ? (
                  <div className="max-w-xs text-center md:text-right">
                    <span className="block font-headline-md text-headline-md font-bold tracking-tight text-on-surface-variant">
                      Live brand data is unavailable
                    </span>
                    <span className="mt-2 block font-body-sm text-body-sm text-on-surface-variant md:hidden">
                      Brand names appear here when the HoDoWo catalogue is reachable.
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
                      No brands in the current catalogue selection
                    </span>
                    <span className="mt-2 block font-body-sm text-body-sm text-on-surface-variant md:hidden">
                      Brand names update with available marketplace listings.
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
                  Three ways HoDoWo can help
                </span>
                <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg lg:leading-tight">
                  From appliance diagnosis to the next repair step
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  Explore the app’s diagnostic and camera-assisted repair
                  tools, then check current parts and appliance listings
                  supplied by the HoDoWo marketplace.
                </p>
              </div>
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                      <Icon className="text-2xl">chat</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      01 // AI Vision
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    AI Instant Diagnosis
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    Describe an appliance issue or enter an error code to
                    explore relevant troubleshooting guidance in the HoDoWo
                    app.
                  </p>
                  <div id="ai-diagnosis" className="relative mt-auto flex h-[340px] justify-center overflow-hidden rounded-2xl border-2 border-inverse-surface/10 bg-surface-container-low shadow-lg">
                    <AppScreenshot
                      image={diagnosisScreenshot}
                      alt="HoDoWo appliance diagnosis screen"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#mobile-app"
                  >
                    Explore AI diagnostic chat <Icon className="text-sm">arrow_forward</Icon>
                  </a>
                </article>

                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed">
                      <Icon className="text-2xl">view_in_ar</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      02 // Spatial Guidance
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    ARCore Repair Guidance
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    Use the camera-assisted tools to inspect appliance
                    controls and follow repair guidance available in the
                    Android app.
                  </p>
                  <div id="ar-repair" className="relative mt-auto flex h-[340px] justify-center overflow-hidden rounded-2xl border-2 border-inverse-surface/10 bg-surface-container-low shadow-lg">
                    <AppScreenshot
                      image={arControlsScreenshot}
                      alt="HoDoWo camera-assisted appliance controls screen"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#mobile-app"
                  >
                    Experience AR repair <Icon className="text-sm">arrow_forward</Icon>
                  </a>
                </article>

                <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-container bg-surface-container-lowest p-[26px] shadow-md transition-all duration-300 hover:shadow-xl lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary-fixed text-tertiary">
                      <Icon className="text-2xl">storefront</Icon>
                    </div>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      03 // Parts Hub
                    </span>
                  </div>
                  <h3 className="mb-2 font-title-lg text-title-lg font-bold text-on-surface">
                    Live Marketplace
                  </h3>
                  <p className="mb-5 font-body-sm text-body-sm text-on-surface-variant">
                    Browse available parts and appliances, with listing
                    details and prices retrieved from the HoDoWo backend.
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
                      aria-label="HoDoWo marketplace spare-parts screen"
                    >
                      Your browser does not support the video tag.
                    </video>
                  </div>
                  <a
                    className="mt-5 inline-flex items-center gap-2 font-label-md text-label-md text-primary"
                    href="#featured-items"
                  >
                    Browse current listings <Icon className="text-sm">arrow_forward</Icon>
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
                    Mobile Suite Experience
                  </div>
                  <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg">
                    Explore the Howdowo Mobile App
                  </h2>
                  <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                    Explore the app’s diagnostic chat, camera-assisted repair
                    screens, marketplace listings, appliance profiles, and
                    manuals.
                    <span className="lg:hidden">
                      {" "}Listing details are shown when live backend data is
                      available.
                    </span>
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-5">
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">Home</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    Quick access to diagnostics, marketplace, and recent manuals.
                  </p>
                  <div className="relative mt-auto flex aspect-[9/19] flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface shadow-inner">
                    <AppScreenshot
                      image={homeScreenshot}
                      alt="Howdowo app home screen"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">AI Chat</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    Send an appliance question and review the guidance.
                  </p>
                  <div className="relative mt-auto flex aspect-[9/19] flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface shadow-inner">
                    <AppScreenshot
                      image={chatScreenshot}
                      alt="Howdowo AI chat screen"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">Market</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    Browse listings and parts in the marketplace.
                  </p>
                  <div className="relative mt-auto flex aspect-[9/19] flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface shadow-inner">
                    <AppScreenshot
                      image={marketScreenshot}
                      alt="Howdowo marketplace screen"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">AR Core</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    Use live camera overlays to inspect appliance controls.
                  </p>
                  <div className="relative mt-auto flex aspect-[9/19] flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface shadow-inner">
                    <AppScreenshot
                      image={arScreenshot}
                      alt="Howdowo augmented reality repair screen"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </article>
                <article className="group flex flex-col rounded-2xl border border-surface-container bg-surface-container-lowest p-4 shadow-md transition-all hover:shadow-xl">
                  <p className="mb-2 font-title-md text-title-md text-on-surface">Profile</p>
                  <p className="mb-2 line-clamp-2 min-h-10 font-body-sm text-body-sm text-on-surface-variant">
                    Keep registered appliances and manuals together.
                  </p>
                  <div className="relative mt-auto flex aspect-[9/19] flex-col overflow-hidden rounded-2xl border border-surface-container-high bg-surface shadow-inner">
                    <AppScreenshot
                      image={profileScreenshot}
                      alt="Howdowo profile and registered appliances screen"
                      className="h-full w-full object-contain"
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
                      Instant Diagnostic Workflow
                    </span>
                    <h2 className="mb-3 font-display-lg text-display-lg font-extrabold tracking-tight text-white lg:text-[42px] lg:leading-[48px]">
                      <span className="lg:hidden">
                        From appliance issue to diagnosis, repair, and parts
                      </span>
                      <span className="hidden lg:inline">
                        From an appliance issue to repair guidance
                      </span>
                    </h2>
                    <p className="font-body-lg text-body-lg leading-relaxed text-primary-fixed">
                      Describe the problem, follow the repair guidance, then
                      check current products in the live marketplace.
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
                            Step 01
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          Describe the appliance issue
                        </h3>
                        <p className="font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          Start with an appliance photo or describe the
                          symptoms to explore relevant diagnostic guidance
                          available in HoDoWo.
                        </p>
                      </div>
                      <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="flex items-center gap-3">
                          <Icon className="text-xl text-cyan-300">image_search</Icon>
                          <span className="font-label-md text-label-md text-white">
                            Appliance diagnosis
                          </span>
                        </div>
                        <p className="mt-2 font-body-sm text-body-sm text-white/70">
                          Review the diagnostic guidance available in the app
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
                            Step 02
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          Follow repair guidance
                        </h3>
                        <p className="font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          <span className="lg:hidden">
                            Follow the repair guidance available in HoDoWo and
                            use camera tools to inspect appliance controls.
                            Instructions are shown for the selected appliance,
                            and available guidance can vary by model and app
                            support.
                          </span>
                          <span className="hidden lg:inline">
                            Follow available repair guidance and use camera
                            tools to inspect appliance controls.
                          </span>
                        </p>
                      </div>
                      <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4">
                        <div className="flex items-center gap-3">
                          <Icon className="text-xl text-purple-300">fact_check</Icon>
                          <span className="font-label-md text-label-md text-white">
                            Guided repair steps
                          </span>
                        </div>
                        <p className="mt-2 font-body-sm text-body-sm text-white/70">
                          Check the instructions for your appliance before
                          continuing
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
                            Step 03
                          </span>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-white">
                          Check the live marketplace
                        </h3>
                        <p className="mb-5 font-body-sm text-body-sm leading-relaxed text-primary-fixed">
                          <span className="lg:hidden">
                            Browse available appliance parts and listings from
                            the HoDoWo marketplace. Product details, prices,
                            and availability are retrieved from the backend
                            when supplied by sellers. Review the current
                            listing information before choosing an item.
                          </span>
                          <span className="hidden lg:inline">
                            Product details and prices come from current
                            HoDoWo marketplace listings.
                          </span>
                        </p>
                      </div>
                      {result.state === "loaded" && item ? (
                        <ProductCard
                          item={item}
                          currency={result.data.currency}
                          backendUrl={result.backendUrl}
                        />
                      ) : (
                        <ProductPreview result={result} item={undefined} />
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
                  Live Marketplace
                </span>
                <h2 className="mb-4 font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface lg:text-display-lg">
                  Live marketplace and catalogue details
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  Current listing totals, represented brands, and catalogue
                  currency come directly from the HoDoWo backend. Details
                  update as the live catalogue changes.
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
                    Available marketplace listings
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    In-stock products currently available through the catalogue.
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
                    Brands represented
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Different brands represented by current in-stock listings.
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
                    Catalogue currency
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Prices use the currency configured in HoDoWo for current
                    listings.
                  </p>
                </article>
              </div>
              <div className="flex flex-col items-center justify-between gap-10 rounded-3xl bg-surface-container-lowest p-8 shadow-xl lg:flex-row lg:p-12">
                <div className="max-w-2xl space-y-4">
                  <span className="block font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                    Mobile Field Station
                  </span>
                  <h3 className="font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface">
                    Put Howdowo in Your Tool Pocket Today
                  </h3>
                  <p className="font-body-lg text-body-lg text-on-surface-variant">
                    Explore appliance diagnosis, camera-assisted repair
                    guidance, and current marketplace listings in the
                    Howdowo app.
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
                      Explore the mobile app
                    </span>
                  </a>
                </div>
                <div className="flex shrink-0 flex-col items-center rounded-2xl bg-surface-container-low p-5 text-center">
                  <div className="mb-3 h-36 w-36 overflow-hidden rounded-xl bg-surface-container-lowest shadow-inner">
                    <AppScreenshot
                      image={chatScreenshot}
                      alt="Howdowo mobile app screen preview"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <span className="font-label-md text-label-md font-semibold text-on-surface">
                    Howdowo mobile app
                  </span>
                  <span className="mt-1 max-w-40 font-body-sm text-body-sm text-on-surface-variant">
                    Troubleshooting and repair guidance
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
                Appliance troubleshooting, repair guidance, and a live parts
                marketplace.
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                Products &amp; Features
              </h4>
              <ul className="space-y-3 font-body-md text-body-md text-on-surface-variant">
                <li><a className="transition-colors hover:text-primary" href="#ai-diagnosis">AI troubleshooting</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ar-repair">Camera-assisted repair</a></li>
                <li><a className="transition-colors hover:text-primary" href="#marketplace">Marketplace listings</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                Platform &amp; Sellers
              </h4>
              <ul className="space-y-3 font-body-md text-body-md text-on-surface-variant">
                <li><a className="transition-colors hover:text-primary" href="#marketplace">Marketplace listings</a></li>
                <li><a className="transition-colors hover:text-primary" href="/seller">Seller portal</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ai-diagnosis">Appliance diagnostics</a></li>
                <li><a className="transition-colors hover:text-primary" href="#ar-repair">Camera-assisted repair</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-title-md text-title-md text-on-surface">
                Mobile &amp; Telemetry
              </h4>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                App screens and current marketplace details from HoDoWo.
              </p>
              <a
                className="inline-flex items-center gap-2 rounded-lg bg-surface-container-highest px-4 py-2.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-variant"
                href="#mobile-app"
              >
                <Icon className="text-lg">android</Icon>
                Explore the app
              </a>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-outline-variant/50 pt-8 font-body-sm text-body-sm text-on-surface-variant md:flex-row">
            <p>© {new Date().getFullYear()} Howdowo</p>
            <a className="transition-colors hover:text-on-surface" href="#home">
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
