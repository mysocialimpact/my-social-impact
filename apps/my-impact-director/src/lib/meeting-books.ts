import { query, transaction, type PoolClient } from "./db";
import { shed, shedConnected } from "./shed-service";
import { AppError } from "./security";
export type BookEvent =
  | "booking.confirmed"
  | "deposit.paid"
  | "deposit.refunded"
  | "project.completed";
export async function recordBookEvent(
  db: PoolClient,
  id: string,
  kind: BookEvent,
  at: Date,
) {
  await db.query(
    "INSERT INTO director.meeting_book_events(order_id,kind,occurred_at) VALUES($1,$2,$3) ON CONFLICT(order_id,kind) DO NOTHING",
    [id, kind, at],
  );
}
export async function completeMeeting(id: string) {
  await transaction(async (db) => {
    const {
      rows: [b],
    } = await db.query(
      "SELECT id FROM director.assessment_orders WHERE id=$1 AND livemode AND state='paid' AND meeting_state='confirmed' AND paid_pence=5000 AND refunded_pence=0 AND blocked_pence=0 AND meeting_at+interval '30 minutes'<=now() FOR UPDATE",
      [id],
    );
    if (!b)
      throw new AppError(409, "This consultation is not ready to invoice.");
    await recordBookEvent(db, id, "project.completed", new Date());
  });
}
export async function syncMeetingBooks(limit = 8) {
  if (!shedConnected()) return 0;
  let delivered = 0;
  for (let i = 0; i < limit; i++) {
    const [e] = await query<{
      id: string;
      kind: BookEvent;
      occurred_at: Date;
      stripe_session_id: string;
    }>(`WITH next AS (
      SELECT e.sequence,o.stripe_session_id FROM director.meeting_book_events e JOIN director.assessment_orders o ON o.id=e.order_id
      WHERE o.livemode AND e.delivered_at IS NULL AND e.retry_at<=now()
      AND NOT EXISTS(SELECT 1 FROM director.meeting_book_events prev WHERE prev.order_id=e.order_id AND prev.sequence<e.sequence AND prev.delivered_at IS NULL)
      ORDER BY e.retry_at,e.sequence LIMIT 1 FOR UPDATE OF e SKIP LOCKED)
      UPDATE director.meeting_book_events e SET attempts=attempts+1,retry_at=now()+make_interval(secs=>least(3600,30*(1<<least(attempts,7))))
      FROM next WHERE e.sequence=next.sequence RETURNING e.id,e.kind,e.occurred_at,next.stripe_session_id`);
    if (!e) break;
    try {
      const ack = await shed<{ accepted: boolean; event: string }>("books", {
        id: e.stripe_session_id,
        event: e.id,
        eventType: e.kind,
        at: e.occurred_at.toISOString(),
      });
      if (ack.accepted && ack.event === e.id) {
        await query(
          "UPDATE director.meeting_book_events SET delivered_at=coalesce(delivered_at,now()) WHERE id=$1",
          [e.id],
        );
        delivered++;
      }
    } catch {
      /* The persisted event keeps the same ID across retries. */
    }
  }
  return delivered;
}
