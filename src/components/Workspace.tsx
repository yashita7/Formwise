"use client";

import { AudioLines, Keyboard, Mic, Play, ShieldCheck, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Brand } from "./Brand";
import { advance, initialConversation } from "@/lib/conversation";
import { intent } from "@/lib/conversation";
import { parseValue } from "@/lib/parsers";
import { useSpeech } from "@/hooks/useSpeech";
import { ExplainCard } from "./ExplainCard";
import { FormCard } from "./FormCard";
import { LanguageToggle } from "./LanguageToggle";
import { Orb, type OrbState } from "./Orb";
import { ReviewList } from "./ReviewList";
import { Transcript, type TranscriptEntry } from "./Transcript";
import { TrustNotice } from "./TrustNotice";
import scholarship from "@/data/forms/scholarship.json";
import type { Answers, Language, ScholarshipForm } from "@/types/form";

const form = scholarship as ScholarshipForm;

export function Workspace() {
  const recording = useSearchParams().get("record") === "1";
  const [language, setLanguage] = useState<Language>("en");
  const [answers, setAnswers] = useState<Answers>({});
  const [activeId, setActiveId] = useState(form.fields[0].id);
  const [entries, setEntries] = useState<TranscriptEntry[]>([]);
  const [conversation, setConversation] = useState(initialConversation);
  const conversationRef = useRef(initialConversation);
  const voiceEnabled = useRef(false);
  const [typed, setTyped] = useState("");
  const [demo, setDemo] = useState(recording);
  const [copyStatus, setCopyStatus] = useState("");
  const [aiFields, setAiFields] = useState<Record<string, boolean>>({});
  const [explanation, setExplanation] = useState<{ fieldId: string; answer: string } | null>(null);
  const [offlineHelper, setOfflineHelper] = useState(false);
  const aiPending = useRef<string | null>(null);
  const requestId = useRef(0);
  const speech = useSpeech(language === "hi" ? "hi-IN" : "en-IN", receive);
  const orbState: OrbState = speech.status === "listening" || speech.status === "speaking" ? speech.status : "idle";
  async function receive(text: string) {
    const current = conversationRef.current;
    const active = form.fields[current.index];
    const id = ++requestId.current;
    let next = advance(current, text, form.fields, language);
    if (!demo && intent(text) === "explain" && next.phase === "explainRequest") {
      const fallback = language === "hi" ? active.explanationHi : active.explanationEn;
      let answer = fallback;
      let source = "offline";
      try {
        const response = await fetch("/api/assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "explain", fieldId: active.id, question: text, language }),
          signal: AbortSignal.timeout(9000),
        });
        if (!response.ok) throw new Error("Helper unavailable");
        const result = await response.json() as { answer?: string; source?: string };
        if (typeof result.answer !== "string") throw new Error("Invalid helper response");
        answer = result.answer;
        source = result.source === "ai" ? "ai" : "offline";
      } catch { /* Local field guidance remains available. */ }
      if (id !== requestId.current) return;
      setExplanation({ fieldId: active.id, answer });
      setOfflineHelper(source !== "ai");
      next = { ...next, reply: answer + " " + (language === "hi" ? active.labelHi + " बताइए।" : "Please tell me your " + active.labelEn + ".") };
    } else if (!demo && current.phase !== "confirm" && next.phase === "awaitAnswer" && next.index === current.index && !parseValue(active, text).value && intent(text) === "answer") {
      try {
        const response = await fetch("/api/assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "extract", fieldId: active.id, fieldType: active.type, rawTranscript: text, language }),
          signal: AbortSignal.timeout(9000),
        });
        if (!response.ok) throw new Error("Helper unavailable");
        const result = await response.json() as { value?: string; source?: string };
        if (id !== requestId.current) return;
        setOfflineHelper(result.source !== "ai");
        if (result.source === "ai" && typeof result.value === "string" && result.value) {
          next = advance(current, result.value, form.fields, language);
          aiPending.current = active.id;
        }
      } catch {
        if (id !== requestId.current) return;
        setOfflineHelper(true);
      }
    }
    if (id !== requestId.current) return;
    if (current.phase === "confirm" && next.answers[active.id] === current.pending && aiPending.current === active.id) {
      setAiFields(previous => ({ ...previous, [active.id]: true }));
      aiPending.current = null;
    } else if (current.phase === "confirm" && next.phase === "awaitAnswer" && next.index === current.index) {
      aiPending.current = null;
    }
    conversationRef.current = next;
    setConversation(next);
    setAnswers(next.answers);
    setActiveId(form.fields[next.index].id);
    setReview(next.phase === "review" || next.phase === "done");
    const reply = next.reply;
    setEntries(previous => [...previous, { id: String(Date.now()) + "-user", en: "You · " + text, hi: "आप · " + text }, { id: String(Date.now()) + "-assistant", en: "Bolo · " + reply, hi: "बोलो · " + reply }]);
    if (!demo && voiceEnabled.current) speech.speak(reply, language === "hi" ? "hi-IN" : "en-IN", () => {
      if (voiceEnabled.current && next.phase !== "done") speech.start();
    });
  }
  const [review, setReview] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextFocus = useRef<string | null>(null);
  const hindi = language === "hi";
  const field = form.fields.find((candidate) => candidate.id === activeId) ?? form.fields[0];
  const completed = form.fields.filter(({ id }) => answers[id]?.trim()).length;
  const voiceLabel = hindi ? "माइक्रोफ़ोन" : "Microphone";
  const typingLabel = hindi ? "बोलने की जगह लिखें" : "Type instead";

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    const id = nextFocus.current;
    if (id) {
      document.getElementById(id)?.focus();
      nextFocus.current = null;
    }
  }, [review]);

  useEffect(() => {
    if (conversation.phase === "done") document.getElementById("completion-title")?.focus();
  }, [conversation.phase]);

  function stopSample() {
    requestId.current++;
    if (timer.current) clearTimeout(timer.current);
    voiceEnabled.current = false;
    speech.stop();
  }
  function startOver() {
    stopSample();
    setAnswers({});
    setEntries([]);
    setAiFields({});
    setExplanation(null);
    setOfflineHelper(false);
    setCopyStatus("");
    setActiveId(form.fields[0].id);
    conversationRef.current = initialConversation;
    setConversation(initialConversation);
    nextFocus.current = `field-${form.fields[0].id}`;
    setReview(false);
  }
  async function copySummary() {
    const summary = [
      "BoloForm — Sample form for demo",
      ...form.fields.map(item => `${item.labelEn}: ${answers[item.id]?.trim() || "Unanswered"}`),
      "Verify everything against the official source before submitting.",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus(hindi ? "सारांश कॉपी हो गया।" : "Summary copied.");
    } catch {
      setCopyStatus(hindi ? "कॉपी नहीं हो सका। ब्राउज़र की अनुमति जाँचें।" : "Could not copy. Check browser clipboard permission.");
    }
  }
  function playSample() {
    stopSample();
    voiceEnabled.current = !demo;
    receive("Start");
    if (demo) {
      const lines = ["Riya Sharma", "yes", "Rohan Sharma", "yes", "pandrah August do hazaar chaar", "yes"];
      let index = 0;
      const tick = () => {
        if (index >= lines.length) return;
        receive(lines[index++]);
        timer.current = setTimeout(tick, 1800);
      };
      timer.current = setTimeout(tick, 1800);
    }
  }

  function changeStep(showReview: boolean, focusId: string) {
    stopSample();
    if (showReview === review) {
      document.getElementById(focusId)?.focus();
      return;
    }
    nextFocus.current = focusId;
    conversationRef.current = { ...conversationRef.current, phase: showReview ? "review" : "awaitAnswer" };
    setReview(showReview);
  }

  return (
    <div lang={language} className="workspace-page" data-recording={recording}>
      <a className="skip-link" href="#workspace">{hindi ? "फ़ॉर्म पर जाएँ" : "Skip to the form"}</a>
      <header className="site-header">
        <div className="shell header-inner">
          <Brand />
          <LanguageToggle language={language} onChange={setLanguage} />
        </div>
      </header>
      <main id="workspace" className="shell workspace-main">
        <div className="workspace-intro">
          <div>
            <h1>{hindi ? "फ़ॉर्म भरने का अभ्यास करें" : "Practice filling a form"}</h1>
            <p>{hindi ? "किसी फ़ील्ड को चुनकर समझें कि उसमें क्या लिखना है।" : "Select a field to see what it asks for and what to enter."}</p>
          </div>
          <ol className="workspace-steps" aria-label={hindi ? "फ़ॉर्म के चरण" : "Form steps"}>
            <li><button type="button" aria-current={!review ? "step" : undefined} onClick={() => changeStep(false, `field-${activeId}`)}><span>1</span>{hindi ? "भरें" : "Fill"}</button></li>
            <li><button type="button" aria-current={review ? "step" : undefined} onClick={() => changeStep(true, "review-title")}><span>2</span>{hindi ? "समीक्षा" : "Review"}</button></li>
          </ol>
        </div>
        <div className="workspace-trust"><ShieldCheck size={18} aria-hidden="true" /><TrustNotice /></div>
        {!review && <a href="#assistant-title" className="mobile-field-help">{hindi ? "सहायक खोलें" : "Open the assistant"}</a>}
        <div className="workspace-grid" data-complete={conversation.phase === "done"}>
          {review ? (
            <ReviewList
              fields={form.fields}
              answers={answers}
              language={language}
              onEdit={(id) => {
                setActiveId(id);
                conversationRef.current = { ...conversationRef.current, index: form.fields.findIndex(field => field.id === id), phase: "awaitAnswer", pending: "" };
                changeStep(false, `field-${id}`);
              }}
              onBack={() => changeStep(false, `field-${activeId}`)}
              onComplete={() => receive(language === "hi" ? "हाँ" : "yes")}
              onStartOver={startOver}
              onCopy={copySummary}
              copyStatus={copyStatus}
              done={conversation.phase === "done"}
            />
          ) : (
            <FormCard
              form={form}
              answers={answers}
              completed={completed}
              aiFields={aiFields}
              activeId={activeId}
              language={language}
              onActivate={(id) => {
                stopSample();
                setActiveId(id);
                conversationRef.current = { ...conversationRef.current, index: form.fields.findIndex(field => field.id === id), phase: "awaitAnswer", pending: "" };
              }}
              onChange={(id, value) => {
                stopSample();
                setActiveId(id);
                conversationRef.current = { ...conversationRef.current, index: form.fields.findIndex(field => field.id === id), phase: "awaitAnswer", pending: "" };
                setAnswers((current) => ({ ...current, [id]: value }));
                setAiFields((previous) => ({ ...previous, [id]: false }));
                aiPending.current = null;
                conversationRef.current = { ...conversationRef.current, answers: { ...conversationRef.current.answers, [id]: value } };
              }}
              onReview={() => changeStep(true, "review-title")}
            />
          )}
          {conversation.phase !== "done" && <aside className="assistant" aria-label={hindi ? "फ़ॉर्म सहायक" : "Form assistant"}>
            <section className="card assistant-card" aria-labelledby="assistant-title">
              <div className="card-heading">
                <span className="icon-tile"><AudioLines size={21} aria-hidden="true" /></span>
                <div>
                  <h2 id="assistant-title" tabIndex={-1}>{hindi ? "बोलो सहायक" : "Bolo assistant"}</h2>
                  <p>{hindi ? "बोलकर या लिखकर फ़ॉर्म भरें।" : "Speak or type to fill the form."}</p>
                </div>
              </div>
              <div className="assistant-orb">
                <Orb state={orbState} />
                <span className="orb-status" data-state={orbState} aria-live="polite"><span />{demo ? "Scripted demo" : speech.status === "listening" ? (hindi ? "सुन रहा है — अब बोलें" : "Listening — speak now") : speech.status === "speaking" ? (hindi ? "जवाब बोल रहा है — फिर बोलें" : "Speaking — wait for listening") : speech.status === "idle" ? (hindi ? "तैयार — शुरू करें" : "Ready — select Start") : speech.status === "denied" ? (hindi ? "माइक्रोफ़ोन की अनुमति नहीं मिली" : "Microphone permission denied") : (hindi ? "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है" : "Speech recognition unavailable")}</span>
                <button type="button" className="button button-small" onClick={playSample}><Play size={15} />{recording ? "Play scripted demo" : "Start"}</button>
                {!recording && <button type="button" className="button button-small" onClick={stopSample}><Square size={14} />Stop</button>}
                {!recording && <label><input type="checkbox" checked={demo} onChange={event => { stopSample(); setDemo(event.target.checked); }} /> Demo mode · scripted conversation</label>}
              </div>
              <Transcript entries={entries} language={language} />
              <p aria-live="polite">{speech.interimTranscript}</p>
              {speech.status !== "listening" && speech.status !== "speaking" && (speech.status === "unsupported" || speech.status === "denied" || speech.error) && <p role="status">{speech.error || (speech.status === "unsupported" ? "This browser does not support speech recognition. Type your answers below." : "Microphone permission was denied. Allow access in your browser or type below.")}</p>}
              {speech.status !== "listening" && speech.status !== "speaking" && speech.error && <button type="button" className="button" onClick={() => { voiceEnabled.current = true; speech.start(); }}>{hindi ? "फिर से सुनें" : "Retry listening"}</button>}
              {conversation.phase === "confirm" && (
                <div className="confirmation-actions" role="group" aria-label={hindi ? "जवाब की पुष्टि" : "Confirm answer"}>
                  <button type="button" className="button button-primary" onClick={() => receive(hindi ? "हाँ जी" : "yes")}>{hindi ? "हाँ, सही है" : "Yes, correct"}</button>
                  <button type="button" className="button button-outline" onClick={() => receive(hindi ? "नहीं" : "no")}>{hindi ? "नहीं, बदलें" : "No, change it"}</button>
                </div>
              )}
              <form className="assistant-controls" onSubmit={event => { event.preventDefault(); if (typed.trim()) { voiceEnabled.current = false; speech.stop(); receive(typed); setTyped(""); } }}>
                <button type="button" className="mic-button" aria-label={voiceLabel} onClick={() => { if (speech.status === "listening") { voiceEnabled.current = false; speech.stop(); } else { voiceEnabled.current = true; speech.start(); } }}><Mic size={19} /></button>
                <label className="typing-control"><Keyboard size={17} /><input aria-label={typingLabel} value={typed} onChange={event => setTyped(event.target.value)} placeholder={typingLabel} /></label>
                <button className="button button-primary" type="submit">Send</button>
              </form>
              <p className="workspace-note">{hindi ? "पुष्टि के लिए हाँ, बदलने के लिए नहीं, या मदद के लिए मतलब कहें।" : "Say yes to confirm, no to correct, or explain for help."}</p>
            </section>
            <ExplainCard field={field} language={language} answer={explanation?.fieldId === field.id ? explanation.answer : undefined} offline={offlineHelper} />
          </aside>}
        </div>
      </main>
    </div>
  );
}
