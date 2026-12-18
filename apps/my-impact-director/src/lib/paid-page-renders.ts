import { AIError } from "./ai";
import { artImages } from "./art-director";
import { query } from "./db";

const renderVersion = "pdfjs-1600-jpeg85-v1";
const prefix = "data:image/jpeg;base64,";
type PageImage = Awaited<ReturnType<typeof artImages>>[number];
const imageDescription =
  "complete physical page, 1600px width; examine ordinary reading scale, not only enlarged text";

// Page images remain in private storage and are tied to the original upload.
// Workers only exchange job IDs. A retry reads saved pages, in bounded groups.
export async function loadPaidPageRenders(
  reportId: string,
  pages: number[],
  loadPdf: () => Promise<Buffer | null>,
) {
  const output: PageImage[] = [];
  let pdf: Buffer | null = null;
  for (let offset = 0; offset < pages.length; offset += 8) {
    const batch = pages.slice(offset, offset + 8);
    const existing = await query<{ page: number; jpeg: Buffer }>(
      `SELECT r.page,r.jpeg FROM director.paid_page_renders r
       JOIN director.reports d ON d.id=r.report_id AND d.expires_at>now()
       WHERE r.report_id=$1 AND r.render_version=$2 AND r.page=ANY($3::int[])`,
      [reportId, renderVersion, batch],
    );
    const images = new Map(
      existing.map(({ page, jpeg }) => [
        page,
        {
          page,
          dataUrl: prefix + jpeg.toString("base64"),
          view: imageDescription,
        },
      ]),
    );
    const missing = batch.filter((page) => !images.has(page));
    if (missing.length) {
      pdf ??= await loadPdf();
      if (!pdf) throw new AIError("NO_VISUAL_SOURCE", false);
      const rendered = await artImages(pdf, missing);
      if (rendered.length !== missing.length)
        throw new AIError("INCOMPLETE_PAGE_RENDER", true);
      for (const image of rendered) {
        if (!image.dataUrl.startsWith(prefix))
          throw new AIError("INCOMPLETE_PAGE_RENDER", true);
        const jpeg = Buffer.from(image.dataUrl.slice(prefix.length), "base64");
        await query(
          `INSERT INTO director.paid_page_renders(report_id,render_version,page,jpeg)
           SELECT id,$2,$3,$4 FROM director.reports WHERE id=$1 AND expires_at>now()
           ON CONFLICT DO NOTHING`,
          [reportId, renderVersion, image.page, jpeg],
        );
        images.set(image.page, image);
      }
    }
    for (const page of batch) {
      const image = images.get(page);
      if (!image) throw new AIError("INCOMPLETE_PAGE_RENDER", true);
      output.push(image);
    }
  }
  return output;
}
