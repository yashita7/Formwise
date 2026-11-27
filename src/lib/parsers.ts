import type { FormField } from "../types/form";
export type Parsed = { value: string; confidence: number; needsConfirmation: boolean };
const groups = ["zero shunya शून्य", "one ek एक", "two do दो", "three teen तीन", "four chaar char चार", "five paanch panch पाँच पांच", "six chhe chhah छह", "seven saat सात", "eight aath आठ", "nine nau नौ", "ten das दस", "eleven gyarah ग्यारह", "twelve barah बारह", "thirteen terah तेरह", "fourteen chaudah चौदह", "fifteen pandrah पंद्रह पन्द्रह", "sixteen solah सोलह", "seventeen satrah सत्रह", "eighteen atharah अठारह", "nineteen unnis उन्नीस", "twenty bees बीस"];
const words: Record<string, number> = {};
groups.forEach((group, value) => group.split(" ").forEach(word => { words[word] = value; }));
Object.assign(words, { thirty: 30, tees: 30, तीस: 30, forty: 40, chalis: 40, चालीस: 40, fifty: 50, pachas: 50, पचास: 50, sixty: 60, साठ: 60, seventy: 70, सत्तर: 70, eighty: 80, अस्सी: 80, ninety: 90, nabbe: 90, नब्बे: 90 });
export function normalize(text: string) {
  return text.toLowerCase().replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 2406)).replace(/[।!?]/g, "").trim();
}
export function numberValue(raw: string, digits = false): string {
  const text = normalize(raw).replace(/[,₹%]/g, "").replace(/\b(percent|percentage|rupees|and)\b|प्रतिशत|रुपये/g, "").trim();
  if (/^\d+(\.\d+)?$/.test(text)) return text;
  const parts = text.split(/\s+(?:point|decimal|दशमलव)\s+/);
  const tokens = parts[0].split(/[\s-]+/);
  if (digits) return tokens.every(t => /^\d+$/.test(t) || (words[t] !== undefined && words[t] < 10)) ? tokens.map(t => words[t] ?? t).join("") : "";
  const scales: Record<string, number> = { hundred: 100, hundreds: 100, sau: 100, सौ: 100, thousand: 1000, thousands: 1000, hazaar: 1000, hazar: 1000, हजार: 1000, हज़ार: 1000, lakh: 100000, lakhs: 100000, lac: 100000, lacs: 100000, लाख: 100000, crore: 10000000, crores: 10000000, करोड़: 10000000 };
  let total = 0, chunk = 0;
  for (const token of tokens) {
    if (scales[token]) {
      if (scales[token] === 100) chunk = (chunk || 1) * 100;
      else { total += (chunk || 1) * scales[token]; chunk = 0; }
    } else if (words[token] !== undefined || /^\d+$/.test(token)) chunk += words[token] ?? Number(token);
    else return "";
  }
  const fraction = parts[1] === undefined ? "" : numberValue(parts[1], true);
  if (parts.length > 2 || (parts[1] !== undefined && !fraction)) return "";
  return String(total + chunk) + (fraction ? "." + fraction : "");
}
const months = ["january जनवरी", "february फरवरी फ़रवरी", "march मार्च", "april अप्रैल", "may मई", "june जून", "july जुलाई", "august अगस्त", "september सितंबर", "october अक्टूबर", "november नवंबर", "december दिसंबर"];
export function dateValue(raw: string): string {
  let value = normalize(raw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    let found = false;
    months.forEach((names, index) => {
      for (const name of names.split(" ")) {
        if (!value.includes(name)) continue;
        const [day, year] = value.split(name);
        value = numberValue(year.trim()) + "-" + String(index + 1).padStart(2, "0") + "-" + numberValue(day.trim()).padStart(2, "0");
        found = true;
        break;
      }
    });
    if (!found) return "";
  }
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && Number(value.slice(0, 4)) >= 1900 && date <= new Date() ? value : "";
}
export function parseValue(field: FormField, raw: string): Parsed {
  let value = normalize(raw);
  if (field.type === "date") value = dateValue(value);
  else if (field.type === "number") {
    value = numberValue(value);
    if (Number(value) < (field.min ?? 0) || Number(value) > (field.max ?? Infinity)) value = "";
  } else if (field.id === "mobile") {
    const spokenDigits = value
      .replace(/^(?:(?:my|mera|मेरा)\s+)?(?:(?:mobile|phone|मोबाइल)\s+)?(?:number|नंबर)?\s*(?:is|hai|है)?\s*/i, "")
      .replace(/^\+91[\s-]*/, "91")
      .replace(/[(),.-]/g, " ")
      .replace(/\b(?:oh|o)\b/g, "zero");
    value = numberValue(spokenDigits, true);
    if (/^91[6-9]\d{9}$/.test(value)) value = value.slice(2);
    if (!/^[6-9]\d{9}$/.test(value)) value = "";
  } else if (field.id === "email") {
    value = value.replace(/at the rate|\bat\b|ऐट/g, "@").replace(/\bdot\b|डॉट/g, ".").replace(/\s/g, "");
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(value)) value = "";
  } else if (field.id === "ifsc") {
    value = value.replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(value)) value = "";
  } else if (field.type === "select") {
    value = field.options.find(option => [option.value, option.labelEn.toLowerCase(), option.labelHi].includes(value))?.value ?? "";
  } else {
    value = value.replace(/^(mera naam hai|mera naam|my name is|मेरा नाम है|मेरा नाम)\s*/i, "").replace(/\s+(hai|है)$/, "");
    if (!/[a-z\u0900-\u097f]/i.test(value)) value = "";
    value = value.replace(/\b[a-z]/g, letter => letter.toUpperCase());
  }
  return { value, confidence: value ? 0.85 : 0, needsConfirmation: true };
}
