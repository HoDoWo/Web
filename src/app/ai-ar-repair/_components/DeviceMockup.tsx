"use client";

import { DeviceFrame } from "../../_components/DeviceFrame";
import { ScreenImage } from "../../_components/DeviceFrameContent";
import type { StaticImageData } from "next/image";

export function DeviceMockup({
  image,
  alt,
  zoom,
  className = "",
}: {
  image: StaticImageData;
  alt: string;
  zoom: number;
  className?: string;
}) {
  return (
    <DeviceFrame zoom={zoom} className={className}>
      <ScreenImage image={image} alt={alt} sizes="412px" />
    </DeviceFrame>
  );
}
