import type { Answers, FormField, Language } from "../types/form";
import { normalize, parseValue } from "./parsers";
export type Phase = "greeting" | "askField" | "awaitAnswer" | "confirm" | "next" | "review" | "done" | "explainRequest";
export type Conversation = { phase: Phase; index: number; pending: string; answers: Answers; reply: string };
export const initialConversation: Conversation = { phase: "greeting", index: 0, pending: "", answers: {}, reply: "" };
export function intent(text: string) {
  const value = normalize(text).replace(/[.,]+$/g, "").replace(/\s+/g, " ").trim();
  const rules = {
    confirm: /^(?:haan|han|ha|hanji|haanji|han ji|haan ji|हां|हाँ|हा|हांजी|हाँजी|हां जी|हाँ जी|sahi hai|सही है|yes|yeah|yep|theek hai|ठीक है)(?:[,\s]+(?:(?:it'?s|that'?s)\s+)?(?:correct|right|sahi hai|ठीक है))?$/,
    reject: /^(?:nahi|nahin|नहीं|गलत है|galat hai|change karo|no)(?:[,\s]+(?:it'?s\s+)?(?:wrong|incorrect|galat hai))?$/,
    explain: /kyun|matlab|explain|ye kya hai|क्यों|मतलब|क्या है/,
    skip: /^(skip|छोड़ो|chhodo)$/,
    repeat: /^(repeat|dobara|phir se|दोबारा|फिर से)$/,
    back: /^(back|pichla|पिछला)$/,
  };
  return Object.entries(rules).find(([, pattern]) => pattern.test(value))?.[0] ?? "answer";
}
export function advance(state: Conversation, input: string, fields: FormField[], lang: Language): Conversation {
  const hi = lang === "hi";
  const ask = (index: number): Conversation => ({ ...state, index, pending: "", phase: "awaitAnswer", reply: hi ? fields[index].labelHi + " बताइए।" : "Please tell me your " + fields[index].labelEn + "." });
  const review = (): Conversation => ({ ...state, phase: "review", pending: "", reply: hi ? "जवाब जाँचें। बदलाव के लिए फ़ील्ड का नाम कहें। पूरा करने के लिए हाँ कहें।" : "Review your answers. Say a field name to edit, or yes to finish." });
  const command = intent(input);
  const edit = fields.findIndex(field => [field.id, field.labelEn.toLowerCase(), field.labelHi].some(label => normalize(input).replace(/^edit\s+/, "") === label));
  if (edit >= 0 && (state.phase === "review" || /^edit\s/i.test(input))) return ask(edit);
  if (command === "back") return ask(Math.max(0, state.index - 1));
  if (state.phase === "greeting") return { ...ask(state.index), reply: (hi ? "नमस्ते। चलिए फ़ॉर्म भरें। " : "Hello. Let’s fill the form. ") + ask(state.index).reply };
  if (state.phase === "review") return command === "confirm" ? { ...state, phase: "done", reply: hi ? "समीक्षा पूरी हुई।" : "Review complete." } : review();
  if (state.phase === "done") return state;
  if (command === "explain") return { ...state, phase: "explainRequest", reply: (hi ? fields[state.index].explanationHi : fields[state.index].explanationEn) + " " + ask(state.index).reply, pending: "" };
  if (command === "repeat") return { ...state };
  if (command === "reject") return ask(state.index);
  if (command === "skip") return state.index + 1 < fields.length ? ask(state.index + 1) : review();
  if (state.phase === "confirm") {
    if (command !== "confirm") return { ...state, reply: hi ? `मुझे “${input}” सुनाई दिया। हाँ जी या नहीं कहें।` : `I heard “${input}”. Say yes, hanji, or no.` };
    const saved = { ...state, answers: { ...state.answers, [fields[state.index].id]: state.pending } };
    return advance({ ...saved, phase: "next" }, "", fields, lang);
  }
  if (state.phase === "next") return state.index + 1 < fields.length ? ask(state.index + 1) : review();
  const parsed = parseValue(fields[state.index], input);
  if (!parsed.value) {
    const field = fields[state.index];
    const format = field.id === "mobile"
      ? (hi ? "10 अंकों वाला मोबाइल नंबर बताइए। पहला अंक 6, 7, 8 या 9 होना चाहिए। " : "Please give a 10-digit Indian mobile number beginning with 6, 7, 8, or 9. ")
      : field.id === "ifsc"
        ? (hi ? "आईएफ़एससी में 4 अक्षर, फिर 0, फिर 6 अक्षर या अंक होते हैं। " : "An IFSC has four letters, then zero, then six letters or digits. ")
        : (hi ? "कृपया इस उदाहरण जैसा जवाब दें। " : "Please use this format. ");
    return { ...ask(state.index), reply: format + field.example };
  }
  return { ...state, phase: "confirm", pending: parsed.value, reply: hi ? fields[state.index].labelHi + " " + parsed.value + " है, सही है?" : fields[state.index].labelEn + " is " + parsed.value + ". Is that correct?" };
}
