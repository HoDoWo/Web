import Image, { type StaticImageData } from "next/image";

// Content rendered inside a DeviceFrame screen area.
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
    <div className="relative h-full w-full px-[4%]">
      <Image
        src={image}
        alt={alt}
        fill
        sizes={sizes}
        className="object-fill"
      />
    </div>
  );
}

export function ScreenVideo({ src = "/part.mp4", label, track = "/captions/part.vtt" }: { src?: string; label: string; track?: string }) {
  return (
    <div className="relative h-full w-full px-[4%]">
      <video
        src={src}
        className="absolute inset-0 h-full w-full object-fill"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-label={label}
      >
        <track kind="captions" src={track} srcLang="en" label="English" default />
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
