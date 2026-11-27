import { NextRequest, NextResponse } from "next/server";
import scholarship from "../../../data/forms/scholarship.json";
import { localExplanation, validateExtractedValue, withFallback } from "../../../lib/assist";
import { parseValue } from "../../../lib/parsers";
import type { ScholarshipForm } from "../../../types/form";

export const runtime = "nodejs";

const fields = (scholarship as ScholarshipForm).fields;
const attempts = new Map<string, { count: number; reset: number }>();
const windowMs = 60_000;
const limit = 20;
const systemInstruction = "You assist with a SAMPLE scholarship form. Use only the supplied field data or transcript. Never give legal advice, invent eligibility or legal rules, claim to submit anything, or request or store personal data beyond the single field being processed. If the answer is outside the supplied field data, say you are unsure and direct the user to the official source.";

type GeminiResponse = { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

async function generate(prompt: string, json: boolean): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model) throw new Error("Gemini is not configured");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 240,
        ...(json ? {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              value: { type: "STRING" },
              confidence: { type: "NUMBER" },
              reason: { type: "STRING" },
            },
            required: ["value", "confidence", "reason"],
            propertyOrdering: ["value", "confidence", "reason"],
          },
        } : {}),
      },
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error("Gemini request failed");
  const payload = await response.json() as GeminiResponse;
  const text = payload.candidates?.[0]?.content?.parts?.map(part => part.text ?? "").join("").trim();
  if (!text) throw new Error("Empty Gemini response");
  return text;
}

function limited(ip: string): boolean {
  const now = Date.now();
  if (attempts.size > 1000) {
    for (const [address, entry] of attempts) if (entry.reset <= now) attempts.delete(address);
  }
  const entry = attempts.get(ip);
  if (!entry || entry.reset <= now) {
    attempts.set(ip, { count: 1, reset: now + windowMs });
    return false;
  }
  entry.count++;
  return entry.count > limit;
}

function validText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 2048) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid request");
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const field = fields.find(item => item.id === body.fieldId);
  if (!field || (body.language !== "en" && body.language !== "hi")) {
    return NextResponse.json({ error: "Invalid field or language." }, { status: 400 });
  }
  if (body.mode === "explain") {
    if (!validText(body.question, 280)) return NextResponse.json({ error: "Invalid question." }, { status: 400 });
    const fallback = localExplanation(field, body.language);
    if (/\b(?:eligib(?:le|ility)|legal|law|deadline|last date|government rule|qualified)\b|पात्रता|कानून|अंतिम तिथि/i.test(body.question)) {
      return NextResponse.json({
        answer: body.language === "hi" ? "मुझे इस नियम के बारे में पक्का नहीं पता। कृपया आधिकारिक स्रोत देखें।" : "I'm not sure about that rule. Please check the official source.",
        source: "offline",
      });
    }
    const response = await withFallback(async () => {
      const prompt = JSON.stringify({
        task: "Answer the question in at most three short sentences. Use Hindi Devanagari if language is hi. If the question is Hinglish in Latin letters, use Hinglish in Latin letters. Stay within this field data. If uncertain, say so and advise checking the official source.",
        language: body.language,
        question: body.question,
        field: { labelEn: field.labelEn, labelHi: field.labelHi, explanationEn: field.explanationEn, explanationHi: field.explanationHi, example: field.example, commonMistakes: field.commonMistakes, commonMistakesHi: field.commonMistakesHi, documentsNeeded: field.documentsNeeded, documentsNeededHi: field.documentsNeededHi },
      });
      const text = await generate(prompt, false);
      if (text.length > 600 || text.split(/[.!?।]+/).filter(Boolean).length > 3) throw new Error("Invalid explanation");
      return text;
    }, fallback);
    return NextResponse.json({ answer: response.result, source: response.source });
  }
  if (body.mode === "extract") {
    if (body.fieldType !== field.type || !validText(body.rawTranscript, 320)) {
      return NextResponse.json({ error: "Invalid field type or transcript." }, { status: 400 });
    }
    const fallback = parseValue(field, body.rawTranscript);
    const response = await withFallback(async () => {
      const prompt = JSON.stringify({
        task: "Clean this one spoken field answer. Return only JSON with value, confidence from 0 to 1, and a short reason. Do not infer missing personal details. Use the supplied field format.",
        fieldId: field.id, fieldType: field.type, label: field.labelEn, options: field.options, transcript: body.rawTranscript,
      });
      const parsed = validateExtractedValue(JSON.parse(await generate(prompt, true)), field);
      if (!parsed) throw new Error("Invalid extracted value");
      return parsed;
    }, { value: fallback.value, confidence: fallback.confidence, reason: fallback.value ? "Parsed locally." : "Could not parse this answer." });
    return NextResponse.json({ ...response.result, source: response.source });
  }
  return NextResponse.json({ error: "Invalid mode." }, { status: 400 });
}
