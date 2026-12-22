import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import { query } from "@/lib/db";
import {
  MeetingInvoiceButton,
  MeetingCheckoutCheck,
} from "@/components/meeting-invoice-button";
export const metadata = { title: "Meetings and invoices · Founder" };
export default async function Meetings() {
  await requireFounderPage("/founder/meetings");
  const rows = await query<{
    id: string;
    meeting_at: Date;
    meeting_email: string;
    invoice_balance_pence: number;
    completed: boolean;
    books_synced: boolean;
    refunded_pence: number;
    blocked_pence: number;
    meeting_state: string | null;
    state: string;
  }>(
    "SELECT id,meeting_at,meeting_email,invoice_balance_pence,EXISTS(SELECT 1 FROM director.meeting_book_events e WHERE e.order_id=assessment_orders.id AND kind='project.completed') AS completed,EXISTS(SELECT 1 FROM director.meeting_book_events e WHERE e.order_id=assessment_orders.id) AND NOT EXISTS(SELECT 1 FROM director.meeting_book_events e WHERE e.order_id=assessment_orders.id AND delivered_at IS NULL) AS books_synced,refunded_pence,blocked_pence,meeting_state,state FROM director.assessment_orders WHERE meeting_at IS NOT NULL AND livemode=true AND (state='paid' OR expires_at>now()) ORDER BY meeting_at DESC LIMIT 100",
  );
  return (
    <div className="crm">
      <Link href="/founder">← Founder Dashboard</Link>
      <h1>Meetings and invoices</h1>
      <Link href="/founder/promo-codes">Manage consultation promo codes →</Link>
      <MeetingCheckoutCheck />
      <p>
        <a href="https://moobooks.theideasshed.com">Open MooBooks →</a>
      </p>
      <p>
        Mark a consultation delivered after the meeting. Its remaining balance
        then appears as ready to invoice in MooBooks.
      </p>
      {!rows.length && <p>No appointments yet.</p>}
      {rows.map((b) => (
        <section key={b.id}>
          <h2>
            {b.meeting_at.toLocaleString("en-GB", {
              timeZone: "Europe/London",
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · London time
          </h2>
          <p>
            {b.meeting_email} ·{" "}
            {b.refunded_pence || b.meeting_state === "refunded"
              ? "Refunded"
              : b.blocked_pence
                ? "Payment under review"
                : b.meeting_state === "confirmed"
                  ? "£50 deposit paid"
                  : "Awaiting confirmation"}{" "}
            · £{(b.invoice_balance_pence / 100).toFixed(2)} balance
          </p>
          {b.state === "paid" && (
            <p>
              {b.books_synced
                ? "Deposit synced to MooBooks."
                : "MooBooks sync pending."}
            </p>
          )}
          {b.completed ? (
            <p>
              {b.books_synced
                ? "Ready for invoicing in MooBooks"
                : "Queued for MooBooks"}
            </p>
          ) : (
            b.meeting_state === "confirmed" &&
            !b.refunded_pence &&
            !b.blocked_pence &&
            b.meeting_at.getTime() + 1800000 <= Date.now() && (
              <MeetingInvoiceButton id={b.id} />
            )
          )}
        </section>
      ))}
    </div>
  );
}
