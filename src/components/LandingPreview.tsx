"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, FileText } from "lucide-react";
import { Orb } from "./Orb";

const rows = [
  { label: "Full name", value: "Aarohi Verma", at: 0.12 },
  { label: "Father’s name", value: "Rohan Verma", at: 0.32 },
  { label: "Date of birth", value: "14 June 2007", at: 0.52 },
];

export function LandingPreview() {
  const reduceMotion = useReducedMotion();

  return (
    <figure className="preview" aria-label="Animated example of three fictional scholarship answers filling in">
      <div className="preview-paper" aria-hidden="true">
        <div className="preview-heading">
          <span className="icon-tile"><FileText size={20} /></span>
          <div><strong>Scholarship application</strong><span>Sample form for demo</span></div>
        </div>
        {rows.map((row) => (
          <div className="preview-row" key={row.label}>
            <span>{row.label}</span>
            <div className="preview-answer">
              <motion.div
                className="preview-value"
                initial={{ opacity: 1, y: 0 }}
                animate={reduceMotion ? { opacity: 1, y: 0 } : { opacity: [0, 0, 1, 1, 0, 0], y: [3, 3, 0, 0, 0, 3] }}
                transition={reduceMotion ? { duration: 0 } : { duration: 7.5, times: [0, row.at, row.at + 0.045, 0.87, 0.92, 1], repeat: Infinity }}
              >
                {row.value}<Check size={16} />
              </motion.div>
            </div>
          </div>
        ))}
      </div>
      <figcaption className="preview-assistant" aria-hidden="true">
        <Orb state="listening" />
        <strong>Bolo assistant</strong>
        <span><i /> Demo preview</span>
      </figcaption>
    </figure>
  );
}
