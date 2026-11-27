import { ClipboardCheck, FileText, FlaskConical } from "lucide-react";
import { FieldRow } from "./FieldRow";
import { ProgressBar } from "./ProgressBar";
import type { Answers, Language, ScholarshipForm } from "@/types/form";

export function FormCard({ form, answers, completed, activeId, language, onActivate, onChange, onReview, aiFields }: {
  form: ScholarshipForm;
  answers: Answers;
  completed: number;
  activeId: string;
  language: Language;
  onActivate: (id: string) => void;
  onChange: (id: string, value: string) => void;
  onReview: () => void;
  aiFields?: Record<string, boolean>;
}) {
  const hindi = language === "hi";
  return (
    <section className="card form-card" aria-labelledby="form-title">
      <span className="badge sample-badge inline-sample"><FlaskConical size={13} aria-hidden="true" />{hindi ? "डेमो के लिए नमूना फ़ॉर्म" : "Sample form for demo"}</span>
      <div className="form-heading">
        <div className="card-heading">
          <span className="icon-tile"><FileText size={21} aria-hidden="true" /></span>
          <div>
            <h2 id="form-title">{hindi ? form.titleHi : form.titleEn}</h2>
            <p>{hindi ? "अभ्यास के लिए केवल काल्पनिक जानकारी भरें।" : "Use fictional details to practice filling the form."}</p>
          </div>
        </div>
        <ProgressBar total={form.fields.length} completed={completed} language={language} />
      </div>
      <div className="fields">
        {form.fields.map((field) => (
          <FieldRow
            key={field.id}
            field={field}
            value={answers[field.id] ?? ""}
            active={activeId === field.id}
            language={language}
            onActivate={() => onActivate(field.id)}
            onChange={(value) => onChange(field.id, value)}
            aiAssisted={aiFields?.[field.id]}
          />
        ))}
      </div>
      <div className="form-actions">
        <button type="button" className="button button-primary" onClick={onReview}>
          <ClipboardCheck size={18} aria-hidden="true" />
          {hindi ? "जवाबों की समीक्षा करें" : "Review answers"}
        </button>
      </div>
    </section>
  );
}
