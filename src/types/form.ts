export type Language = "en" | "hi";

type FieldDetails = {
  id: string;
  labelEn: string;
  labelHi: string;
  explanationEn: string;
  explanationHi: string;
  example: string;
  exampleHi?: string;
  commonMistakes: string[];
  commonMistakesHi: string[];
  documentsNeeded: string[];
  documentsNeededHi: string[];
  required: boolean;
  inputMode?: "numeric" | "email";
  min?: number;
  max?: number;
};

export type FieldOption = { value: string; labelEn: string; labelHi: string };

export type FormField = FieldDetails & (
  | { type: "text" | "number" | "date"; options?: never }
  | { type: "select"; options: FieldOption[] }
);

export type ScholarshipForm = {
  titleEn: string;
  titleHi: string;
  fields: FormField[];
};

export type Answers = Partial<Record<string, string>>;
