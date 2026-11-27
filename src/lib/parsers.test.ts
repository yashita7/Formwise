import { describe, expect, it } from "vitest";
import { numberValue, dateValue, parseValue } from "./parsers";
import data from "../data/forms/scholarship.json";
import type { ScholarshipForm } from "../types/form";
import { advance, initialConversation, intent } from "./conversation";
const fields = (data as ScholarshipForm).fields;
describe("numbers", () => {
  it.each([["paanch lakh","500000"],["nau sau pachas","950"],["ninety two point five percent","92.5"],["१२३","123"],["do hazaar chaar","2004"],["five hundred","500"],["one lakh twenty thousand","120000"],["zero","0"],["86.4%","86.4"],["hello",""],["नौ सौ पचास","950"]])("%s", (input, expected) => expect(numberValue(input)).toBe(expected));
});
it.each([["pandrah August do hazaar chaar","2004-08-15"],["2007-06-14","2007-06-14"],["2004-02-30",""],["nonsense",""]])("date %s", (input, expected) => expect(dateValue(input)).toBe(expected));
it.each([
["mobile","nau aath saat chhe paanch chaar teen do ek zero","9876543210"],
["mobile","123",""],["email","riya at the rate gmail dot com","riya@gmail.com"],
["email","invalid",""],["ifsc","demo0000000","DEMO0000000"],["ifsc","bad",""],
["full-name","mera naam hai riya sharma","Riya Sharma"],["class-12","101",""],
["category","General","general"],["category","unknown",""],
])("parse %s %s", (id,input,expected) => expect(parseValue(fields.find(f=>f.id===id)!,input).value).toBe(expected));
it.each(["haan","sahi hai","yes","theek hai","हाँ"])("confirm %s", text => expect(intent(text)).toBe("confirm"));
it("commits only on confirmation", () => {
 const asked = advance(initialConversation,"start",fields,"en");
 const pending = advance(asked,"Riya Sharma",fields,"en");
 expect(pending.answers).toEqual({});
 const saved = advance(pending,"yes",fields,"en");
 expect(saved.answers["full-name"]).toBe("Riya Sharma");
 expect(saved.index).toBe(1);
});
it.each([
  ["ten lakhs", "1000000"],
  ["10 lakhs", "1000000"],
  ["10 lakh", "1000000"],
  ["ten lakh", "1000000"],
])("accepts annual income %s", (spoken, expected) => {
  expect(parseValue(fields.find(field => field.id === "family-income")!, spoken).value).toBe(expected);
});
it.each(["yes, it's correct", "yes its correct", "yes, that's correct.", "yeah right", "no, it's wrong"])("understands spoken confirmation %s", spoken => {
  expect(intent(spoken)).toBe(spoken.startsWith("no") ? "reject" : "confirm");
});
it.each([
  ["9876543210", "9876543210"],
  ["98765 43210", "9876543210"],
  ["+91 9876543210", "9876543210"],
  ["987654321", ""],
])("accepts mobile %s", (spoken, expected) => {
  expect(parseValue(fields.find(field => field.id === "mobile")!, spoken).value).toBe(expected);
});
it.each(["hanji", "haan ji", "हाँ जी", "हांजी", "han", "haan", "ha", "Haan.", "yes, correct"])("accepts confirmation %s", spoken => {
  expect(intent(spoken)).toBe("confirm");
});
it.each([
  ["my phone number is 9876543210", "9876543210"],
  ["phone number is 98765-43210", "9876543210"],
  ["nine eight seven six five four three two one oh", "9876543210"],
  ["98765, 43210", "9876543210"],
])("normalizes mobile phrase %s", (spoken, expected) => {
  expect(parseValue(fields.find(field => field.id === "mobile")!, spoken).value).toBe(expected);
});
it("accepts a fictional IFSC with four letters, zero, and six trailing characters", () => {
  expect(parseValue(fields.find(field => field.id === "ifsc")!, "demo0abc123").value).toBe("DEMO0ABC123");
});
it("hanji commits a pending answer and advances to the next question", () => {
  const asked = advance(initialConversation, "start", fields, "en");
  const pending = advance(asked, "Riya Sharma", fields, "en");
  const next = advance(pending, "hanji", fields, "en");
  expect(next.answers["full-name"]).toBe("Riya Sharma");
  expect(next.index).toBe(1);
  expect(next.reply).toContain("Father");
});
