import { Languages } from "lucide-react";
import type { Language } from "@/types/form";

export function LanguageToggle({ language, onChange }: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div className="language-toggle" role="group" aria-label={language === "hi" ? "इंटरफ़ेस की भाषा" : "Interface language"}>
      <Languages size={17} aria-hidden="true" />
      <button type="button" aria-pressed={language === "en"} onClick={() => onChange("en")} lang="en">English</button>
      <button type="button" aria-pressed={language === "hi"} onClick={() => onChange("hi")} lang="hi">हिन्दी</button>
    </div>
  );
}
