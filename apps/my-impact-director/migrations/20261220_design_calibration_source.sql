BEGIN;
INSERT INTO director.lab_journal(id,document_id,experiment_id,data) VALUES
 ('79604fd2-29fc-42d0-a023-146cb8b6cd98','c0724a74-d5a3-451a-a03e-c6ad1fe52d56','8814ddde-a9c1-4e70-bcac-f9842c997b9e',
  '{"kind":"Finding","title":"Original Profit Impact PDF matched and inspected offline","body":"Sarah’s attachment of 4 November 2026 matches all six saved uploads by full SHA-256. Offline visual review confirmed dense justified copy on p2, repeated graphics and tilted pies on pp5–6 and 12, a crowded risk table on p17, and limited editorial sequencing on p20. These observations are a calibration input rather than a new numerical rating. The emailed original was not imported into the application, and customer permissions were not extended. No inference or email delivery was triggered.","evidence":"23-page Profit Impact 2026 Impact Report attachment. SHA-256 08b9bae868f517fa895afc5d2daed37cf51d660182f488428520d8cafcabf236."}')
 ON CONFLICT (id) DO NOTHING;
COMMIT;
