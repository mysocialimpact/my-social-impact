// Consent recorded with a confirmed appointment applies to the linked report
// and the customer's assessments. Ordinary enquiries keep their original scope.
export const foundingBookingConsent = `EXISTS(
 SELECT 1 FROM director.enquiries e
 JOIN director.reviews booking_review ON booking_review.id=e.review_id
 WHERE e.calendar_founding_place IS NOT NULL AND e.share_review
   AND booking_review.report_id=r.id)`;

// Both the assessment and the consenting enquiry belong to the same canonical owner.
export const inspectionConsent = `(r.quality_consent OR ${foundingBookingConsent} OR EXISTS(
 SELECT 1 FROM director.enquiries e
 JOIN director.users sender ON sender.id=e.owner_id
 JOIN director.users owner ON owner.id=r.owner_id
 WHERE e.review_id=v.id AND e.share_review AND
 coalesce(sender.canonical_owner_id,sender.id)=coalesce(owner.canonical_owner_id,owner.id)))`;
