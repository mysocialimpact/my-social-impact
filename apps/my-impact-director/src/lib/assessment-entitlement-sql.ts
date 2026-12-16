export const founderAssessmentAccount = "founder-test";
export const founderAssessmentOrder = `o.stripe_account='${founderAssessmentAccount}' AND NOT o.livemode`;

// An upgrade can have been partly paid by an earlier order. Re-evaluate the
// full scope on every read and worker claim, including after a refund or dispute.
export const earnedAssessmentOrder = `o.state='paid' AND ((${founderAssessmentOrder}) OR ((o.paid_pence>o.refunded_pence+o.blocked_pence OR (o.bundle AND o.amount_pence=0 AND o.credit_pence=o.list_pence)) AND
  ((o.meeting_state='confirmed' AND o.refunded_pence=0 AND o.blocked_pence=0) OR (o.meeting_at IS NULL AND (SELECT sum(p.paid_pence-p.refunded_pence-p.blocked_pence) FROM director.assessment_orders p
   WHERE p.owner_id=o.owner_id AND p.report_id=o.report_id AND p.bundle=o.bundle AND (o.bundle OR p.framework=o.framework)
   AND p.stripe_account=o.stripe_account AND p.livemode=o.livemode AND p.state='paid' AND (p.meeting_at IS NULL OR p.meeting_state='confirmed')) >= o.list_pence))))`;
