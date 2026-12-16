// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
/** The only accepted transport is our recorder's mono PCM WAV. */
export const PINKY_SAMPLE_RATE = 12000;
export const PINKY_RECORDING_SECONDS = 180;
const headerSize = 44;

function wavHeader(frames: number, rate = PINKY_SAMPLE_RATE) {
  const bytes = new Uint8Array(headerSize);
  const view = new DataView(bytes.buffer);
  const label = (offset: number, value: string) =>
    bytes.set(new TextEncoder().encode(value), offset);
  label(0, "RIFF");
  view.setUint32(4, 36 + frames * 2, true);
  label(8, "WAVE");
  label(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  label(36, "data");
  view.setUint32(40, frames * 2, true);
  return bytes;
}

export function pinkyRecording(chunks: Int16Array<ArrayBuffer>[]) {
  const frames = chunks.reduce((count, chunk) => count + chunk.length, 0);
  return new Blob([wavHeader(frames), ...chunks], { type: "audio/wav" });
}
