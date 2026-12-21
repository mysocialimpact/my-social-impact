"use client";
import { useActionState } from "react";
import { prepareOwnerHandover } from "./actions";

export function OwnerHandover() {
  const [state, submit, pending] = useActionState<{ link?: string; error?: string }, FormData>(prepareOwnerHandover, {});
  return <details className="panel">
    <summary>After review: prepare Will’s owner access</summary>
    <p>This creates an invitation link, but does not send it. Only Will can accept with his verified Brainstrust email. When he accepts, he replaces the temporary founder account membership as owner and can invite colleagues.</p>
    <form action={submit}>
      <label><input name="reviewed" value="yes" type="checkbox" required /> I’ve reviewed the migration and want to prepare Will’s invitation.</label>
      <button className="button secondary" disabled={pending}>{pending ? "Preparing…" : "Prepare owner invitation"}</button>
    </form>
    {state.error && <p role="alert">{state.error}</p>}
    {state.link && <p role="status"><strong>Invitation prepared, not sent.</strong><br/><input aria-label="Invitation link for Will" readOnly value={state.link} onFocus={(event) => event.currentTarget.select()} /></p>}
  </details>;
}
