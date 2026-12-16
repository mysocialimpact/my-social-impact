// Stream mono PCM in short blocks and flush the last block before signalling completion.
class PinkyDictationProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const settings = options?.processorOptions;
    // Existing tabs without settings still expect the original sample rate.
    this.targetRate = settings?.sampleRate ?? 16000;
    this.maxSamples = Math.round(this.targetRate * (settings?.maxSeconds ?? 60));
    this.output = new Int16Array(this.targetRate / 10);
    this.used = 0;
    this.total = 0;
    this.clock = 0;
    this.sum = 0;
    this.count = 0;
    this.peak = 0;
    this.finished = false;
    this.port.onmessage = ({ data }) => {
      if (data === "stop") this.finish();
    };
  }

  flush() {
    if (!this.used) return;
    const pcm = this.output.slice(0, this.used);
    this.port.postMessage({ pcm, peak: this.peak, total: this.total }, [pcm.buffer]);
    this.used = 0;
    this.peak = 0;
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.flush();
    this.port.postMessage({ finished: true });
  }

  process(inputs) {
    if (this.finished) return false;
    const input = inputs[0][0];
    if (!input) return true;
    for (const sample of input) {
      this.peak = Math.max(this.peak, Math.abs(sample));
      this.sum += sample;
      this.count++;
      this.clock += this.targetRate;
      if (this.clock < sampleRate) continue;
      this.clock -= sampleRate;
      const value = Math.max(-1, Math.min(1, this.sum / this.count));
      this.output[this.used++] = Math.round(value * (value < 0 ? 32768 : 32767));
      this.sum = 0;
      this.count = 0;
      this.total++;
      if (this.used === this.output.length) this.flush();
      if (this.total >= this.maxSamples) {
        this.finish();
        return false;
      }
    }
    return true;
  }
}

registerProcessor("pinky-dictation", PinkyDictationProcessor);
