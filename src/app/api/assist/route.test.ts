import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function request(body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/assist", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "192.0.2.10" },
    body: JSON.stringify(body),
  });
}

it("uses local field guidance when no key is configured", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("GEMINI_MODEL", "");
  const client = vi.fn();
  vi.stubGlobal("fetch", client);
  const response = await POST(request({ mode: "explain", fieldId: "full-name", question: "What does this mean?", language: "en" }));
  const body = await response.json() as { answer: string; source: string };
  expect(response.status).toBe(200);
  expect(body.source).toBe("offline");
  expect(body.answer).toContain("Class 12 marksheet");
  expect(client).not.toHaveBeenCalled();
});

it("falls back when the model returns invalid extract JSON", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test-only-key");
  vi.stubEnv("GEMINI_MODEL", "test-only-model");
  const client = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: '{"value":123,"confidence":0.9,"reason":"invalid"}' }] } }] }),
  });
  vi.stubGlobal("fetch", client);
  const response = await POST(request({ mode: "extract", fieldId: "family-income", fieldType: "number", rawTranscript: "10 lakhs", language: "en" }));
  const body = await response.json() as { value: string; source: string };
  expect(body).toMatchObject({ value: "1000000", source: "offline" });
  expect(client).toHaveBeenCalledOnce();
});
