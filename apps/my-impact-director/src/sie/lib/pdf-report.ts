import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ReportDetail } from "./models";
import { PILLARS } from "./questions";

const orange = rgb(1, 0.353, 0.122);
const black = rgb(0.043, 0.043, 0.043);
const grey = rgb(0.42, 0.42, 0.42);
const line = rgb(0.86, 0.85, 0.83);

function wrap(text: string, max: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (`${current} ${word}`.trim().length > max) { lines.push(current); current = word; }
    else current = `${current} ${word}`.trim();
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildReportPdf(report: ReportDetail) {
  const document = await PDFDocument.create();
  const page = document.addPage([841.89, 595.28]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const logo = await document.embedPng(readFileSync(path.join(process.cwd(), "public", "sie", "my-social-impact-wordmark.png")));
  const { width, height } = page.getSize();

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  page.drawRectangle({ x: 0, y: 0, width: 170, height, color: black });
  page.drawImage(logo, { x: 19, y: 501, width: 132, height: 132 * logo.height / logo.width });
  page.drawText("SOCIAL IMPACT\nMATURITY ASSESSMENT", { x: 34, y: 408, size: 9, font: bold, color: rgb(1,1,1), lineHeight: 12 });
  page.drawCircle({ x: 85, y: 300, size: 61, color: orange });
  page.drawCircle({ x: 85, y: 300, size: 51, color: black });
  page.drawText(report.overall.toFixed(1), { x: 57, y: 290, size: 32, font: bold, color: rgb(1,1,1) });
  page.drawText("OUT OF 5", { x: 62, y: 275, size: 7, font: bold, color: rgb(.72,.72,.72) });
  page.drawText(report.maturity.toUpperCase(), { x: 34, y: 210, size: 10, font: bold, color: orange, maxWidth: 105, lineHeight: 13 });
  page.drawText("A subjective baseline for focused improvement.", { x: 34, y: 170, size: 8, font: regular, color: rgb(.72,.72,.72), maxWidth: 102, lineHeight: 11 });
  page.drawText(`Generated ${new Date(report.generatedAt).toLocaleDateString("en-GB")}`, { x: 34, y: 40, size: 7, font: regular, color: rgb(.55,.55,.55) });

  page.drawText(report.organisationName, { x: 200, y: 530, size: 23, font: bold, color: black });
  page.drawText("Your five-pillar baseline", { x: 200, y: 507, size: 9, font: regular, color: grey });
  page.drawLine({ start: { x: 200, y: 490 }, end: { x: 808, y: 490 }, thickness: 1, color: line });

  report.pillarScores.forEach((score, index) => {
    const x = 200 + index * 122;
    const pillar = PILLARS.find((item) => item.key === score.pillar)!;
    page.drawText(pillar.number, { x, y: 457, size: 16, font: bold, color: orange });
    page.drawText(pillar.label.toUpperCase(), { x, y: 438, size: 7.5, font: bold, color: black });
    page.drawText(score.score.toFixed(1), { x, y: 400, size: 23, font: bold, color: black });
    page.drawRectangle({ x, y: 383, width: 92, height: 5, color: line });
    page.drawRectangle({ x, y: 383, width: 92 * (score.score / 5), height: 5, color: orange });
  });

  const columnWidth = 280;
  page.drawText("KEY STRENGTHS", { x: 200, y: 344, size: 9, font: bold, color: black });
  page.drawText("PRIORITY OPPORTUNITIES", { x: 510, y: 344, size: 9, font: bold, color: black });
  report.strengths.slice(0, 3).forEach((question, index) => {
    const y = 314 - index * 58;
    page.drawRectangle({ x: 200, y: y + 4, width: 12, height: 12, color: orange });
    wrap(question.statement, 43).slice(0, 2).forEach((text, lineIndex) => page.drawText(text, { x: 222, y: y + 8 - lineIndex * 11, size: 8, font: lineIndex === 0 ? bold : regular, color: black, maxWidth: columnWidth - 20 }));
  });
  report.opportunities.slice(0, 3).forEach((question, index) => {
    const y = 314 - index * 58;
    page.drawCircle({ x: 516, y: y + 10, size: 6, borderColor: orange, borderWidth: 2 });
    wrap(question.statement, 43).slice(0, 2).forEach((text, lineIndex) => page.drawText(text, { x: 532, y: y + 8 - lineIndex * 11, size: 8, font: lineIndex === 0 ? bold : regular, color: black, maxWidth: columnWidth - 20 }));
  });

  page.drawRectangle({ x: 200, y: 42, width: 608, height: 82, color: rgb(.955,.95,.94) });
  page.drawText("RECOMMENDED NEXT STEP", { x: 218, y: 101, size: 8, font: bold, color: orange });
  wrap(report.recommendation, 91).slice(0, 2).forEach((text, index) => page.drawText(text, { x: 218, y: 78 - index * 13, size: 10, font: index === 0 ? bold : regular, color: black }));
  page.drawText("We architect the journey. We stay close to delivery.", { x: 588, y: 22, size: 7, font: bold, color: grey });
  return document.save();
}
