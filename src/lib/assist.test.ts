import { describe, expect, it, vi } from "vitest";
import scholarship from "../data/forms/scholarship.json";
import type { ScholarshipForm } from "../types/form";
import { localExplanation, validateExtractedValue, withFallback } from "./assist";

const fields = (scholarship as ScholarshipForm).fields;
const mobile = fields.find(field => field.id === "mobile")!;

describe("extract response validation", () => {
  it("accepts and normalizes a valid value", () => {
    expect(validateExtractedValue({ value: "+91 9876543210", confidence: 0.9, reason: "Digits heard." }, mobile))
      .toEqual({ value: "9876543210", confidence: 0.9, reason: "Digits heard." });
  });
  it.each([
    { value: "123", confidence: 0.9, reason: "Invalid number." },
    { value: "9876543210", confidence: 1.5, reason: "Invalid confidence." },
    { value: "9876543210", confidence: 0.4, reason: "Uncertain." },
    { value: "9876543210", confidence: 0.9, reason: "Extra field.", extra: true },
    { value: 9876543210, confidence: 0.9, reason: "Wrong type." },
    null,
  ])("rejects invalid model output %#", output => {
    expect(validateExtractedValue(output, mobile)).toBeNull();
  });
});
it("falls back when the mocked Gemini client fails", async () => {
  const client = vi.fn().mockRejectedValue(new Error("Unavailable"));
  const fallback = { value: "9876543210", confidence: 0.85, reason: "Parsed locally." };
  expect(await withFallback(client, fallback)).toEqual({ result: fallback, source: "offline" });
  expect(client).toHaveBeenCalledOnce();
});
it("uses the field JSON for local explanation", () => {
  expect(localExplanation(mobile, "hi")).toBe(mobile.explanationHi);
});
