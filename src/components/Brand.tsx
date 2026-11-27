import { AudioLines } from "lucide-react";
import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="BoloForm home">
      <span className="brand-mark"><AudioLines size={19} aria-hidden="true" /></span>
      Bolo<span className="brand-form">Form</span>
    </Link>
  );
}
