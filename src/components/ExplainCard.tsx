import { BookOpenText, CircleAlert, FileText, Lightbulb } from "lucide-react";
import type { FormField, Language } from "@/types/form";

export function ExplainCard({ field, language, answer, offline }: { field: FormField; language: Language; answer?: string; offline?: boolean }) {
  const hindi = language === "hi";
  return (
    <section className="card explain-card" aria-labelledby="explain-title">
      <div className="card-heading explain-heading">
        <span className="icon-tile"><BookOpenText size={20} aria-hidden="true" /></span>
        <div>
          <h2 id="explain-title" tabIndex={-1}>{hindi ? "इस फ़ील्ड को समझें" : "Explain this field"}</h2>
          <p>{hindi ? field.labelHi : field.labelEn}</p>
        </div>
        {offline && <span className="helper-badge">{hindi ? "ऑफ़लाइन मदद" : "Offline helper"}</span>}
      </div>
      <div key={field.id} className="explain-body">
        <div className="meaning">
          <h3>{hindi ? "इसका क्या मतलब है" : "What it means"}</h3>
          <p aria-live="polite">{answer ?? (hindi ? field.explanationHi : field.explanationEn)}</p>
        </div>
        <div className="example">
          <Lightbulb size={17} aria-hidden="true" />
          <div>
            <h3>{hindi ? "उदाहरण" : "Example"}</h3>
            <p>{hindi ? field.exampleHi ?? field.example : field.example}</p>
          </div>
        </div>
        <div className="explain-detail">
          <CircleAlert size={17} aria-hidden="true" />
          <div>
            <h3>{hindi ? "आम गलतियाँ" : "Common mistakes"}</h3>
            <ul>{(hindi ? field.commonMistakesHi : field.commonMistakes).map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
        <div className="explain-detail">
          <FileText size={17} aria-hidden="true" />
          <div>
            <h3>{hindi ? "ज़रूरी दस्तावेज़" : "Documents needed"}</h3>
            <ul>{(hindi ? field.documentsNeededHi : field.documentsNeeded).map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  );
}
