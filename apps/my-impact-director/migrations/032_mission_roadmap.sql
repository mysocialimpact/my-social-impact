BEGIN;
INSERT INTO director.impact_roadmap(id,name,description,status,next_action) VALUES
 ('sponsored-snapshots','Sponsor access to deeper reviews','Explore whether foundations, B Corp networks and sector partners want to fund report reviews for organisations with limited resources.','Exploring','Discuss the number of reviews, cost coverage, eligibility and consent with a prospective sponsor.'),
 ('snapshot-calibration','Measure real snapshot delivery costs','Compare token-based model costs by perspective and source length, including retries and scanned pages.','Coming next','Measure a matched synthetic document in an approved validation environment and compare it with representative historical costs.'),
 ('human-capacity','Open specialist review bookings','Confirm specialist capacity, labour costs, overhead, applicable taxes and payment fees before accepting report-wide Human Intelligence bookings.','Coming next','Enter supported delivery costs and available weekly places in Founder Commercial Sustainability.'),
 ('commercial-cohorts','Measure free-to-paid conversion','Compare completed free snapshots with paid and delivered reviews by perspective and referral platform.','In development','Establish the baseline and reconcile receipts and costs before testing changes to the offer.')
ON CONFLICT(id) DO NOTHING;
COMMIT;
