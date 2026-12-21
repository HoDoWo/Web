"use client";

import { DeviceFrame } from "../../_components/DeviceFrame";
import { ScreenImage, ScreenVideo } from "../../_components/DeviceFrameContent";
import type { StaticImageData } from "next/image";

export function DeviceMockup({
  image,
  src,
  alt,
  track,
  zoom,
  className = "",
}: {
  image?: StaticImageData;
  src?: string;
  alt: string;
  track?: string;
  zoom: number;
  className?: string;
}) {
  return (
    <DeviceFrame zoom={zoom} className={className}>
      {src ? <ScreenVideo src={src} label={alt} track={track} /> : <ScreenImage image={image!} alt={alt} sizes="412px" />}
    </DeviceFrame>
  );
}
