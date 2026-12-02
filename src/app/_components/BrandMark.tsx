import Image from "next/image";
import logo from "../../../img/logo.png";

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Image
      src={logo}
      alt=""
      className={`block shrink-0 object-contain ${className}`}
    />
  );
}
