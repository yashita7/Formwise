import type { Metadata } from "next";
import { Suspense } from "react";
import { Workspace } from "@/components/Workspace";

export const metadata: Metadata = {
  title: "Sample scholarship form",
  description: "Practice filling a sample scholarship form with plain-language guidance in Hindi and English.",
  openGraph: { title: "BoloForm — Sample scholarship form", description: "Practice filling a sample form with clear guidance in Hindi and English." },
};

export default function FillPage() {
  return <Suspense><Workspace /></Suspense>;
}
