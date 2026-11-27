import type { Language } from "@/types/form";

export function ProgressBar({ completed, total, language }: {
  completed: number;
  total: number;
  language: Language;
}) {
  const hindi = language === "hi";
  return (
    <div className="progress">
      <div className="progress-label">
        <span id="progress-label">{hindi ? "फ़ॉर्म की प्रगति" : "Form progress"}</span>
        <span>{hindi ? `${total} में से ${completed} भरे` : `${completed} of ${total} filled`}</span>
      </div>
      <progress aria-labelledby="progress-label" value={completed} max={total} />
    </div>
  );
}
