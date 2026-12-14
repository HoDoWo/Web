"use client";

import Image, { type StaticImageData } from "next/image";
import { DeviceFrame } from "../../_components/DeviceFrame";
import type { DeviceColor } from "react-mockframe";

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
      <div className="relative h-full w-full">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="412px"
          className="object-cover object-top"
        />
      </div>
    </DeviceFrame>
  );
}
