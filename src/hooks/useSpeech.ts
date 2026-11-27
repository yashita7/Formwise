"use client";

import { useEffect, useRef, useState } from "react";

type SpeechStatus = "idle" | "listening" | "speaking" | "unsupported" | "denied";
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<RecognitionResult>; resultIndex: number }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};
type RecognitionConstructor = new () => Recognition;

function getRecognitionConstructor(): RecognitionConstructor | undefined {
  const browser = window as typeof window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function useSpeech(lang: string, onFinal: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const callback = useRef(onFinal);
  const listeningRequested = useRef(false);
  const restarts = useRef(0);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const speechId = useRef(0);
  const language = useRef(lang);
  const unsupported = useRef(false);

  useEffect(() => {
    callback.current = onFinal;
    language.current = lang;
    if (recognition.current) recognition.current.lang = lang;
  });

  useEffect(() => {
    unsupported.current = !getRecognitionConstructor();
    if (unsupported.current) {
      const timer = setTimeout(() => setStatus("unsupported"), 0);
      return () => clearTimeout(timer);
    }
    return () => {
      listeningRequested.current = false;
      if (utterance.current) {
        utterance.current.onend = null;
        utterance.current.onerror = null;
      }
      recognition.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function stopRecognition() {
    listeningRequested.current = false;
    const current = recognition.current;
    recognition.current = null;
    if (current) {
      current.onstart = null;
      current.onend = null;
      current.onerror = null;
      current.onresult = null;
      current.abort();
    }
    setInterimTranscript("");
  }

  function stop() {
    stopRecognition();
    speechId.current++;
    utterance.current = null;
    window.speechSynthesis?.cancel();
    setStatus(unsupported.current ? "unsupported" : "idle");
  }

  function start() {
    stopRecognition();
    if (unsupported.current) {
      setStatus("unsupported");
      return;
    }
    const Constructor = getRecognitionConstructor();
    if (!Constructor) {
      setStatus("unsupported");
      return;
    }
    const instance = new Constructor();
    recognition.current = instance;
    instance.lang = language.current;
    instance.interimResults = true;
    instance.continuous = true;
    listeningRequested.current = true;
    restarts.current = 0;
    setError("");
    instance.onstart = () => {
      if (recognition.current !== instance || !listeningRequested.current) return;
      setError("");
      setStatus("listening");
    };
    instance.onresult = event => {
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        if (result.isFinal) {
          listeningRequested.current = false;
          setError("");
          setTranscript(result[0].transcript);
          setInterimTranscript("");
          callback.current(result[0].transcript);
          break;
        }
        setError("");
        setInterimTranscript(result[0].transcript);
      }
    };
    instance.onerror = event => {
      if (recognition.current !== instance) return;
      if (event.error === "no-speech" && restarts.current === 0) return;
      listeningRequested.current = false;
      setStatus(event.error === "not-allowed" || event.error === "service-not-allowed" ? "denied" : "idle");
      const messages: Record<string, string> = {
        "not-allowed": "Microphone permission was denied. Allow microphone access in your browser settings, then retry.",
        "service-not-allowed": "Speech recognition was blocked by the browser. Check its speech permissions, then retry.",
        "audio-capture": "The browser could not capture microphone audio. Check that a microphone is connected and selected, then retry.",
        "network": "The browser's speech recognition service could not connect. Check your connection, then retry.",
        "no-speech": "No speech was detected. Wait for “Listening,” then speak or type your answer.",
        "aborted": "Listening was interrupted. Select Retry listening to continue.",
      };
      setError(messages[event.error] ?? `Speech recognition stopped (${event.error}). Select Retry listening or type below.`);
    };
    instance.onend = () => {
      if (recognition.current !== instance || !listeningRequested.current) return;
      if (restarts.current === 0) {
        restarts.current = 1;
        setError("");
        setTimeout(() => {
          if (recognition.current !== instance || !listeningRequested.current) return;
          try { instance.start(); }
          catch {
            listeningRequested.current = false;
            setStatus("idle");
            setError("Listening ended. Select Retry listening to continue.");
          }
        }, 250);
        return;
      }
      listeningRequested.current = false;
      setStatus("idle");
      setError("Listening ended. Select Retry listening to continue.");
    };
    try {
      instance.start();
      setStatus("listening");
    } catch {
      listeningRequested.current = false;
      setStatus("idle");
      setError("Could not start the microphone. Select Retry listening.");
    }
  }

  function speak(text: string, locale: string, finished?: () => void) {
    stopRecognition();
    setError("");
    speechId.current++;
    const id = speechId.current;
    window.speechSynthesis?.cancel();
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setStatus(unsupported.current ? "unsupported" : "idle");
      finished?.();
      return;
    }
    const message = new SpeechSynthesisUtterance(text);
    utterance.current = message;
    message.lang = locale;
    message.voice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith(locale.slice(0, 2).toLowerCase())) ?? null;
    message.onend = () => {
      if (speechId.current !== id) return;
      utterance.current = null;
      setStatus(unsupported.current ? "unsupported" : "idle");
      finished?.();
    };
    message.onerror = () => {
      if (speechId.current !== id) return;
      utterance.current = null;
      setStatus("idle");
      setError("Spoken reply stopped. Select Retry listening or type below.");
    };
    setStatus("speaking");
    window.speechSynthesis.speak(message);
  }

  return { status, transcript, interimTranscript, start, stop, speak, error };
}
