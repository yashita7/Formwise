import type { FormField } from "@/types/form";
import { parseValue } from "./parsers";

export type ExtractedValue = { value: string; confidence: number; reason: string };

export function validateExtractedValue(input: unknown, field: FormField): ExtractedValue | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const result = input as Record<string, unknown>;
  if (Object.keys(result).sort().join(",") !== "confidence,reason,value") return null;
  if (typeof result.value !== "string" || result.value.length > 160 ||
      typeof result.confidence !== "number" || !Number.isFinite(result.confidence) ||
      result.confidence < 0 || result.confidence > 1 ||
      typeof result.reason !== "string" || result.reason.length > 160) return null;
  const parsed = parseValue(field, result.value);
  if (!parsed.value || result.confidence < 0.6) return null;
  return { value: parsed.value, confidence: result.confidence, reason: result.reason };
}

export function localExplanation(field: FormField, language: "en" | "hi"): string {
  return language === "hi" ? field.explanationHi : field.explanationEn;
}

export async function withFallback<T>(work: () => Promise<T>, fallback: T): Promise<{ result: T; source: "ai" | "offline" }> {
  try {
    return { result: await work(), source: "ai" };
  } catch {
    return { result: fallback, source: "offline" };
  }
}
