import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { DeviceMockup } from "./_components/DeviceMockup";
import { Icon } from "../_components/Icon";
import { PublicFooter } from "../_components/PublicFooter";
import { PublicHeader } from "../_components/PublicHeader";
import { getLanguage } from "../_lib/language-server";
import { getMessages, type Messages } from "../_lib/messages";
import arControlsScreenshot from "../../../img/ar2.png";
import diagnosisScreenshot from "../../../img/diagnosis.png";
import describeScreenshot from "../../../img/describe.png";
import instructionsScreenshot from "../../../img/instructions.png";
import marketScreenshot from "../../../img/market.png";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLanguage();
  const messages = getMessages(lang);
  return { title: messages.aiArRepair.title, description: messages.aiArRepair.description };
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

function buildSteps(m: Messages["aiArRepair"]): Step[] {
  return [
    {
      id: "step-1",
      pill: m.step1Pill,
      pillClassName: "bg-primary-fixed text-on-primary-fixed",
      title: m.step1Title,
      text: m.step1Text,
      bullets: [
        { icon: "photo_camera", title: m.photoErrorRecognition, text: m.photoErrorRecognitionDesc },
        { icon: "schema", title: m.annotatedDiagrams, text: m.annotatedDiagramsDesc },
        { icon: "chat", title: m.plainLanguageSteps, text: m.plainLanguageStepsDesc },
      ],
      image: diagnosisScreenshot,
      imageAlt: m.imageAltDiagnosis,
      caption: m.captionDiagnosis,
    },
    {
      id: "step-2",
      pill: m.step2Pill,
      pillClassName: "bg-secondary-fixed text-on-secondary-fixed",
      title: m.step2Title,
      text: m.step2Text,
      bullets: [
        { icon: "view_in_ar", title: m.cameraInspection, text: m.cameraInspectionDesc },
        { icon: "fact_check", title: m.stepByStepGuidance, text: m.stepByStepGuidanceDesc },
        { icon: "handyman", title: m.guidanceWhileWorking, text: m.guidanceWhileWorkingDesc },
      ],
      image: arControlsScreenshot,
      imageAlt: m.imageAltArControls,
      caption: m.captionAr,
    },
  ];
}

type Capability = {
  icon: string;
  title: string;
  text: string;
  link?: { href: string; label: string };
  image?: StaticImageData;
  imageAlt?: string;
};

function buildCapabilities(m: Messages["aiArRepair"]): Capability[] {
  return [
    {
      icon: "photo_camera",
      title: m.photoToGuidance,
      text: m.photoToGuidanceDesc,
      image: describeScreenshot,
      imageAlt: m.imageAltDiagnosis,
    },
    {
      icon: "view_in_ar",
      title: m.cameraAssistedGuidance,
      text: m.cameraAssistedGuidanceDesc,
      image: instructionsScreenshot,
      imageAlt: m.imageAltArControls,
    },
    {
      icon: "build_circle",
      title: m.partMatchingMarketplace,
      text: m.partMatchingMarketplaceDesc,
      link: { href: "/marketplace", label: m.browseMarketplace },
      image: marketScreenshot,
      imageAlt: "Howdowo marketplace listings",
    },
  ];
}

export default async function AiArRepair() {
  const lang = await getLanguage();
  const messages = getMessages(lang);
  const m = messages.aiArRepair;
  const common = messages.common;
  const steps = buildSteps(m);
  const capabilities = buildCapabilities(m);
  return (
    <>
      <PublicHeader currentPath="ai-ar-repair" />

      <main className="w-full bg-surface pt-20">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-margin-desktop py-space-xl">
          <section className="grid grid-cols-1 items-center gap-space-xl pt-space-md lg:grid-cols-12">
            <div className="flex flex-col items-start gap-space-lg text-left lg:col-span-6">
              <div className="inline-flex items-center gap-space-xs rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-secondary-fixed">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary-container" />
                <span>{m.aiDiagnosticsAr}</span>
              </div>
              <h1 className="font-display-lg text-display-lg tracking-tight text-on-surface">
                {m.instantAiAr}
              </h1>
              <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
                {m.instantAiArDesc}
              </p>
              <div className="flex flex-wrap items-center gap-space-md pt-space-xs">
                <Link
                  className="inline-flex items-center justify-center gap-space-xs rounded-lg bg-primary-container px-space-xl py-3 font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary"
                  href="/#mobile-app"
                >
                  <Icon className="text-[20px]">download</Icon>
                  <span>{common.downloadApp}</span>
                </Link>
                <a
                  className="inline-flex items-center justify-center gap-space-xs rounded-lg border border-surface-container-high bg-surface-container-lowest px-space-lg py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low"
                  href="#workflow"
                >
                  <Icon className="text-primary-container text-[20px]">play_circle</Icon>
                  <span>{common.seeHowItWorks}</span>
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-space-lg pt-space-xs font-body-sm text-body-sm text-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <Icon className="text-primary-container text-[18px]">check_circle</Icon>
                  <span>{m.aiDiagnosisGuidance}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Icon className="text-primary-container text-[18px]">view_in_ar</Icon>
                  <span>{m.cameraAssistedAr}</span>
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-center py-space-md lg:col-span-6">
              <div
                aria-hidden="true"
                className="absolute inset-x-10 bottom-0 h-10 rounded-[100%] bg-inverse-surface/20 blur-2xl"
              />
              <div className="relative flex flex-wrap items-start justify-center gap-5 sm:gap-10">
                <DeviceMockup
                  src="/aichat.mp4"
                  alt={m.imageAltChat}
                  zoom={0.52}
                  className="z-10"
                />
                <DeviceMockup
                  src="/ar.mp4"
                  alt={m.imageAltArCore}
                  zoom={0.48}
                  className="z-0 translate-y-8"
                />
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-12 pt-space-lg" id="workflow">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-space-xs text-center">
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary-container">
                {m.twoStepWorkflow}
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                {m.fromErrorToRepair}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {m.workflowDesc}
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
                {m.keyCapabilities}
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                {m.builtForPrecision}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-space-lg md:grid-cols-3">
              {capabilities.map((capability) => (
                <div
                  className="flex flex-col gap-space-sm rounded-xl border border-surface-container-high/50 bg-surface-container-lowest p-space-lg shadow-sm"
                  key={capability.title}
                >
                  {capability.image ? (
                    <div className="relative h-[150px] overflow-hidden rounded-xl border border-surface-container-high/50 bg-surface-container-lowest mb-4">
                      <Image
                        src={capability.image}
                        alt={capability.imageAlt ?? capability.title}
                        fill
                        sizes="200px"
                        className="object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-container text-on-primary mb-4">
                      <Icon className="text-[24px]">{capability.icon}</Icon>
                    </div>
                  )}
                  <h3 className="font-title-lg text-title-lg text-on-surface">
                    {capability.title}
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {capability.text}
                  </p>
                  {capability.link ? (
                    <Link
                      className="inline-flex items-center gap-1 font-label-md text-label-md font-bold text-primary-container hover:text-primary mt-2"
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

      <PublicFooter currentPath="ai-ar-repair" />
    </>
  );
}
