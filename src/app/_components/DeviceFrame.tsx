"use client";

import { CustomMockFrame } from "react-mockframe";
import type { ReactNode } from "react";

// Screenshot aspect ratio ~0.545 (e.g., 445×817).
// Narrower screen for more realistic phone proportions: 370×756 = 0.489.
const SCREEN_WIDTH = 370;
const SCREEN_HEIGHT = 756;
const BEZEL = 20;
// Modern Android radii: outer ~74px (Pixel 10), screen ~50px.
// Scaled proportionally for our shorter frame.
const BORDER_RADIUS = 68;
const SCREEN_BORDER_RADIUS = 46;
const BEZEL_COLOR = "#101216";
const SCREEN_COLOR = "#fff";

// Camera punch-hole: centered, 12px from top of screen area, 6px radius.
const CAMERA_TOP = 12;
const CAMERA_SIZE = 12;
// Earpiece: centered, 2px tall, 40px wide, 8px from top.
const EARPIECE_TOP = 8;
const EARPIECE_HEIGHT = 2;
const EARPIECE_WIDTH = 40;

// Side buttons (right edge): power + volume rocker.
// Power: 36px tall, 3px wide, centered vertically.
// Volume: two 36px buttons, 8px gap, 3px wide, above/below power.
const BUTTON_WIDTH = 3;
const BUTTON_HEIGHT = 36;
const BUTTON_GAP = 8;
const POWER_CENTER_Y = SCREEN_HEIGHT / 2; // vertically centered
const VOLUME_UP_CENTER_Y = POWER_CENTER_Y - BUTTON_HEIGHT - BUTTON_GAP;
const VOLUME_DOWN_CENTER_Y = POWER_CENTER_Y + BUTTON_HEIGHT + BUTTON_GAP;
const BUTTON_RIGHT_OFFSET = 1; // 1px into bezel from right edge
const BUTTON_RADIUS = 2;

export function DeviceFrame({
  children,
  zoom,
  className = "",
}: {
  children: ReactNode;
  zoom: number;
  className?: string;
}) {
  const frameWidth = SCREEN_WIDTH + BEZEL * 2;
  const frameHeight = SCREEN_HEIGHT + BEZEL * 2;

  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{
        width: Math.round(frameWidth * zoom),
        height: Math.round(frameHeight * zoom),
        filter: "drop-shadow(0 28px 32px rgba(10, 15, 35, 0.38)) drop-shadow(0 8px 16px rgba(10, 15, 35, 0.22))",
      }}
    >
      <CustomMockFrame
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        bezelWidth={BEZEL}
        borderRadius={BORDER_RADIUS}
        screenBorderRadius={SCREEN_BORDER_RADIUS}
        bezelColor={BEZEL_COLOR}
        screenColor={SCREEN_COLOR}
        zoom={zoom}
        style={{ transformOrigin: "top left" }}
      >
        {children}
      </CustomMockFrame>

      {/* Camera punch-hole */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          top: Math.round((BEZEL + CAMERA_TOP) * zoom),
          width: Math.round(CAMERA_SIZE * zoom),
          height: Math.round(CAMERA_SIZE * zoom),
          borderRadius: "9999px",
          background: "radial-gradient(circle at 30% 30%, #2a2c3c 0%, #15161f 40%, #0b0b0c 70%, #000)",
          boxShadow:
            "inset 0 1px 2px rgba(255,255,255,0.08), " +
            "0 1px 3px rgba(0,0,0,0.5), " +
            "0 0 0 1px rgba(255,255,255,0.04)",
        }}
      >
        {/* Lens reflection */}
        <div
          className="absolute"
          style={{
            top: Math.round(2 * zoom),
            left: Math.round(2 * zoom),
            width: Math.round(4 * zoom),
            height: Math.round(4 * zoom),
            borderRadius: "9999px",
            background: "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 70%)",
          }}
        />
      </div>

      {/* Earpiece grille */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          top: Math.round((BEZEL + EARPIECE_TOP) * zoom),
          width: Math.round(EARPIECE_WIDTH * zoom),
          height: Math.round(EARPIECE_HEIGHT * zoom),
          borderRadius: Math.round(EARPIECE_HEIGHT * zoom / 2),
          background:
            "repeating-linear-gradient(90deg, #1a1c20, #1a1c20 2px, #0d0e10 2px, #0d0e10 4px)",
          opacity: 0.6,
        }}
      />

      {/* Right-side buttons: power + volume */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0"
        style={{
          top: Math.round((BEZEL + POWER_CENTER_Y - BUTTON_HEIGHT / 2) * zoom),
          right: Math.round(BUTTON_RIGHT_OFFSET * zoom),
          width: Math.round(BUTTON_WIDTH * zoom),
          height: Math.round(BUTTON_HEIGHT * zoom),
          borderRadius: Math.round(BUTTON_RADIUS * zoom),
          background: "linear-gradient(180deg, #1e2024, #121418)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.08), " +
            "inset 0 -1px 0 rgba(0,0,0,0.3), " +
            "0 1px 2px rgba(0,0,0,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0"
        style={{
          top: Math.round((BEZEL + VOLUME_UP_CENTER_Y - BUTTON_HEIGHT / 2) * zoom),
          right: Math.round(BUTTON_RIGHT_OFFSET * zoom),
          width: Math.round(BUTTON_WIDTH * zoom),
          height: Math.round(BUTTON_HEIGHT * zoom),
          borderRadius: Math.round(BUTTON_RADIUS * zoom),
          background: "linear-gradient(180deg, #1e2024, #121418)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.08), " +
            "inset 0 -1px 0 rgba(0,0,0,0.3), " +
            "0 1px 2px rgba(0,0,0,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0"
        style={{
          top: Math.round((BEZEL + VOLUME_DOWN_CENTER_Y - BUTTON_HEIGHT / 2) * zoom),
          right: Math.round(BUTTON_RIGHT_OFFSET * zoom),
          width: Math.round(BUTTON_WIDTH * zoom),
          height: Math.round(BUTTON_HEIGHT * zoom),
          borderRadius: Math.round(BUTTON_RADIUS * zoom),
          background: "linear-gradient(180deg, #1e2024, #121418)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.08), " +
            "inset 0 -1px 0 rgba(0,0,0,0.3), " +
            "0 1px 2px rgba(0,0,0,0.4)",
        }}
      />

      {/* Subtle screen gloss (top highlight) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: Math.round(SCREEN_BORDER_RADIUS * zoom),
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 35%)",
        }}
      />

      {/* Thin screen inner shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: Math.round(SCREEN_BORDER_RADIUS * zoom),
          boxShadow:
            "inset 0 1px 1px rgba(0,0,0,0.15), inset 0 -1px 1px rgba(255,255,255,0.02)",
        }}
      />

      {/* Slight media perspective deformation for realism */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: Math.round(SCREEN_BORDER_RADIUS * zoom),
          transform:
            "perspective(800px) rotateX(1.5deg) scale(1.005)",
          transformOrigin: "center top",
        }}
      />
    </div>
  );
}
