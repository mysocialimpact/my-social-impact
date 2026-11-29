"use client";
import { useActionState } from "react";
export type FormResult = { ok: boolean; message: string } | null;
export function ImpactForm({
  action,
  children,
  submit,
}: {
  action: (previous: FormResult, data: FormData) => Promise<FormResult>;
  children: React.ReactNode;
  submit: string;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  return (
    <form action={dispatch}>
      {children}
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Saving…" : submit}
      </button>
      {state && <p role={state.ok ? "status" : "alert"}>{state.message}</p>}
    </form>
  );
}
