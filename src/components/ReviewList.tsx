import { Check, ClipboardCheck, Copy, FlaskConical, Pencil, RotateCcw } from "lucide-react";
import type { Answers, FormField, Language } from "@/types/form";

function displayAnswer(field: FormField, value: string, language: Language) {
  if (field.type === "date") {
    const date = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", { dateStyle: "long" }).format(date);
    }
  }
  const option = field.options?.find((option) => option.value === value);
  if (option) return language === "hi" ? option.labelHi : option.labelEn;
  return value;
}

export function ReviewList({ fields, answers, language, onEdit, onBack, onComplete, onStartOver, onCopy, copyStatus, done }: {
  fields: FormField[];
  answers: Answers;
  language: Language;
  onEdit: (id: string) => void;
  onBack: () => void;
  onComplete: () => void;
  onStartOver: () => void;
  onCopy: () => void;
  copyStatus: string;
  done: boolean;
}) {
  const hindi = language === "hi";
  return (
    <section className="card review-card" aria-labelledby="review-title">
      <span className="badge sample-badge inline-sample"><FlaskConical size={13} aria-hidden="true" />{hindi ? "डेमो के लिए नमूना फ़ॉर्म" : "Sample form for demo"}</span>
      <div className="card-heading">
        <span className="icon-tile"><ClipboardCheck size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="review-title" tabIndex={-1}>{hindi ? "अपने जवाब देखें" : "Review your answers"}</h2>
          <p>{done ? (hindi ? "समीक्षा पूरी हुई। आप चाहें तो जवाब बदल सकते हैं।" : "Review complete. You can still edit your answers.") : (hindi ? "हर जवाब जाँचें और ज़रूरत होने पर उसे बदलें।" : "Check each answer and edit it if needed.")}</p>
        </div>
      </div>
      {done && (
        <div className="completion-state" role="status">
          <span className="completion-icon"><Check size={24} aria-hidden="true" /></span>
          <div>
            <h3 id="completion-title" tabIndex={-1}>{hindi ? "आपका फ़ॉर्म समीक्षा के लिए तैयार है" : "Your form is ready to review"}</h3>
            <p>{hindi ? "जमा करने से पहले हर जानकारी आधिकारिक स्रोत से जाँचें।" : "Verify everything against the official source before submitting."}</p>
          </div>
        </div>
      )}
      <dl className="review-list">
        {fields.map((field) => {
          const label = hindi ? field.labelHi : field.labelEn;
          const value = answers[field.id]?.trim();
          return (
            <div className="review-row" key={field.id}>
              <dt>{label}</dt>
              <dd className={!value ? "empty-answer" : undefined}>
                {value ? displayAnswer(field, value, language) : hindi ? "खाली" : "Unanswered"}
              </dd>
              <dd>
                <button type="button" className="edit-button" onClick={() => onEdit(field.id)} aria-label={hindi ? `${label} बदलें` : `Edit ${label}`}>
                  <Pencil size={15} aria-hidden="true" />{hindi ? "बदलें" : "Edit"}
                </button>
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="form-actions">
        <button type="button" className="button button-outline" onClick={onBack}>{hindi ? "फ़ॉर्म पर लौटें" : "Back to form"}</button>
        {!done && <button type="button" className="button button-primary" onClick={onComplete}>{hindi ? "समीक्षा पूरी करें" : "Finish review"}</button>}
        {done && <button type="button" className="button button-outline" onClick={onCopy}><Copy size={16} aria-hidden="true" />{hindi ? "सारांश कॉपी करें" : "Copy summary"}</button>}
        {done && <button type="button" className="button button-primary" onClick={onStartOver}><RotateCcw size={16} aria-hidden="true" />{hindi ? "फिर से शुरू करें" : "Start over"}</button>}
      </div>
      <p className="copy-status" role="status" aria-live="polite">{copyStatus}</p>
    </section>
  );
}
