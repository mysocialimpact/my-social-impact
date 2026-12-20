import { extractText } from "unpdf";
import { renderVisualPages } from "./report-visual";
import { getDocumentProxy } from "./pdf-runtime";
import { PDFDocument, PDFDict, PDFArray, PDFName, PDFStream } from "pdf-lib";
import { z } from "zod";
import { AIError, structured, type AssessmentAIConfig } from "./ai";
import { type Page, pageSchema } from "./assessment";
import { AppError } from "./security";
import { MAX_FILE, MAX_FILE_LABEL, MAX_PAGES } from "./file-limits";
export { MAX_FILE, MAX_PAGES } from "./file-limits";
// Retain the legacy detailed-review cap; snapshots can process whole long annual reports.
export const MAX_TEXT = 240000;
export const MAX_SNAPSHOT_TEXT = 600000;
export async function validatePdf(bytes: Buffer, name: string) {
  if (!/\.pdf$/i.test(name) || bytes.length > MAX_FILE || bytes.length < 40)
    throw new AppError(
      400,
      `We couldn’t accept this file. Please try a complete PDF up to ${MAX_FILE_LABEL}.`,
    );
  if (
    bytes.subarray(0, 5).toString() !== "%PDF-" ||
    !bytes.subarray(-2048).includes(Buffer.from("%%EOF"))
  )
    throw new AppError(400, "This file is not a complete PDF.");
  let document: PDFDocument;
  try {
    document = await PDFDocument.load(bytes, {
      ignoreEncryption: false,
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
  } catch {
    throw new AppError(
      400,
      "We couldn’t read this PDF. If it needs a password, please save an unlocked copy and try again.",
    );
  }
  if (document.getPageCount() > MAX_PAGES)
    throw new AppError(
      400,
      `Please use a report with at most ${MAX_PAGES} pages.`,
      "PDF_PAGE_LIMIT",
    );
  // Inspect parsed names and dictionaries. Compressed image/content bytes may
  // contain arbitrary /JS-like sequences and must never be scanned as PDF syntax.
  const rejectActiveContent = () => {
    throw new AppError(
      400,
      "This PDF includes embedded scripts, files or interactive media. Please save a standard PDF copy and try again.",
    );
  };
  const names = document.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  if (
    names?.has(PDFName.of("JavaScript")) ||
    names?.has(PDFName.of("EmbeddedFiles"))
  )
    rejectActiveContent();
  const nameOf = (dictionary: PDFDict, key: string) => {
    const value = document.context.lookup(dictionary.get(PDFName.of(key)));
    return value instanceof PDFName ? value.decodeText() : "";
  };
  const visited = new Set<unknown>();
  function inspect(object: unknown) {
    if (visited.has(object)) return;
    visited.add(object);
    if (object instanceof PDFStream) inspect(object.dict);
    else if (object instanceof PDFDict) {
      if (
        ["JavaScript", "Launch", "RichMediaExecute"].includes(
          nameOf(object, "S"),
        ) ||
        nameOf(object, "Type") === "EmbeddedFile" ||
        ["RichMedia", "FileAttachment"].includes(nameOf(object, "Subtype"))
      )
        rejectActiveContent();
      for (const [, value] of object.entries()) inspect(value);
    } else if (object instanceof PDFArray)
      for (const value of object.asArray()) inspect(value);
  }
  for (const [, object] of document.context.enumerateIndirectObjects())
    inspect(object);
}
export async function extractPages(
  bytes: Buffer,
  snapshot = true,
): Promise<Page[]> {
  await validatePdf(bytes, "report.pdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes), {
    isEvalSupported: false,
    stopAtErrors: true,
  });
  try {
    if (pdf.numPages > MAX_PAGES)
      throw new AppError(
        400,
        `Please use a report with at most ${MAX_PAGES} pages.`,
        "PDF_PAGE_LIMIT",
      );
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = text.map((raw, i) => {
      // Broken font maps can emit NUL or unpaired surrogates, both invalid
      // in Postgres JSONB. Mark missing glyphs without joining adjacent words
      // or digits. Keep the original PDF and physical page numbers intact.
      const text = raw.toWellFormed().replaceAll("\u0000", "\uFFFD");
      return {
        page: i + 1,
        text,
        extraction: "text" as const,
        readable: text.replaceAll("\uFFFD", "").trim().length >= 30,
      };
    });
    if (
      pages.some((p) => p.text.length > 40000) ||
      pages.reduce((n, p) => n + p.text.length, 0) >
        (snapshot ? MAX_SNAPSHOT_TEXT : MAX_TEXT)
    )
      throw new AppError(
        400,
        "This PDF contains more text than this assessment can safely review. Please upload the impact reporting section as a smaller PDF, or contact us for help.",
        "PDF_TEXT_LIMIT",
      );
    return pages;
  } finally {
    await pdf.destroy();
  }
}
export const visualSchema = z
  .object({
    pages: z.array(pageSchema).max(5),
    observations: z
      .array(
        z
          .object({
            page: z.number().int().positive(),
            description: z.string().max(1800),
            limitations: z.string().max(1000),
          })
          .strict(),
      )
      .max(15),
  })
  .strict();
export async function readSnapshotPages(
  bytes: Buffer,
  selected: Page[],
  configuration: AssessmentAIConfig,
) {
  const images = await renderVisualPages(
    bytes,
    selected.map((page) => page.page),
  );
  return transcribePages(selected, undefined, images, configuration);
}

export async function readVisualPages(
  bytes: Buffer,
  pages: Page[],
  start: number,
) {
  const selected = pages.slice(start, start + 5);
  const source = await PDFDocument.load(bytes, {
    ignoreEncryption: false,
    updateMetadata: false,
  });
  const part = await PDFDocument.create();
  for (const page of await part.copyPages(
    source,
    selected.map((page) => page.page - 1),
  ))
    part.addPage(page);
  return transcribePages(selected, Buffer.from(await part.save()), []);
}

async function transcribePages(
  selected: Page[],
  pdf: Buffer | undefined,
  images: { page: number; dataUrl: string }[],
  configuration?: AssessmentAIConfig,
) {
  const numbers = selected.map((page) => page.page);
  const response = await structured(
    visualSchema,
    "Transcribe the supplied page images or PDF pages accurately, including table cells, chart labels, legends and important visual evidence. Never infer numerical values from bars without labelled values. Physical PDF page numbers in this excerpt map to original pages as supplied. Return one text entry per page using original page numbers, extraction ocr and readable true only when confidently legible. If genuinely blank, return text [Blank page], readable true. Keep actual text verbatim, with reading order; record visual descriptions separately as observations, not quotations. Explicitly record illegible elements. Do not assess or score.",
    {
      pageMapping: numbers.map((page, index) => ({
        excerpt: index + 1,
        original: page,
      })),
      existingText: selected,
    },
    pdf,
    images,
    configuration,
  );
  if (
    response.data.pages.length !== numbers.length ||
    response.data.pages.some((p, i) => p.page !== numbers[i])
  )
    throw new AIError(
      "OCR_PAGE_MAPPING_MISMATCH",
      true,
      undefined,
      undefined,
      response.usage,
    );
  return response;
}
