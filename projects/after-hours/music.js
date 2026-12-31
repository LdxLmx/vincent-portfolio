// Snowlight · an original 32-bar miniature for five synchronised instruments.
// Each voice is printed to a loop in memory. A single audio clock drives every part.
(function () {
  const rate = 24000,
    beat = 0.6,
    beats = 128,
    frames = rate * beat * beats;
  // Root, piano voicing and upper strings. The middle eight walks up to the dominant.
  const chords = {
    C: [36, 52, 55, 59, 62, 64],
    A: [33, 52, 55, 60, 64, 67],
    D: [38, 53, 57, 60, 64, 65],
    G: [31, 53, 57, 59, 62, 67],
    E: [40, 55, 59, 62, 67, 71],
    B: [33, 55, 58, 61, 64, 69],
    F: [29, 53, 57, 60, 64, 69],
    M: [29, 53, 56, 60, 62, 68],
    S: [35, 53, 55, 60, 62, 67],
    T: [36, 52, 55, 57, 60, 64],
    H: [40, 50, 56, 59, 64, 68],
    L: [33, 52, 55, 61, 64, 69],
  };
  // Durations in eighths. A reversed answering phrase closes each eight-bar section.
  const tune = [
    "76:3 79 83:2 81 79",
    "76:2 72 74 76:3 72",
    "77:2 81:3 79 76 74",
    "71:3 74 79:2 74:2",
    "71 74 76:2 79:3 83",
    "82:2 81 79 76:2 73:2",
    "74:3 77 81:2 84:2",
    "83:2 79 77 74:2 71 74",
    "79:3 83 86:2 84 83",
    "81:2 79 76 72:2 76:2",
    "77:2 81:3 84 83 81",
    "79:4 74:2 71:2",
    "69 72 76:2 81:2 79:2",
    "80:3 77 74:2 72 68",
    "67:2 71 74 76:3 74",
    "72:6 0:2",
    "81:2 84 81 79:2 76 72",
    "71:2 76 79 83:4",
    "81 77 74:2 76:2 77:2",
    "79:3 76 72 71 69:2",
    "74:2 77 81 84:3 81",
    "80:2 77 74 72:2 68:2",
    "67:2 72:2 74:3 77",
    "79 83 86:2 83:2 79:2",
    "76:3 79 83:2 81 79",
    "76:2 72 74 76:2 79:2",
    "77 81 84:2 83:2 81:2",
    "79:4 74:2 71 74",
    "77:2 81 84 88:2 84 81",
    "80:2 77 74 72:2 68:2",
    "67 72 76:2 79:2 83:2",
    "84:5 79 76 74",
  ];
  const form = "CADGEBDGCADGFMCTFEDADMSG" + "CADGFMCT";
  function score() {
    let seed = 341;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const cache = new Map();
    function sample(kind, n) {
      const id = kind * 200 + n;
      if (cache.has(id)) return cache.get(id);
      const life = [2.8, 2.5, 1.5, 0.34, 3.0][kind],
        wave = new Float32Array(Math.ceil(life * rate));
      const w = Math.PI * 2 * 440 * 2 ** ((n - 69) / 12);
      const { sin, exp } = Math;
      let prev = 0;
      for (let i = 0; i < wave.length; i++) {
        const t = i / rate,
          x = w * t;
        if (kind === 0) {
          // Felt hammer and a pair of slightly mistuned strings.
          wave[i] =
            (1 - exp(-t * 270)) *
            (0.53 * sin(x) +
              0.29 * sin(x * 1.0016) +
              0.23 * sin(x * 2.0003) * exp(-3 * t) +
              0.14 * sin(3.002 * x) * exp(-4 * t) +
              0.085 * sin(4.01 * x) * exp(-6 * t) +
              0.086 * sin(6.016 * x) * exp(-17 * t)) *
            exp(-2.05 * t);
        } else if (kind === 1) {
          wave[i] =
            (1 - exp(-t * 420)) *
            (0.78 * sin(x) * exp(-2.75 * t) +
              0.33 * sin(2.005 * x) * exp(-4 * t) +
              0.16 * sin(3.985 * x) * exp(-7 * t) +
              0.18 * sin(5.43 * x) * exp(-9 * t) +
              0.045 * sin(x * 1.004) * exp(-1.7 * t));
        } else if (kind === 2) {
          const pluck = x + 0.14 * (1 - exp(-31 * t));
          wave[i] =
            (1 - exp(-t * 180)) *
            exp(-3.25 * t) *
            (0.84 * sin(pluck) +
              0.45 * sin(2 * pluck) * exp(-1.9 * t) +
              0.21 * sin(3 * pluck) * exp(-3 * t) +
              0.09 * sin(5 * pluck) * exp(-12 * t));
        } else if (kind === 3) {
          const noise = random() - 0.5;
          const j = t * (n ? 1.028 : 1) * Math.PI * 2;
          wave[i] =
            (1 - exp(-t * 1100)) *
            (0.145 *
              (sin(3587 * j) + sin(4836 * j) + sin(5419 * j) + sin(6758 * j) + sin(7333 * j)) *
              exp(-22 * t) +
              (noise - prev) * (0.52 * exp(-38 * t) + 0.19 * exp(-220 * (t - 0.058) ** 2 - 14 * t)));
          prev = noise;
        } else {
          const v = x + 0.065 * sin(t * 31 + n);
          const p = v * 0.995,
            q = v * 1.006;
          wave[i] =
            0.26 * (sin(p) + sin(v) + sin(q)) +
            0.105 * (sin(2 * p) + sin(2 * q)) +
            0.098 * sin(3 * v) +
            0.05 * sin(4 * q) +
            0.027 * sin(5 * p);
        }
      }
      cache.set(id, wave);
      return wave;
    }
    function render(track) {
      const audio = new Float32Array(frames);
      function note(pos, n, vol, len) {
        if (!n && track !== 3) return;
        const wave = sample(track, n),
          start = Math.round((pos * beat + 0.003 * random()) * rate);
        const duration = Math.min(
          wave.length,
          Math.floor((len * beat + [0.37, 0.63, 0.042, 0.1, 0.33][track]) * rate),
        );
        const release = Math.min(duration * 0.55, [0.36, 0.6, 0.065, 0.04, 0.39][track] * rate);
        const attack = track === 4 ? rate * 0.22 : 1;
        for (let i = 0; i < duration; i++) {
          const index = start + i;
          audio[index < frames ? index : index - frames] +=
            wave[i] * vol * Math.min(1, i / attack, (duration - i) / release);
        }
      }
      for (let m = 0; m < 32; m++) {
        const b = m * 4,
          [root, a, c, d, e, f] = chords[form[m]],
          swing = 0.57;
        const quiet = m >= 16 && m < 20,
          end = m % 16 === 15;
        if (track === 0) {
          note(b, root + 12, 0.17, 1.25);
          [a, c, d, e].forEach((n, i) => note(b + i * 0.025, n, 0.111 - i * 0.005, 1.33));
          note(b + swing, e, 0.094, 0.62);
          note(b + 1.02, d, 0.11, 0.63);
          if (!end) {
            [a, c, e].forEach((n, i) => note(b + 1 + swing + i * 0.022, n, 0.089, 0.74));
            note(b + 2, root + 19, 0.128, 0.81);
            note(b + 2 + swing, c, 0.091, 0.6);
            note(b + 3, m % 2 ? d : e, 0.126, 0.62);
            note(b + 3 + swing, m % 2 ? e : f, 0.104, 0.44);
          } else [c, d, e, f].forEach((n, i) => note(b + 2 + i * 0.465, n, 0.107, 0.85));
        } else if (track === 1) {
          let step = 0;
          for (const token of tune[m].split(" ")) {
            const [n, k = 1] = token.split(":").map(Number);
            note(
              b + Math.floor(step / 2) + (step % 2 ? swing : 0),
              n,
              (quiet ? 0.126 : 0.157) * (step % 2 ? 0.78 : 1),
              k / 2,
            );
            step += k;
          }
        } else if (track === 2) {
          note(b, root, 0.263, 1.5);
          note(b + 2, root + (end ? 12 : 7), 0.206, 1.1);
          if (!end && m % 2) note(b + 3 + swing, chords[form[(m + 1) % 32]][0] - 1, 0.116, 0.31);
        } else if (track === 3) {
          for (let j = 0; j < 4; j++) {
            note(b + j, j % 2, j % 2 ? 0.231 : 0.135, 0.4);
            if (!quiet) note(b + j + swing, 1, 0.096, 0.21);
          }
          if (m % 8 === 7) for (let j = 0; j < 4; j++) note(b + 3 + j * 0.23, j % 2, 0.075 + j * 0.014, 0.21);
        } else {
          note(b, c, 0.063, 3.93);
          note(b + 0.044, d, 0.059, 3.94);
          note(b + 0.016, f, 0.066, 2.1);
          note(b + 2, e, 0.061, 2);
        }
      }
      return audio;
    }
    return render;
  }
  function createSnowlight() {
    const tracks = [false, false, false, false, false];
    let ctx,
      master,
      origin = 0,
      active = false,
      ready = false;
    const buses = [],
      render = score(),
      audioData = [];
    // Warm one part per idle period. Cold starts and file:// also work without a worker.
    function precompute() {
      if (ctx || audioData.length === 5) return;
      audioData.push(render(audioData.length));
      setTimeout(precompute, 90);
    }
    setTimeout(precompute, 1100);
    function connect() {
      ctx = new AudioContext();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 3;
      comp.attack.value = 0.012;
      master = ctx.createGain();
      master.gain.value = 1.07;
      master.connect(comp).connect(ctx.destination);
      const reverb = ctx.createConvolver();
      // Convolution has to use the device sample rate.
      const room = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.42), ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const x = room.getChannelData(ch);
        let noise = 0;
        for (let i = 0; i < x.length; i++) {
          noise = noise * 0.52 + (Math.random() - 0.5) * 0.48;
          x[i] = noise * (1 - i / x.length) ** 4;
        }
      }
      reverb.buffer = room;
      const wet = ctx.createGain();
      wet.gain.value = 0.19;
      reverb.connect(wet).connect(master);
      const sources = [];
      for (let i = 0; i < 5; i++) {
        const src = ctx.createBufferSource(),
          buf = ctx.createBuffer(1, frames, rate);
        buf.copyToChannel(audioData[i] || render(i), 0);
        audioData[i] = null;
        src.buffer = buf;
        src.loop = true;
        const bus = ctx.createGain(),
          pan = ctx.createStereoPanner();
        pan.pan.value = [-0.18, 0.15, 0, 0.28, -0.07][i];
        bus.gain.value = 0;
        src.connect(bus).connect(pan);
        pan.connect(master);
        if (i !== 2) pan.connect(reverb);
        buses.push(bus);
        sources.push(src);
      }
      origin = ctx.currentTime + 0.025;
      sources.forEach((s) => s.start(origin));
      ready = true;
    }
    function fail(e) {
      active = false;
      api.onchange?.();
      api.onerror?.(e.message || String(e));
    }
    function update() {
      try {
        if (active && !ready) connect();
        if (ready) {
          const now = ctx.currentTime;
          if (active) ctx.resume().catch(fail);
          buses.forEach((bus, i) => {
            bus.gain.cancelScheduledValues(now);
            bus.gain.setTargetAtTime(tracks[i] ? 1 : 0, now, 0.018);
          });
          if (!active) ctx.suspend().catch(fail);
        }
        api.onchange?.();
      } catch (e) {
        fail(e);
      }
    }
    const api = {
      tracks,
      get playing() {
        return active;
      },
      get beat() {
        return active ? Math.max(0, (ctx.currentTime - origin) / beat) % 1 : 0;
      },
      toggle(i) {
        if (!Number.isInteger(i) || i < 0 || i > 4) return;
        tracks[i] = !tracks[i];
        active = tracks.some(Boolean);
        update();
      },
      all() {
        tracks.fill(true);
        active = true;
        update();
      },
      clear() {
        tracks.fill(false);
        active = false;
        update();
      },
      playPause() {
        if (!tracks.some(Boolean)) tracks[0] = true;
        active = !active;
        update();
      },
    };
    return api;
  }
  if (typeof window !== "undefined") window.createSnowlight = createSnowlight;
  if (typeof module !== "undefined") module.exports = { score, rate, beat, frames };
})();
