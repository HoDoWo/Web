import Image, { type StaticImageData } from "next/image";

// Content rendered inside a DeviceFrame screen area.
// Both helpers fill the screen so images/videos match the device frame.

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

export function ScreenVideo({ label }: { label: string }) {
  return (
    <div className="relative h-full w-full px-[4%]">
      <video
        src="/part.mp4"
        className="absolute inset-0 h-full w-full object-fill"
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
