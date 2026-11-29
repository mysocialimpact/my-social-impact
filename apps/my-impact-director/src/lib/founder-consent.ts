// Both the assessment and the consenting enquiry belong to the same canonical owner.
export const inspectionConsent = `(r.quality_consent OR EXISTS(
 SELECT 1 FROM director.enquiries e
 JOIN director.users sender ON sender.id=e.owner_id
 JOIN director.users owner ON owner.id=r.owner_id
 WHERE e.review_id=v.id AND e.share_review AND
 coalesce(sender.canonical_owner_id,sender.id)=coalesce(owner.canonical_owner_id,owner.id)))`;
