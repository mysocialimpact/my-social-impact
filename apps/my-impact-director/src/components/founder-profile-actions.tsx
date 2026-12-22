"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { api } from "./session";
const Reader = dynamic(() => import("./source-reader"), { ssr: false });
export function ProfileSource({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        className="text-link"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close PDF" : "Read original PDF"} →
      </button>
      {open && <Reader url={url} />}
    </div>
  );
}
export function FounderNote({ id }: { id: string }) {
  const router = useRouter(),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="crm-note"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api("/api/founder/people/" + encodeURIComponent(id), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ note }),
          });
          setNote("");
          setMessage("Note saved.");
          router.refresh();
        } catch (e) {
          setMessage(String(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Private follow-up note
        <textarea
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          required
        />
      </label>
      <button className="button secondary" disabled={!note.trim() || busy}>
        Save note
      </button>
      <span role="status">{message}</span>
    </form>
  );
}
