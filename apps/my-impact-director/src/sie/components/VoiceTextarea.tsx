"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
type SpeechResultEvent = Event & { results: { length: number; [index: number]: { 0: { transcript: string }; isFinal: boolean } } };
type Recognition = {
  continuous: boolean; interimResults: boolean; lang: string;
  start(): void; stop(): void; abort(): void;
  onstart: (() => void) | null; onaudioend: (() => void) | null;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
};
declare global { interface Window { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition; } }
type State = "ready" | "starting" | "listening" | "transcribing" | "complete" | "error";
export function VoiceTextarea({ value, onChange, onBusyChange, onVoiceError, rows = 5, placeholder, label }: {
  value: string; onChange: (value: string) => void; onBusyChange?: (busy: boolean) => void;
  onVoiceError?: () => void; rows?: number; placeholder?: string; label: string;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<State>("ready");
  const [message, setMessage] = useState("");
  const [interim, setInterim] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const latest = useRef({ value, onChange, onBusyChange });
  latest.current = { value, onChange, onBusyChange };
  const busy = ["starting", "listening", "transcribing"].includes(state);
  function detach(instance: Recognition) {
    instance.onstart = instance.onaudioend = instance.onresult = instance.onerror = instance.onend = null;
    instance.abort();
  }
  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => {
      if (recognition.current) detach(recognition.current);
      recognition.current = null;
      latest.current.onBusyChange?.(false);
    };
  }, []);
  function start() {
    const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Constructor || recognition.current) return;
    const instance = new Constructor();
    recognition.current = instance;
    let failed = false, received = false;
    const committed = new Set<number>();
    instance.continuous = true; instance.interimResults = true; instance.lang = "en-GB";
    setState("starting"); setMessage("Waiting for microphone access…"); setInterim("");
    latest.current.onBusyChange?.(true);
    instance.onstart = () => { setState("listening"); setMessage("Listening… Speak naturally, then select Stop."); };
    instance.onaudioend = () => { if (!failed) { setState("transcribing"); setMessage("Transcribing… Waiting for the browser’s final words."); } };
    instance.onresult = (event) => {
      let pending = "";
      const additions: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal && !committed.has(i)) {
          committed.add(i);
          if (result[0].transcript.trim()) additions.push(result[0].transcript.trim());
        } else if (!result.isFinal) pending += result[0].transcript;
      }
      if (additions.length) {
        received = true;
        const existing = latest.current.value;
        const next = existing + (existing && !/\s$/.test(existing) ? " " : "") + additions.join(" ");
        latest.current.value = next;
        latest.current.onChange(next);
      }
      setInterim(pending);
    };
    instance.onerror = (event) => {
      onVoiceError?.();
      failed = true; setState("error"); setInterim("");
      const errors: Record<string, string> = {
        "not-allowed": "Microphone access was denied. Allow microphone access in browser settings, then retry, or type your response.",
        "service-not-allowed": "Speech recognition is unavailable in your browser or device settings. Try another supported browser, or type your response.",
        "audio-capture": "No working microphone was found. Check your microphone connection and settings, then retry.",
        "no-speech": "No speech was detected. Try again when you’re ready, or type your response.",
        network: "The browser’s speech service could not connect. Check your connection and retry, or type your response."
      };
      setMessage(errors[event.error || ""] || "Dictation was interrupted. Your completed text is preserved. Retry or continue typing.");
      recognition.current = null;
      detach(instance);
      latest.current.onBusyChange?.(false);
    };
    instance.onend = () => {
      recognition.current = null; latest.current.onBusyChange?.(false); setInterim("");
      if (!failed) {
        setState(received ? "complete" : "error");
        setMessage(received ? "Transcription complete. Review or edit your words before continuing." : "No words were transcribed. Try again or type your response.");
      }
    };
    try { instance.start(); }
    catch {
      recognition.current = null; detach(instance); latest.current.onBusyChange?.(false);
      setState("error"); setMessage("Dictation could not start. Check microphone permission, then retry or type your response.");
    }
  }
  function cancel() {
    if (recognition.current) detach(recognition.current);
    recognition.current = null; latest.current.onBusyChange?.(false);
    setInterim(""); setState("ready"); setMessage("Dictation cancelled. Completed text has been kept.");
  }
  return <div className="voice-field" data-voice-state={state}>
    <textarea aria-label={label} value={value} onChange={(event) => { latest.current.value = event.target.value; onChange(event.target.value); }} rows={rows} placeholder={placeholder} />
    {interim && <p className="voice-interim"><span>Hearing</span> {interim}</p>}
    <div className="voice-controls">
      {supported !== false && <button type="button" className={`voice-button ${state === "listening" ? "is-listening" : ""}`} disabled={state === "starting" || state === "transcribing"} onClick={state === "listening" ? () => recognition.current?.stop() : start}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></svg>
        {state === "listening" ? "Stop" : state === "starting" ? "Connecting…" : state === "transcribing" ? "Transcribing…" : state === "error" ? "Retry dictation" : "Dictate response"}
      </button>}
      {busy && <button type="button" className="text-button" onClick={cancel}>Cancel dictation</button>}
      <small role="status" aria-live="polite">{state === "listening" && <i className="voice-signal" aria-hidden="true" />}{state === "transcribing" && <i className="voice-processing" aria-hidden="true" />}{supported === false ? "Voice input is unavailable in this browser. Type here, use your device’s keyboard dictation, or try a browser with speech recognition." : state === "error" ? <CustomerError message={message} /> : message || "Speak your response, or type whenever you prefer."}</small>
    </div>
  </div>;
}
