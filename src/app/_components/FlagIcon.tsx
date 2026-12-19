import type { FlagCode } from "../_lib/i18n";

type FlagIconProps = {
  code: FlagCode;
  className?: string;
};

function FlagArtwork({ code }: { code: FlagCode }) {
  switch (code) {
    case "us":
      return (
        <>
          <rect width="24" height="18" fill="#B22234" />
          {[1, 3, 5, 7, 9, 11].map((i) => (
            <rect key={i} y={(i * 18) / 13} width="24" height={18 / 13} fill="#fff" />
          ))}
          <rect width="10.5" height={(7 * 18) / 13} fill="#3C3B6E" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2].map((col) => (
              <circle key={`${row}-${col}`} cx={1.9 + col * 3.4} cy={1.7 + row * 2.1} r="0.75" fill="#fff" />
            ))
          )}
        </>
      );
    case "es":
      return (
        <>
          <rect width="24" height="18" fill="#AA151B" />
          <rect y="4.5" width="24" height="9" fill="#F1BF00" />
        </>
      );
    case "cat":
      return (
        <>
          <rect width="24" height="18" fill="#FCDD09" />
          {[1, 3, 5, 7].map((i) => (
            <rect key={i} y={i * 2} width="24" height="2" fill="#DA291C" />
          ))}
        </>
      );
    case "de":
      return (
        <>
          <rect width="24" height="6" fill="#000" />
          <rect y="6" width="24" height="6" fill="#DD0000" />
          <rect y="12" width="24" height="6" fill="#FFCC00" />
        </>
      );
    case "fr":
      return (
        <>
          <rect width="8" height="18" fill="#0055A4" />
          <rect x="8" width="8" height="18" fill="#fff" />
          <rect x="16" width="8" height="18" fill="#EF4135" />
        </>
      );
    case "it":
      return (
        <>
          <rect width="8" height="18" fill="#009246" />
          <rect x="8" width="8" height="18" fill="#fff" />
          <rect x="16" width="8" height="18" fill="#CE2B37" />
        </>
      );
  }
}

export function FlagIcon({ code, className = "" }: FlagIconProps) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/15 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 18" className="block h-[14px] w-[19px]" focusable="false" role="presentation">
        <FlagArtwork code={code} />
      </svg>
    </span>
  );
}
