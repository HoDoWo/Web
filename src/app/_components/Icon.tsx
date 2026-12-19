export function Icon({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  return (
    <span translate="no" className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}
