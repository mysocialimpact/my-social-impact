/* Original four-part festival score and sound effects, synthesized on demand. */
(() => {
  "use strict";
  let audio,
    master,
    noise,
    enabled = true,
    step = 0,
    untilBeat = 0;
  const voices = new Set();
  const note = (midi) => 440 * 2 ** ((midi - 69) / 12);

  function wake() {
    if (!enabled || document.hidden) return;
    try {
      if (!audio) {
        const NativeAudio = window.AudioContext || window.webkitAudioContext;
        if (!NativeAudio) return;
        audio = new NativeAudio();
        master = audio.createGain();
        master.connect(audio.destination);
        noise = audio.createBuffer(
          1,
          audio.sampleRate * 0.16,
          audio.sampleRate,
        );
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
      }
      master.gain.value = 0.48;
      if (audio.state !== "running") audio.resume().catch(() => {});
    } catch {
      /* Canvas gameplay remains available without Web Audio. */
    }
  }

  function silence() {
    if (!audio) return;
    master.gain.value = 0;
    for (const voice of voices) {
      try {
        voice.stop();
      } catch {
        /* A scheduled note can finish between beats. */
      }
    }
    if (audio.state === "running") audio.suspend().catch(() => {});
  }

  function voice(
    source,
    destination,
    length,
    volume,
    delay = 0,
    attack = 0.009,
    extras = [],
  ) {
    const t = audio.currentTime + delay;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    destination.connect(gain);
    gain.connect(master);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      extras.forEach((node) => node.disconnect());
      voices.delete(source);
    };
    voices.add(source);
    source.start(t);
    source.stop(t + length + 0.02);
  }

  const audible = () =>
    enabled && audio && audio.state === "running" && master.gain.value > 0;
  function tone(hz, length, type, volume, end = hz, delay = 0) {
    if (!audible()) return;
    const source = audio.createOscillator();
    const t = audio.currentTime + delay;
    source.type = type;
    source.frequency.setValueAtTime(hz, t);
    source.frequency.exponentialRampToValueAtTime(
      Math.max(25, end),
      t + length,
    );
    voice(source, source, length, volume, delay);
  }
  function brush(hz, type, vol, length) {
    if (!audible()) return;
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    src.buffer = noise;
    filter.type = type;
    filter.frequency.value = hz;
    src.connect(filter);
    voice(src, filter, length, vol, 0, 0.003, [filter]);
  }
  function melody(notes, gap, type, length, vol) {
    notes.forEach((n, i) => tone(note(n), length, type, vol, note(n), gap * i));
  }
  function moo() {
    if (!audible()) return;
    const t = audio.currentTime,
      throat = audio.createOscillator(),
      mouth = audio.createBiquadFilter();
    throat.type = "sawtooth";
    throat.frequency.setValueAtTime(90, t);
    throat.frequency.exponentialRampToValueAtTime(125, t + 0.14);
    throat.frequency.exponentialRampToValueAtTime(68, t + 0.72);
    mouth.type = "bandpass";
    mouth.Q.value = 2.2;
    mouth.frequency.setValueAtTime(670, t);
    mouth.frequency.exponentialRampToValueAtTime(300, t + 0.7);
    throat.connect(mouth);
    voice(throat, mouth, 0.78, 0.28, 0, 0.08, [mouth]);
    melody([72, 76, 79, 84], 0.105, "sine", 0.23, 0.12);
  }
  function effect(name, count = 1) {
    if (name === "fire") tone(550, 0.11, "triangle", 0.14, 215);
    if (name === "wide") {
      tone(190, 0.24, "sawtooth", 0.055, 52);
      tone(810, 0.18, "sine", 0.17, 230);
    }
    if (name === "transform") {
      const base = [65, 69, 72, 74, 77, 81][(count - 1) % 6];
      melody([base, base + 4, base + 7], 0.049, "sine", 0.22, 0.22);
      tone(note(base + 12), 0.18, "triangle", 0.065, note(base + 12), 0.1);
    }
    if (name === "oops") melody([65, 61], 0.105, "triangle", 0.16, 0.19);
    if (name === "citation") {
      tone(140, 0.2, "square", 0.035, 95);
      brush(920, "lowpass", 0.18, 0.075);
    }
    if (name === "start")
      melody([53, 60, 65, 69], 0.08, "triangle", 0.18, 0.16);
    if (name === "cow") moo();
    if (name === "ready")
      melody([65, 72, 77, 81, 84], 0.105, "triangle", 0.29, 0.16);
    if (name === "love") {
      step = 0;
      untilBeat = 0;
      melody([53, 60, 65, 69, 72, 77, 81, 84], 0.061, "triangle", 0.37, 0.15);
      tone(85, 0.55, "sine", 0.44, 31);
    }
    if (name === "over") melody([69, 67, 64, 60], 0.16, "triangle", 0.35, 0.12);
  }

  const roots = [41, 46, 50, 48];
  const lead = [77, 0, 81, 79, 0, 77, 72, 0, 74, 77, 0, 81, 79, 0, 76, 72];
  function tick(dt, impact, dancing) {
    untilBeat -= dt;
    if (untilBeat > 0) return;
    const energy = dancing ? 1 : impact;
    untilBeat = dancing ? 0.115 : 0.225 - energy * 0.085;
    const bar = Math.floor(step / 16) % 4,
      beat = step % 16,
      root = roots[bar];
    if (beat % 4 === 0) {
      tone(90, 0.16, "sine", 0.22, 37);
      if (energy < 0.42 && beat === 0)
        tone(note(root + 12), 0.67, "triangle", 0.065);
    }
    if (energy > 0.24 && [0, 3, 6, 8, 10, 14].includes(beat)) {
      tone(
        note(root + (beat === 6 || beat === 14 ? 7 : 0)),
        0.24,
        "triangle",
        0.16,
      );
    }
    if (energy > 0.38 && beat % 4 === 2) brush(6500, "highpass", 0.08, 0.055);
    if (energy > 0.53 && (beat === 4 || beat === 12))
      brush(1850, "bandpass", 0.18, 0.085);
    if (energy > 0.6 && beat % 4 === 2) {
      [0, 4, 7].forEach((interval) =>
        tone(note(root + 24 + interval), 0.12, "triangle", 0.036),
      );
    }
    if (energy > 0.75 && lead[beat]) {
      const pitch = lead[beat] + [0, 0, -2, 0][bar];
      tone(note(pitch), 0.21, "sine", 0.085);
      if (dancing) tone(note(pitch + 12), 0.12, "triangle", 0.035);
    }
    step++;
  }
  window.WonderSound = {
    wake,
    silence,
    effect,
    tick,
    reset() {
      step = 0;
      untilBeat = 0;
    },
    enable(value) {
      enabled = value;
      if (!value) silence();
    },
  };
})();
