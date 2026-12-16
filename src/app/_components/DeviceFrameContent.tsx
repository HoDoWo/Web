import Image, { type StaticImageData } from "next/image";

// Content rendered inside a DeviceFrame screen area.
// Uses object-contain object-top with exact surface background so screenshots
// fit the screen width without horizontal zoom-in or edge cropping.

export function ScreenImage({
  image,
  alt,
  sizes,
}: {
  image: StaticImageData;
  alt: string;
  sizes: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f8f9ff]">
      <Image
        src={image}
        alt={alt}
        fill
        sizes={sizes}
        className="object-contain object-top"
      />
    </div>
  );
}

export function ScreenVideo({ label }: { label: string }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f8f9ff]">
      <video
        src="/part.mp4"
        className="absolute inset-0 h-full w-full object-contain object-top"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label={label}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
