// Some browsers that can open saved reviews do not ship Intl.Segmenter.
// Retain the entire passage there so a qualification is never cut off.
export function reportSentences(text: string): string[] {
  if (typeof Intl.Segmenter !== "function")
    return text.trim() ? [text.trim()] : [];
  return Array.from(
    new Intl.Segmenter("en-GB", { granularity: "sentence" }).segment(text),
    (part) => part.segment.trim(),
  );
}
