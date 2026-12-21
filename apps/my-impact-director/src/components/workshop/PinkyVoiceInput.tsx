// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
"use client";

import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import {
  PINKY_RECORDING_SECONDS,
  PINKY_SAMPLE_RATE,
  pinkyRecording,
} from "./pinky-audio";
import styles from "./voice-dictation.module.css";
import voice from "./pinky-voice.module.css";

type Phase =
  "ready" | "permission" | "recording" | "captured" | "transcribing" | "retry";
type Props = {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  hasDraft: boolean;
  remainingMs: number;
  onAllowanceChange: (ms: number) => void;
  onRecordingChange?: (busy: boolean) => void;
};

type Capture = {
  context: AudioContext;
  microphone?: MediaStream;
  recorder?: AudioWorkletNode;
  chunks: Int16Array<ArrayBuffer>[];
  sendOnStop: boolean;
  guard?: ReturnType<typeof setTimeout>;
};

function closeCapture(capture: Capture) {
  clearTimeout(capture.guard);
  if (capture.recorder) {
    capture.recorder.port.onmessage = null;
    capture.recorder.port.close();
    capture.recorder.disconnect();
  }
  capture.microphone?.getTracks().forEach((track) => track.stop());
  void capture.context.close().catch(() => {});
}

function clockTime(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function PinkyVoiceInput({
  onTranscript,
  disabled,
  hasDraft,
  remainingMs,
  onAllowanceChange,
  onRecordingChange,
}: Props) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [message, setMessage] = useState("");
  const control = useRef<HTMLButtonElement>(null);
  const [seconds, setSeconds] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);
  const capture = useRef<Capture | null>(null);
  const saved = useRef<{ blob: Blob; id: string } | null>(null);
  const maxSeconds = Math.min(
    PINKY_RECORDING_SECONDS,
    Math.floor(remainingMs / 1000),
  );
  const pending = useRef<AbortController | null>(null);
  const transcript = useRef(onTranscript);
  useEffect(() => {
    transcript.current = onTranscript;
  }, [onTranscript]);

  const busy = phase !== "ready";
  useEffect(() => {
    onRecordingChange?.(busy);
  }, [busy, onRecordingChange]);

  useEffect(() => {
    if (phase === "recording" || phase === "captured" || phase === "retry")
      control.current?.focus({ preventScroll: true });
  }, [phase]);

  function release() {
    if (capture.current) closeCapture(capture.current);
    capture.current = null;
    pending.current?.abort();
    pending.current = null;
    saved.current = null;
  }

  useEffect(() => {
    // Release the hardware on navigation, including the mobile back/forward cache.
    function onHide() {
      release();
      setPhase("ready");
      setMessage("");
    }
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      release();
    };
  }, []);

  function cancel() {
    release();
    setPhase("ready");
    setMessage("Recording discarded. You can start again or type your idea.");
  }

  async function transcribe() {
    if (!saved.current || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setPhase("transcribing");
    setMessage("");
    const timeout = setTimeout(() => controller.abort(), 180_000);
    try {
      const res = await fetch("/api/we-build/pinky/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "audio/wav",
          "X-Pinky-Clip": saved.current.id,
        },
        body: saved.current.blob,
        signal: controller.signal,
        cache: "no-store",
      });
      const result = await res.json().catch(() => ({}));
      if (pending.current !== controller) return;
      if (!res.ok || typeof result.text !== "string" || !result.text.trim()) {
        // A new recording is needed for invalid or silent audio.
        if ([400, 413, 415].includes(res.status)) saved.current = null;
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Transcription is unavailable just now. Try again or type your idea.",
        );
      }
      saved.current = null;
      setPhase("ready");
      setMessage(
        "Transcript ready. Edit your words, add another recording or send your answer.",
      );
      if (Number.isFinite(result.remainingMs))
        onAllowanceChange(result.remainingMs);
      transcript.current(result.text.trim());
    } catch (error) {
      if (pending.current !== controller) return;
      setPhase(saved.current ? "retry" : "ready");
      setMessage(
        error instanceof Error && error.name === "Error"
          ? error.message
          : "Your transcript didn’t come through. Retry this recording, discard it or type your answer.",
      );
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) pending.current = null;
    }
  }

  function finish(session: Capture, message?: string) {
    if (capture.current !== session) return;
    closeCapture(session);
    capture.current = null;
    if (!session.chunks.length) {
      saved.current = null;
      setPhase("ready");
      setMessage(
        message ?? "The recording was too short. Try again or type your idea.",
      );
      return;
    }
    saved.current = {
      blob: pinkyRecording(session.chunks),
      id: crypto.randomUUID(),
    };
    if (message) {
      setPhase("captured");
      setMessage(
        "Recording was interrupted. The audio captured so far is here. Transcribe it, then add any missing words.",
      );
    } else void transcribe();
  }

  async function start() {
    if (capture.current || pending.current || disabled || maxSeconds < 1)
      return;
    if (
      !window.isSecureContext ||
      !window.AudioContext ||
      !window.AudioWorkletNode ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMessage(
        "This browser can’t record audio here. You can type your idea or use your keyboard’s dictation button.",
      );
      return;
    }
    let session: Capture;
    try {
      // Create the audio context on the initial tap so iOS can unlock it.
      session = { context: new AudioContext(), chunks: [], sendOnStop: false };
    } catch {
      setMessage(
        "Your microphone couldn’t start. Try another browser or type your idea.",
      );
      return;
    }
    capture.current = session;
    saved.current = null;
    setPhase("permission");
    setMessage("Allow microphone access if prompted.");
    setSeconds(0);
    setPeaks([]);
    const resumed = session.context.resume().catch(() => {});
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
        video: false,
      });
      if (capture.current !== session) {
        microphone.getTracks().forEach((track) => track.stop());
        return;
      }
      session.microphone = microphone;
      session.guard = setTimeout(
        () =>
          finish(
            session,
            "Audio recording couldn’t start. Try again or type your idea.",
          ),
        10_000,
      );
      await resumed;
      await session.context.audioWorklet.addModule(
        "/pinky/dictation-worklet.js?v=3",
      );
      if (capture.current !== session) return;
      const recorder = new AudioWorkletNode(
        session.context,
        "pinky-dictation",
        {
          channelCount: 1,
          channelCountMode: "explicit",
          processorOptions: { sampleRate: PINKY_SAMPLE_RATE, maxSeconds },
        },
      );
      session.recorder = recorder;
      recorder.port.onmessage = ({ data }) => {
        if (capture.current !== session) return;
        if (data.finished) {
          finish(session);
          return;
        }
        session.chunks.push(data.pcm);
        setSeconds(Math.floor(data.total / PINKY_SAMPLE_RATE));
        // Each bar represents 25 ms of the same PCM that goes to transcription.
        const pcm: Int16Array = data.pcm;
        const next: number[] = [];
        for (
          let offset = 0;
          offset < pcm.length;
          offset += PINKY_SAMPLE_RATE / 40
        ) {
          let peak = 0;
          for (const sample of pcm.subarray(
            offset,
            offset + PINKY_SAMPLE_RATE / 40,
          ))
            peak = Math.max(peak, Math.abs(sample));
          next.push(Math.sqrt(peak / 32768));
        }
        setPeaks((previous) => [...previous, ...next].slice(-64));
      };
      recorder.onprocessorerror = () =>
        finish(
          session,
          "The audio recording was interrupted. Please record again or type your idea.",
        );
      microphone.getAudioTracks()[0].onended = () =>
        finish(
          session,
          "The microphone disconnected. Please record again or type your idea.",
        );
      session.context.createMediaStreamSource(microphone).connect(recorder);
      // The processor writes no audible output. The connection keeps it actively rendered.
      recorder.connect(session.context.destination);
      clearTimeout(session.guard);
      session.guard = setTimeout(
        () =>
          finish(
            session,
            "Recording stopped. Please try a shorter recording or type your idea.",
          ),
        (maxSeconds + 10) * 1000,
      );
      setPhase("recording");
      setMessage("Listening. Stop when you’ve finished speaking.");
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      const reason =
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone permission was denied. Allow access or type your idea."
          : name === "NotFoundError"
            ? "No microphone was found. Connect one or type your idea."
            : "Your microphone couldn’t start. Check the device or type your idea.";
      finish(session, reason);
    }
  }

  function stop() {
    const session = capture.current;
    if (!session?.recorder || session.sendOnStop) return;
    session.sendOnStop = true;
    setPhase("transcribing");
    setMessage("");
    session.recorder.port.postMessage("stop");
    clearTimeout(session.guard);
    // A mobile browser can suspend the worklet while the user is stopping.
    session.guard = setTimeout(
      () => finish(session, "Recording interrupted."),
      1500,
    );
  }

  return (
    <div className={styles.voice} data-pinky-voice={phase}>
      {phase === "ready" && (
        <button
          type="button"
          className={styles.microphone}
          onClick={start}
          disabled={disabled || maxSeconds < 1}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="9" y="2" width="6" height="13" rx="3" />
            <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" />
          </svg>
          {hasDraft ? "Add a recording" : "Record a message"}
        </button>
      )}
      {phase === "recording" && (
        <div className={styles.recorder}>
          <svg
            className={voice.wave}
            viewBox="0 0 256 50"
            preserveAspectRatio="none"
            aria-label="Live microphone waveform"
            role="img"
          >
            <path d="M0 25h256" stroke="currentColor" opacity=".28" />
            {peaks.map((peak, i) => {
              const x = 2 + 4 * (64 - peaks.length + i);
              return (
                <line
                  key={i}
                  x1={x}
                  x2={x}
                  y1={25 - 23 * peak}
                  y2={25 + 23 * peak}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                />
              );
            })}
          </svg>
          <div className={styles.controls}>
            <span role="timer" aria-label="Recording time">
              Recording · {clockTime(seconds)} / {clockTime(maxSeconds)}
            </span>
            <button type="button" ref={control} onClick={stop}>
              Stop and transcribe
            </button>
          </div>
        </div>
      )}
      {(phase === "permission" || phase === "transcribing") && (
        <div className={styles.processing} role="status">
          <span aria-hidden="true" />
          {phase === "permission"
            ? "Starting your microphone…"
            : `Transcribing your ${clockTime(seconds)} recording…`}
        </div>
      )}
      {(phase === "captured" || phase === "retry") && (
        <button
          type="button"
          ref={control}
          className={styles.microphone}
          disabled={disabled}
          onClick={transcribe}
        >
          {phase === "retry" ? "Retry transcription" : "Transcribe recording"}
        </button>
      )}
      {phase !== "ready" && phase !== "transcribing" && (
        <button type="button" className={voice.cancel} onClick={cancel}>
          {phase === "captured" || phase === "retry"
            ? "Discard recording"
            : "Cancel"}
        </button>
      )}
      <p className={styles.message} role="status" aria-live="polite">
        {phase === "recording" && maxSeconds - seconds <= 20
          ? "Nearly there. Pinky will stop and transcribe at the limit."
          : phase === "ready" && maxSeconds < 1
            ? "You’ve used this consultation’s dictation time. You can still edit your draft and type your answer."
            : message && (phase==="retry" || phase==="captured" || /microphone|can’t record|too short|try again/i.test(message)) ? <CustomerError message={message}/> : message ||
              (phase === "ready"
                ? `Up to ${clockTime(maxSeconds)} per clip. Pinky transcribes when you stop or reach the limit.`
                : "")}
      </p>
      {phase === "ready" && remainingMs >= 1000 && (
        <small className={voice.allowance}>
          {clockTime(Math.floor(remainingMs / 1000))} of dictation left in this
          consultation
        </small>
      )}
    </div>
  );
}
