import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { BrandMark } from "../_components/BrandMark";
import arScreenshot from "../../../img/ar.png";
import arControlsScreenshot from "../../../img/ar2.png";
import chatScreenshot from "../../../img/chat.png";
import diagnosisScreenshot from "../../../img/diagnosis.png";

export const metadata: Metadata = {
  title: "AI & AR Repair | Howdowo",
  description:
    "Instant AI diagnosis and live AR repair guidance in the Howdowo app: photograph an appliance issue, follow plain-language repair steps, and check current part listings.",
};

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

function TiltedPhone({
  image,
  alt,
  className = "",
}: {
  image: StaticImageData;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`relative w-[240px] rounded-[36px] bg-[#1e2024] p-2.5 shadow-2xl ring-1 ring-slate-800/10 sm:w-[260px] ${className}`}
    >
      <div className="relative h-[500px] w-full overflow-hidden rounded-[28px] bg-surface">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(max-width: 640px) 240px, 260px"
          className="object-cover object-top"
        />
      </div>
    </div>
  );
}

function StepVisual({
  image,
  alt,
  caption,
}: {
  image: StaticImageData;
  alt: string;
  caption: string;
}) {
  return (
    <div className="w-full max-w-[340px] rounded-2xl border border-surface-container-high/60 bg-surface-container-low p-4 shadow-sm">
      <div className="relative h-[440px] overflow-hidden rounded-xl border border-surface-container-high/50 bg-surface-container-lowest">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="340px"
          className="object-cover object-top"
        />
      </div>
      <div className="flex items-center justify-between pt-3 text-[11px] text-on-surface-variant">
        <span>{caption}</span>
        <span className="font-bold text-primary-container">Howdowo app</span>
      </div>
    </div>
  );
}

type StepBullet = {
  icon: string;
  title: string;
  text: string;
};

type Step = {
  id: string;
  pill: string;
  pillClassName: string;
  title: string;
  text: string;
  bullets: StepBullet[];
  image: StaticImageData;
  imageAlt: string;
  caption: string;
};

const steps: Step[] = [
  {
    id: "step-1",
    pill: "Step 1 • AI Instant Diagnosis",
    pillClassName: "bg-primary-fixed text-on-primary-fixed",
    title: "Snap a Photo. Get Repair Guidance.",
    text: "Point your camera at an appliance display, error code, or model tag. Howdowo AI helps identify the issue and delivers repair guidance in the app.",
    bullets: [
      {
        icon: "photo_camera",
        title: "Photo Error-Code Recognition",
        text: "Photograph a display or flashing error code to start a diagnosis in the app.",
      },
      {
        icon: "schema",
        title: "Annotated Repair Diagrams",
        text: "Visual guidance can help highlight access panels, plugs, and parts to inspect. Available guidance varies by model.",
      },
      {
        icon: "chat",
        title: "Plain-Language Steps",
        text: "Clear instructions you can follow without technical experience.",
      },
    ],
    image: diagnosisScreenshot,
    imageAlt: "Howdowo appliance diagnosis screen",
    caption: "AI diagnosis in the Howdowo app",
  },
  {
    id: "step-2",
    pill: "Step 2 • ARCore Live Repair",
    pillClassName: "bg-secondary-fixed text-on-secondary-fixed",
    title: "Follow Live Guidance on Your Appliance",
    text: "Use the camera-assisted AR tools to inspect appliance controls and follow the repair guidance available in the Android app.",
    bullets: [
      {
        icon: "view_in_ar",
        title: "Camera-Assisted Inspection",
        text: "Live camera overlays help you locate the controls and parts to check.",
      },
      {
        icon: "fact_check",
        title: "Step-by-Step Guidance",
        text: "Follow the repair steps for your appliance on screen while you work.",
      },
      {
        icon: "handyman",
        title: "Guidance While You Work",
        text: "Keep the guidance visible and move through each repair step at your pace.",
      },
    ],
    image: arControlsScreenshot,
    imageAlt: "Howdowo camera-assisted appliance controls screen",
    caption: "Camera-assisted repair in the Howdowo app",
  },
];

const capabilities = [
  {
    icon: "bolt",
    title: "Photo to Guidance in Seconds",
    text: "Snap a photo of an appliance or error code and review relevant troubleshooting guidance immediately in the app.",
  },
  {
    icon: "view_in_ar",
    title: "Camera-Assisted AR Guidance",
    text: "Use live camera overlays to inspect appliance controls while following the repair steps available for your model.",
  },
  {
    icon: "build_circle",
    title: "Part Matching in the Marketplace",
    text: "If a component needs replacing, check current part listings and prices in the live HoDoWo marketplace.",
    link: { href: "/marketplace", label: "Browse the marketplace" },
  },
];

export default function AiArRepair() {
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
            <Link className="font-label-lg text-label-lg text-primary" href="/ai-ar-repair" aria-current="page">
              AI &amp; AR Repair
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant transition-colors hover:text-on-surface" href="/marketplace">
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
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-margin-desktop py-space-xl">
          <section className="grid grid-cols-1 items-center gap-space-xl pt-space-md lg:grid-cols-12">
            <div className="flex flex-col items-start gap-space-lg text-left lg:col-span-6">
              <div className="inline-flex items-center gap-space-xs rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-secondary-fixed">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary-container" />
                <span>AI Diagnostics + ARCore 3D Guidance</span>
              </div>
              <h1 className="font-display-lg text-display-lg tracking-tight text-on-surface">
                Instant AI Diagnosis &amp; Live AR Repair
              </h1>
              <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
                Snap a photo of an appliance or a flashing error code for AI
                troubleshooting guidance, then switch to camera-assisted
                ARCore step-by-step repair guidance in the app.
              </p>
              <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
                <Link
                  className="inline-flex items-center justify-center gap-space-xs rounded-lg bg-primary-container px-space-xl py-3 font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary"
                  href="/#mobile-app"
                >
                  <Icon className="text-[20px]">download</Icon>
                  <span>Download App</span>
                </Link>
                <a
                  className="inline-flex items-center justify-center gap-space-xs rounded-lg border border-surface-container-high bg-surface-container-lowest px-space-lg py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low"
                  href="#workflow"
                >
                  <Icon className="text-primary-container text-[20px]">play_circle</Icon>
                  <span>See How It Works</span>
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-space-lg pt-space-xs font-body-sm text-body-sm text-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <Icon className="text-primary-container text-[18px]">check_circle</Icon>
                  <span>AI diagnosis guidance</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Icon className="text-primary-container text-[18px]">view_in_ar</Icon>
                  <span>Camera-assisted AR tools</span>
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-center py-space-md lg:col-span-6">
              <div className="relative flex items-center justify-center gap-4 sm:gap-6">
                <TiltedPhone
                  image={chatScreenshot}
                  alt="Howdowo AI chat diagnosis screen"
                  className="z-10 -rotate-2 translate-y-2"
                />
                <TiltedPhone
                  image={arScreenshot}
                  alt="Howdowo ARCore live repair screen"
                  className="z-20 -translate-y-2 rotate-2"
                />
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-12 pt-space-lg" id="workflow">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-space-xs text-center">
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary-container">
                Two-Step Workflow
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                From Error Code to Completed Repair
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Howdowo combines AI diagnostics with camera-assisted AR
                guidance so you can follow the repair step by step.
              </p>
            </div>

            {steps.map((step) => (
              <div
                className="grid grid-cols-1 items-center gap-space-xl rounded-xl border border-surface-container-high/50 bg-surface-container-lowest p-space-lg shadow-sm md:p-space-xl lg:grid-cols-12"
                id={step.id}
                key={step.id}
              >
                <div className="flex flex-col gap-space-md lg:col-span-6">
                  <div
                    className={`inline-flex items-center gap-2 self-start rounded-full px-3 py-1 font-label-sm text-label-sm font-bold uppercase ${step.pillClassName}`}
                  >
                    {step.pill}
                  </div>
                  <h3 className="font-headline-md text-headline-md text-on-surface">
                    {step.title}
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {step.text}
                  </p>
                  <div className="flex flex-col gap-space-sm pt-space-xs">
                    {step.bullets.map((bullet) => (
                      <div className="flex items-start gap-space-sm" key={bullet.title}>
                        <Icon className="mt-0.5 text-primary-container text-[20px]">
                          {bullet.icon}
                        </Icon>
                        <div>
                          <h4 className="font-title-md text-title-md text-on-surface">
                            {bullet.title}
                          </h4>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {bullet.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-center lg:col-span-6">
                  <StepVisual
                    image={step.image}
                    alt={step.imageAlt}
                    caption={step.caption}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="flex flex-col gap-space-lg pb-space-lg">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-space-xs text-center">
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary-container">
                Key Capabilities
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                Built for Precision DIY Repair
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
              {capabilities.map((capability) => (
                <div
                  className="flex flex-col gap-space-sm rounded-xl border border-surface-container-high/50 bg-surface-container-lowest p-space-lg shadow-sm"
                  key={capability.title}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-on-primary">
                    <Icon className="text-[24px]">{capability.icon}</Icon>
                  </div>
                  <h3 className="font-title-lg text-title-lg text-on-surface">
                    {capability.title}
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {capability.text}
                  </p>
                  {capability.link ? (
                    <Link
                      className="inline-flex items-center gap-1 font-label-md text-label-md font-bold text-primary-container hover:text-primary"
                      href={capability.link.href}
                    >
                      <span>{capability.link.label}</span>
                      <Icon className="text-[16px]">arrow_forward</Icon>
                    </Link>
                  ) : null}
                </div>
              ))}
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
            <Link className="transition-colors hover:text-on-surface" href="/ai-ar-repair" aria-current="page">
              AI &amp; AR Repair
            </Link>
            <Link className="transition-colors hover:text-on-surface" href="/marketplace">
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
