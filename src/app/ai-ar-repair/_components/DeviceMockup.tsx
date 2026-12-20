"use client";

import { DeviceFrame } from "../../_components/DeviceFrame";
import { ScreenImage, ScreenVideo } from "../../_components/DeviceFrameContent";
import type { StaticImageData } from "next/image";

export function DeviceMockup({
  image,
  src,
  alt,
  zoom,
  className = "",
}: {
  image?: StaticImageData;
  src?: string;
  alt: string;
  zoom: number;
  className?: string;
}) {
  return (
    <DeviceFrame zoom={zoom} className={className}>
      {src ? <ScreenVideo src={src} label={alt} /> : <ScreenImage image={image!} alt={alt} sizes="412px" />}
    </DeviceFrame>
  );
}
