"use client";

import { MockFrame } from "react-mockframe";
import type { DeviceColor } from "react-mockframe";
import "react-mockframe/styles/mockframe-android.css";
import type { ReactNode } from "react";

// Pixel 10 layout box optimized for screenshot aspect ratios:
// Screen: 412x810 + 21.5px top/bottom bezels = 455x853.
const FRAME_WIDTH = 455;
const FRAME_HEIGHT = 853;

export function DeviceFrame({
  children,
  zoom,
  color = "obsidian",
  className = "",
}: {
  children: ReactNode;
  zoom: number;
  color?: DeviceColor<"Pixel 10">;
  className?: string;
}) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{
        width: Math.round(FRAME_WIDTH * zoom),
        height: Math.round(FRAME_HEIGHT * zoom),
        filter: "drop-shadow(0 24px 28px rgba(10, 15, 35, 0.35))",
      }}
    >
      <MockFrame
        device="Pixel 10"
        color={color}
        zoom={zoom}
        style={{ transformOrigin: "top left" }}
      >
        <div className="relative w-[412px] h-[810px] overflow-hidden rounded-[36px]">
          {children}
        </div>
      </MockFrame>
    </div>
  );
}
