"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { FormField, Language } from "@/types/form";

export function FieldRow({ field, value, active, language, onActivate, onChange, aiAssisted }: {
  field: FormField;
  value: string;
  active: boolean;
  language: Language;
  onActivate: () => void;
  onChange: (value: string) => void;
  aiAssisted?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (field.type !== "text" || document.activeElement?.id === `field-${field.id}` || reduced || !value) {
      const update = setTimeout(() => setDisplayValue(value), 0);
      return () => clearTimeout(update);
    }
    let length = 0;
    const timer = setInterval(() => {
      length += 1;
      setDisplayValue(value.slice(0, length));
      if (length >= value.length) clearInterval(timer);
    }, 22);
    return () => clearInterval(timer);
  }, [value, field.id, field.type]);
  const hindi = language === "hi";
  const props = {
    id: `field-${field.id}`,
    value: field.type === "text" ? displayValue : value,
    required: field.required,
    onFocus: onActivate,
  };
  return (
    <div className="field-row" data-active={active} data-filled={Boolean(value.trim())}>
      <div className="field-label">
        <label htmlFor={props.id}>
          {hindi ? field.labelHi : field.labelEn}{field.required && <span className="required-mark" aria-hidden="true"> *</span>}
        </label>
        {active && <span className="active-label"><span />{hindi ? "अभी चुना गया" : "Active field"}</span>}
        {!active && value.trim() && <Check size={16} className="field-check" aria-label={hindi ? "भरा गया" : "Filled"} />}
        {aiAssisted && <span className="helper-badge">{hindi ? "AI की मदद से" : "AI-assisted"}</span>}
      </div>
      {field.type === "select" ? (
        <div className="select-wrap">
          <select {...props} onChange={(event) => { setDisplayValue(event.target.value); onChange(event.target.value); }}>
            <option value="">{hindi ? "श्रेणी चुनें" : "Select a category"}</option>
            {field.options.map((option) => <option key={option.value} value={option.value}>{hindi ? option.labelHi : option.labelEn}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      ) : (
        <input
          {...props}
          type={field.type}
          inputMode={field.inputMode}
          min={field.min}
          max={field.max}
          step={field.type === "number" ? "any" : undefined}
          autoComplete="off"
          placeholder={field.type === "date" ? undefined : hindi ? "यहाँ लिखें" : "Type here"}
          onChange={(event) => { setDisplayValue(event.target.value); onChange(event.target.value); }}
        />
      )}
      {active && <a className="mobile-field-help field-help-link" href="#explain-title">{hindi ? "इस फ़ील्ड की मदद" : "Help with this field"}</a>}
    </div>
  );
}
