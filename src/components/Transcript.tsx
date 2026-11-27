import { MessageSquareText } from "lucide-react";
import type { Language } from "@/types/form";

export type TranscriptEntry = { id: string; en: string; hi: string };

export function Transcript({ entries, language }: { entries: TranscriptEntry[]; language: Language }) {
  const hindi = language === "hi";
  return (
    <section className="transcript" aria-labelledby="transcript-title">
      <h3 id="transcript-title"><MessageSquareText size={16} aria-hidden="true" />{hindi ? "बातचीत का टेक्स्ट" : "Transcript"}</h3>
      <div aria-live="polite" aria-relevant="additions text" className="transcript-content">
        {entries.length > 0 ? (
          <ol>{entries.map((entry) => <li key={entry.id} lang={hindi ? "hi" : "hi-Latn"}>{hindi ? entry.hi : entry.en}</li>)}</ol>
        ) : (
          <p>{hindi ? "नमूना चलाएँ। बातचीत यहाँ दिखेगी।" : "Play the sample to see the conversation here."}</p>
        )}
      </div>
    </section>
  );
}
