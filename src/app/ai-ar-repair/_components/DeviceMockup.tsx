"use client";

import { DeviceFrame } from "../../_components/DeviceFrame";
import { ScreenImage } from "../../_components/DeviceFrameContent";
import type { DeviceColor } from "react-mockframe";
import type { StaticImageData } from "next/image";

// Pixel 10 layout box: 412x924 screen + 21.5px bezel on every side.

export function DeviceMockup({
  image,
  alt,
  color,
  zoom,
  className = "",
}: {
  image: StaticImageData;
  alt: string;
  color: DeviceColor<"Pixel 10">;
  zoom: number;
  className?: string;
}) {
  return (
    <DeviceFrame zoom={zoom} color={color} className={className}>
      <ScreenImage image={image} alt={alt} sizes="412px" />
    </DeviceFrame>
  );
}
