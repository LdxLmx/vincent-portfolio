(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    on = (type, f, o) => window.addEventListener(type, f, o);
  const canvas = $("#scene"),
    g = canvas.getContext("2d", { alpha: false }),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const stops = ["Red Rock Valley", "Sierra Pass", "Sunset Coast", "Midnight Flats"],
    times = ["06:18 AM", "11:25 AM", "06:42 PM", "11:58 PM"];
  const dialog = $("dialog"),
    keys = new Set(),
    nav = $("nav"),
    pad = (n) => String(n).padStart(2, "0");
  const mix = (a, b, t) => a + (b - a) * t,
    clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
    mod = (n) => ((n % 4) + 4) % 4;
  let W,
    H,
    k,
    land,
    frame = 0,
    last = 0,
    run = false,
    started = false,
    view = 0,
    route = 0,
    dest = 0,
    previous = -1,
    travel = 0,
    t = 0,
    vel = 0,
    steer = 0,
    aim = 0,
    drag = null,
    pan = 0,
    panGoal = 0,
    notice,
    guide = false;
  // World coordinates: the road is a fixed curve x(z). All visible objects use
  // the same camera station and inverse-depth projection.
  const pathX = (z) =>
    0.86 * Math.sin(0.51 * z - 0.8) + 0.19 * Math.sin(0.94 * z + 0.1) + 0.32 * Math.sin(0.22 * z);
  const slope = (z) =>
    0.4386 * Math.cos(0.51 * z - 0.8) + 0.1786 * Math.cos(0.94 * z + 0.1) + 0.0704 * Math.cos(0.22 * z);
  const curvature = (z) =>
    -0.223686 * Math.sin(0.51 * z - 0.8) - 0.167884 * Math.sin(0.94 * z + 0.1) - 0.015488 * Math.sin(0.22 * z);
  const drive = { z: 0, side: 0, turn: 0, roll: 0, pitch: 0, chase: 0, gap: 1.62, rotation: 0 };
  const parked = { ...drive };
  function advance(dt) {
    const v = vel * 1.74,
      k = curvature(drive.z);
    const ds = (dt * v) / Math.hypot(1, slope(drive.z));
    drive.z += ds;
    // Steering sets a lateral destination. Integrate the rate rather than
    // teleporting the car, and face the direction the tyres are travelling.
    const error = aim - steer;
    drive.side += (clamp(error * 3, -1.28, 1.28) - drive.side) * (1 - Math.exp(-10 * dt));
    const dx = drive.side * ds;
    steer = clamp(steer + dx, -1, 1);
    drive.rotation -= Math.hypot(ds, ds * slope(drive.z) + dx * 0.53) / 0.096;
    const damp = (n, target, rate) => mix(n, target, 1 - Math.exp(-dt * rate));
    drive.turn = damp(drive.turn, clamp(drive.side * 0.42, -0.41, 0.41), 7);
    drive.chase = damp(drive.chase, steer, 3.4);
    drive.gap = damp(drive.gap, reduce.matches ? 1.87 : 1.62 + 0.287 * vel, 3.9);
    drive.roll = damp(drive.roll, clamp((k * 0.064 + error * 0.058) * v * v, -0.056, 0.056), 6.2);
    drive.pitch = damp(drive.pitch, clamp((1.62 + 0.287 * vel - drive.gap) * 0.26, -0.038, 0.032), 8);
  }
  const dust = document.createElement("canvas");
  dust.width = dust.height = 220;
  const dc = dust.getContext("2d"),
    data = dc.createImageData(220, 220);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = data.data[i + 1] = data.data[i + 2] = Math.random() * 255;
    data.data[i + 3] = 155;
  }
  dc.putImageData(data, 0, 0);
  $(".grain").style.backgroundImage = "url(" + dust.toDataURL() + ")";
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    H = 1000;
    W = (H * w) / h;
    k = (Math.min(2.5, devicePixelRatio, Math.sqrt(4550000 / (w * h))) * h) / H;
    canvas.width = Math.round(W * k);
    canvas.height = Math.round(H * k);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    land = makeLandscape(W, k);
    paint();
    wake();
  }
  function blend(a, b, t) {
    let q = "#";
    for (let j = 1; j < 7; j += 2)
      q += Math.round(mix(parseInt(a.slice(j, j + 2), 16), parseInt(b.slice(j, j + 2), 16), t))
        .toString(16)
        .padStart(2, "0");
    return q;
  }
  function paint() {
    const { poly, line, grad, paint: sky, plant, gen, palettes, horizon: Y, slim, span } = land;
    const p = smooth(view),
      gap = drive.gap + (slim ? 0.36 : 0),
      cam = drive.z - gap;
    const world = Math.max(0, drive.z + parked.gap - drive.gap);
    const focal = span * (slim ? 0.93 : 0.66);
    const lane = slim ? 0.08 : 0.224,
      reach = slim ? 0.49 : 0.54;
    const camX = pathX(cam) + lane * 0.73 + drive.chase * reach * 0.49;
    const heading = (pathX(drive.z) - pathX(cam)) / gap;
    const followBearing = mix(heading, slope(cam), reduce.matches ? 0.18 : 0.64);
    const offset = reach * steer - lane * Math.max(0, -steer);
    const carWorldX = pathX(drive.z) + lane + offset;
    const sight = (carWorldX - camX) / gap;
    // Use off-axis framing to keep the vehicle in shot, including portrait turns.
    const margin = ((slim ? 0.16 : 0.26) * W) / focal;
    const bearing = sight - margin * Math.tanh((sight - followBearing) / margin);
    const part = Math.floor(route),
      a = mod(part),
      b = mod(part + 1),
      f = smooth((route - part - 0.68) / 0.32),
      id = f > 0.5 ? b : a,
      skyShift = (pan * 14 + -p * (bearing * 114 + drive.chase * 9)) * (slim ? 0.52 : 1);
    const c = palettes[a].map((color, i) => blend(color, palettes[b][i], f));
    const night = mix(+(a === 3), +(b === 3), f);
    sky(g, a, skyShift, t);
    if (f > 0) {
      g.globalAlpha = f;
      sky(g, b, skyShift, t);
      g.globalAlpha = 1;
    }
    const depth = 1000 - Y,
      unit = slim ? Math.max(825, W * 1.17) : span;
    function center(d) {
      const s = smooth(d / 0.158),
        u = smooth((d - 0.132) / 0.25);
      const near = (d - 0.35 + Math.sqrt((d - 0.35) ** 2 + 0.004)) * 0.5;
      const cover =
        W * 0.532 +
        span * (0.096 * s - 0.133 * u + near * (0.8 - 0.24 * Math.exp(-near * 9))) -
        0.038 * span * Math.exp(-near * 6) * u;
      const driving = W * 0.5 + focal * ((pathX(cam + 1 / Math.max(0.025, d)) - camX) * d - bearing);
      return mix(cover, driving, p);
    }
    const half = (d) => mix(unit * (0.004 + 0.51 * d), focal * (0.005 + 1.08 * d), p);
    const y = (d) => Y + d * depth;
    g.fillStyle = grad(g, Y, 1000, c[4], c[6], c[8]);
    g.fillRect(0, Y, W, depth);
    const r = gen(9872);
    for (let j = 0; j < 155; j++) {
      let d = 1 / (1 + ((r() * 13 - (world % 13) + 13) % 13)),
        xx = center(d) + (j % 2 ? 1 : -1) * half(d) * (1.1 + 6.5 * r()),
        yy = y(d),
        size = r() * unit * 0.15 * (0.3 + d);
      poly(g, c[5 + (j % 4)] + "87", xx, yy, xx + size, yy - 1 - d * 7, xx + size * 0.45, yy + 1);
    }
    // Continuous perspective ribbons for the road and shoulders.
    function ribbon(l, r, col, start = 0, end = 1) {
      const steps = Math.ceil((end - start) * 82) + 1;
      g.beginPath();
      for (let side = 0; side < 2; side++)
        for (let i = 0; i <= steps; i++) {
          const d = mix(start, end, side ? 1 - i / steps : i / steps),
            x = center(d) + half(d) * (side ? r : l);
          if (i + side) g.lineTo(x, y(d));
          else g.moveTo(x, y(d));
        }
      g.closePath();
      g.fillStyle = col;
      g.fill();
    }
    ribbon(-1.18, 1.18, grad(g, Y, 975, c[3], c[4], c[6]));
    ribbon(-1.04, 1.04, c[7]);
    ribbon(-1, 1, grad(g, Y, 975, c[6], c[8], c[9]));
    ribbon(-0.87, -0.79, "#ffbd8b0c");
    ribbon(0.62, 0.84, "#ffcead0a");
    ribbon(-0.42, -0.39, "#ffddb708");
    for (let i = 0; i < 2; i++) {
      const edge = 0.93 * (i ? 1 : -1);
      ribbon(edge - 0.014, edge + 0.014, blend("#ffda94", "#928cb6", night));
    }
    // Distance proportional to inverse depth keeps spacing correct as paint passes the camera.
    for (let j = 0; j < 55; j++) {
      const z = (j + 1 - ((world / 0.62) % 1)) * 0.62 + 0.5;
      ribbon(-0.018, 0.018, blend("#ffc247", "#e9b768", night), Math.min(1, 1 / (z + 0.313)), Math.min(1, 1 / z));
    }
    for (let j = 0; j < 125; j++) {
      const d = 1 / (1 + ((((r() * 20 - world) % 20) + 20) % 20)),
        h = half(d),
        x = center(d) + (r() - 0.5) * h * 1.75;
      line(g, "#ffd9be27", d * 1.5, x, y(d), x + (x - center(0.05)) * 0.037 * d, y(d) + 6 * d * d);
    }
    function shrub(x, yy, size, col, seed) {
      const rnd = gen(seed);
      g.beginPath();
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.2) * Math.PI) / 12,
          h = size * (0.4 + rnd() * 0.68);
        g.moveTo(x - 0.18 * size, yy);
        g.lineTo(x + h * Math.cos(a), yy - h * Math.sin(a));
        g.lineTo(x + 0.18 * size, yy);
      }
      g.fillStyle = col;
      g.fill();
    }
    function stones(x, yy, h, col) {
      poly(
        g,
        col,
        x - h * 1.65,
        yy,
        x - h,
        yy - 0.75 * h,
        x + 0.2 * h,
        yy - h,
        x + h,
        yy - 0.5 * h,
        x + h * 2,
        yy + h * 0.1,
      );
      poly(g, "#ffc16c50", x - h * 1.65, yy, x - h, yy - 0.75 * h, x + 0.2 * h, yy - h, x - h * 0.31, yy - 0.4 * h);
    }
    // Utility poles and their sagging cables.
    let lastPole;
    for (let i = 14; i >= 0; i--) {
      const d = 1 / (0.99 + (i - ((world / 1.25) % 1)) * 1.25);
      if (d <= 0 || d > 1.4) continue;
      const x = center(d) + half(d) * 1.29,
        yy = y(d),
        s = 676 * d * (slim ? 0.6 : 1),
        top = yy - s;
      const col = d < 0.178 ? c[6] : c[8];
      if (lastPole) {
        for (let j = -1; j <= 1; j += 2) {
          const ax = lastPole.x + j * lastPole.s * 0.105,
            bx = x + j * s * 0.105;
          g.beginPath();
          g.moveTo(ax, lastPole.top + lastPole.s * 0.045);
          g.quadraticCurveTo((ax + bx) / 2, (top + lastPole.top) / 2 + s * 0.173, bx, top + s * 0.045);
          g.strokeStyle = col;
          g.lineWidth = Math.max(0.75, d * 3);
          g.stroke();
        }
      }
      lastPole = { x, s, top };
      if (x - s * 0.18 > W) continue;
      poly(g, col, x - s * 0.014, yy, x + s * 0.013, yy, x + s * 0.008, top, x - s * 0.009, top);
      g.fillStyle = col;
      for (let m = 0; m < 2; m++) g.fillRect(x - s * 0.133, top + s * (0.069 + m * 0.066), s * 0.266, s * 0.013);
      for (let m of [-1, -0.55, 0.55, 1]) g.fillRect(x + m * s * 0.105, top + s * 0.043, 0.014 * s, 0.034 * s);
    }
    const verge = [];
    for (let j = 0; j < 82; j++)
      for (let side of [-1, 1]) {
        const z = j + 1 - ((world / 0.26) % 1),
          d = 1 / (0.89 + z * 0.26);
        const seed = j + Math.floor(world / 0.26) + 100 * (side + 1);
        const rng = gen(seed * 221);
        const x = center(d) + side * half(d) * (1.28 + rng() * 1.25);
        if (x < -d * 320 || x > W + 320 * d) continue;
        if (!slim && x < W * 0.284 && d > 0.12 && p < 0.6) continue;
        verge.push({ x, d, seed, kind: rng(), size: 0.58 + rng() * 0.66 });
      }
    verge.sort((a, b) => a.d - b.d);
    for (const { x, d, seed, kind, size } of verge) {
      let col = d < 0.09 ? c[6] : d < 0.23 ? c[7] : c[8],
        h = 420 * d * size * (slim ? 0.66 : 1);
      if (kind < 0.28) plant(g, id, x, y(d), h, col, seed + 1);
      else if (kind < 0.64) shrub(x, y(d), h * 0.2, col, seed);
      else stones(x, y(d), h * 0.125, col);
    }
    for (let j = 13; j >= 0; j--) {
      const d = 1 / (0.86 + (j - ((world / 0.59) % 1)) * 0.59);
      if (d > 1.07) continue;
      for (let sign of [-1, 1]) {
        const x = center(d) + sign * half(d) * 1.09,
          s = d * 109;
        g.fillStyle = c[8];
        g.fillRect(x - s * 0.09, y(d) - s, s * 0.18, s);
        g.fillStyle = "#ffdf9e";
        g.fillRect(x - s * 0.09, y(d) - s, s * 0.18, s * 0.37);
        g.fillStyle = "#ef491d";
        g.fillRect(x - s * 0.09, y(d) - s * 0.91, s * 0.18, s * 0.14);
      }
    }
    // A hand-lettered shield passes on the passenger side at each new milepost.
    for (let j = 0; j < 2; j++) {
      const d = 1 / (2.49 + 13 * j - (world % 13));
      if (d < 0.12 || d > 1.1) continue;
      const x = center(d) + half(d) * 1.77,
        yy = y(d),
        s = d * (slim ? 0.67 : 1);
      g.save();
      g.translate(x, yy);
      g.scale(s, s);
      g.fillStyle = c[9];
      g.fillRect(-7, -275, 14, 275);
      g.fillStyle = "#e7ac71";
      g.fillRect(-7, -252, 4, 250);
      g.translate(0, -285);
      for (const [scale, col] of [
        [1, "#2c1d22"],
        [0.948, "#fff2c8"],
        [0.87, "#2c1d22"],
        [0.826, "#fff2c8"],
      ]) {
        g.save();
        g.scale(scale, scale);
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(0, -88);
        for (let side of [1, -1]) {
          if (side === 1) {
            g.bezierCurveTo(27, -74, 42, -75, 66, -83);
            g.lineTo(90, -54);
            g.bezierCurveTo(59, -13, 100, 20, 75, 46);
            g.bezierCurveTo(56, 74, 28, 64, 0, 90);
          } else {
            g.bezierCurveTo(-28, 64, -56, 74, -75, 46);
            g.bezierCurveTo(-100, 20, -59, -13, -90, -54);
            g.lineTo(-66, -83);
            g.bezierCurveTo(-42, -75, -27, -74, 0, -88);
          }
        }
        g.fill();
        g.restore();
      }
      g.fillStyle = "#29181e";
      g.textAlign = "center";
      g.font = "bold 26px Space, sans-serif";
      g.fillText("ROUTE", 0, -32);
      g.fillRect(-55, -24, 110, 4);
      g.font = "68px Anton, sans-serif";
      g.fillText("04", 0, 46);
      g.restore();
    }
    if (view < 1) {
      g.save();
      g.translate(-p * W * 0.65, 0);
      const w = W * (slim ? 0.22 : 0.31);
      poly(
        g,
        c[9],
        0,
        676,
        w * 0.13,
        732,
        w * 0.27,
        729,
        w * 0.42,
        761,
        w * 0.58,
        769,
        w * 0.72,
        820,
        w * 1.34,
        937,
        w * 1.6,
        1000,
        0,
        1000,
      );
      if (!slim) plant(g, id, w * 0.061, 781, 173, c[8], 26);
      for (let j = 0; j < 28; j++) shrub(w * r(), 810 + r() * 126, 30 + r() * 128, c[9], j * 27);
      stones(0.29 * w, 830, 85, c[9]);
      stones(0.59 * w, 868, 48, c[9]);
      g.restore();
    }
    g.fillStyle = grad(g, slim ? 765 : 797, 1000, "#170f1800", "#140e17bd", "#120c13ee");
    g.fillRect(0, 750, W, 250);
    const boost = reduce.matches ? 0 : clamp((vel - 0.83) / 0.76);
    if (boost > 0) {
      // Radial glints stay out of the lane and grow under acceleration.
      g.save();
      g.globalAlpha = boost * 0.53;
      for (let i = 0; i < 38; i++) {
        const q = ((world / 0.598 + i * 0.3627) % 1) ** 2,
          side = i % 2 ? 1 : -1;
        const start = W * 0.5 + side * W * (0.34 + 0.16 * q),
          end = start + side * W * 0.12 * q;
        const sy = Y + ((i % 9) + 2) * 22 * q;
        line(g, "#fff4b57a", q * 2, start, sy, end, sy + 30 * q);
      }
      g.restore();
    }
    const yaw = mix(-1, clamp((Math.atan(slope(drive.z) + drive.turn) - Math.atan(sight)) / 0.9, -0.7, 0.7), p);
    const size = mix(
      Math.min(W * (slim ? 0.66 : 0.345), slim ? 443 : 624),
      Math.min(focal * (slim ? 0.739 : 0.54), slim ? W * 0.76 : 655) / gap,
      p,
    );
    const carX = mix(W * (slim ? 0.567 : 0.676), W * 0.5 + focal * (sight - bearing), p);
    const carY = mix(slim ? 776 : 841, y(1 / gap), p);
    if (night > 0) {
      g.save();
      g.globalAlpha = night * 0.38;
      for (let side of [-1, 1])
        poly(
          g,
          grad(g, Y, carY, "#fffab500", "#fffab5cc"),
          carX + side * size * 0.33,
          carY - 25,
          carX - size * 0.64,
          Y + 55,
          carX + size * 0.48,
          Y + 40,
        );
      g.restore();
    }
    if (window.drawCar)
      window.drawCar(g, carX, carY, size, yaw, drive.rotation, keys.has("ArrowDown"), night, {
        follow: p,
        roll: reduce.matches ? 0 : p * drive.roll,
        pitch: reduce.matches ? 0 : p * drive.pitch,
        bounce: reduce.matches ? 0 : p * 0.007 * Math.sin(drive.z * 12) * vel,
      });
    sync(id, p);
  }
  let engine = null,
    sound = false;
  function audio() {
    if (!sound || !window.AudioContext) return;
    if (!engine) {
      const ctx = new AudioContext(),
        out = ctx.createGain(),
        filter = ctx.createBiquadFilter();
      out.gain.value = 0;
      out.connect(ctx.destination);
      filter.frequency.value = 160;
      filter.connect(out);
      const osc = [1, 1.009, 2.5].map(() => {
        const s = ctx.createOscillator();
        s.type = "sawtooth";
        s.connect(filter);
        s.start();
        return s;
      });
      const wind = ctx.createBufferSource(),
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
        lpf = ctx.createBiquadFilter(),
        volume = ctx.createGain();
      const channel = noise.getChannelData(0);
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
      wind.buffer = noise;
      wind.loop = true;
      wind.connect(lpf);
      lpf.connect(volume);
      volume.connect(out);
      wind.start();
      engine = { ctx, out, osc, filter, volume, lpf };
    }
    const { ctx, out, osc, filter, volume, lpf } = engine,
      now = ctx.currentTime;
    const v = clamp(vel, 0, 1.65),
      rpm = 29 + v * 28 + 2 * Math.sin(travel * 1.7) + 0.6 * Math.sin(t * 8);
    osc.forEach((o, i) => o.frequency.setTargetAtTime(rpm * [1, 1.016, 2.5][i], now, 0.08));
    out.gain.setTargetAtTime(run || !started ? 0.048 : 0, now, 0.11);
    filter.frequency.setTargetAtTime(96 + v * 94, now, 0.15);
    volume.gain.setTargetAtTime(0.62 + v * 2.5, now, 0.1);
    lpf.frequency.setTargetAtTime(360 + v * 750, now, 0.2);
  }
  $("#sound").onclick = () => {
    if (!window.AudioContext) return tell("Audio unavailable");
    sound = !sound;
    $("#soundText").textContent = sound ? "Sound on" : "Sound off";
    $("#sound").setAttribute("aria-pressed", sound);
    if (sound) {
      audio();
      engine.ctx.resume();
    } else engine.ctx.suspend();
  };
  function tell(msg) {
    clearTimeout(notice);
    $("#status").hidden = false;
    $("#status").textContent = msg;
    notice = setTimeout(() => ($("#status").hidden = true), 2900);
  }
  function sync(id, p) {
    if (previous !== id) {
      $("#location").textContent = $("#place").textContent = stops[id];
      $("#time").textContent = times[id];
      $("#counter").textContent = pad(id + 1);
      document.body.classList.toggle("dark", id === 3);
      nav.querySelectorAll("button").forEach((q, i) => q.setAttribute("aria-current", i === id));
      previous = id;
    }
    const n = mod(route);
    nav.style.setProperty("--progress", Math.min(n / 3, 1) * 100 + "%");
    $("#distance").textContent = "ROUTE 04   /   " + String(Math.floor(n * 36)).padStart(3, "0") + " KM";
    const cover = $("#cover"),
      hud = $("#hud");
    cover.hidden = p >= 0.58;
    cover.inert = started;
    hud.hidden = p <= 0.58;
    hud.inert = !started;
    cover.style.opacity = 1 - smooth(p / 0.58);
    cover.style.transform = "translateX(" + -p * 24 + "vw)";
    hud.style.opacity = smooth((p - 0.58) / 0.42);
    hud.style.transform = "translateX(" + -10 * (1 - p) + "vw)";
  }
  function playback(v) {
    run = v;
    $("#play").innerHTML = run
      ? '<svg viewBox="0 0 24 24"><path stroke-width="4" d="M8 4v16M16 4v16"/></svg>'
      : '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4L20 12 6 20Z"/></svg>';
    $("#play").setAttribute("aria-label", run ? "Pause" : "Resume");
    audio();
    wake();
  }
  function start() {
    started = true;
    playback(true);
    if (!guide) {
      guide = true;
      tell(
        innerWidth < 700 ? "Drag to steer · Tap Ⅱ to pause" : "Drag or ← → to steer   /   ↑ accelerate   ↓ brake",
      );
    }
  }
  function home() {
    started = false;
    dest = route = 0;
    aim = steer = 0;
    Object.assign(drive, parked);
    travel = 0;
    vel = 0;
    playback(false);
    $("#status").hidden = true;
  }
  function go(i) {
    const base = Math.floor(route / 4) * 4,
      goal = base + i;
    dest = goal + (goal - route > 2 ? -4 : route - goal > 2 ? 4 : 0);
    started = true;
    playback(!reduce.matches);
    $("#status").hidden = true;
  }
  function step(by) {
    const origin = Math.abs(dest - route) > 0.005 ? dest : Math.floor(route + 0.16);
    const next = origin + by;
    go(mod(next));
    dest = next;
  }
  function wake() {
    if (!frame && !document.hidden && !dialog.open) frame = requestAnimationFrame(loop);
  }
  function loop(now) {
    frame = 0;
    const dt = Math.min(0.052, (now - last) / 1000 || 0.016);
    last = now;
    const ease = (rate) => (reduce.matches ? 1 : 1 - Math.exp(-dt * rate));
    view += (Number(started) - view) * ease(4.1);
    if (Math.abs(view - Number(started)) < 0.001) view = Number(started);
    const shifting = Math.abs(route - dest) > 0.00001;
    if (shifting) {
      route += (dest - route) * ease(3.6);
      if (Math.abs(dest - route) < 0.003) route = dest;
    }
    if ((!reduce.matches && !started) || run) t += dt;
    const target = run ? (keys.has("ArrowDown") ? 0 : keys.has("ArrowUp") ? 1.61 : 0.83) : 0;
    if (run) vel += (target - vel) * (1 - Math.exp(-dt * (keys.has("ArrowDown") ? 4 : 2.9)));
    if (Math.abs(vel - target) < 0.001) vel = target;
    if (!drag) aim = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    if (run) {
      advance(dt);
      travel += dt * vel;
      if (!shifting && started) route = dest = route + (dt * vel) / 17;
    }

    pan += (panGoal - pan) * ease(3);
    paint();
    audio();
    if (run || shifting || view !== Number(started) || vel > 0.001 || (!started && !reduce.matches)) wake();
  }
  stops.forEach((name, i) => {
    for (const parent of [nav, $("#stops")]) {
      const el = document.createElement("button");
      el.setAttribute("aria-label", name);
      el.title = name;
      if (parent !== nav) el.innerHTML = "<span>" + pad(i + 1) + "</span>" + name;
      el.onclick = () => {
        if (dialog.open) dialog.close();
        go(i);
      };
      parent.append(el);
    }
  });
  $("#drive").onclick = start;
  $("#home").onclick = home;
  $("#play").onclick = () => playback(!run);
  $("#prev").onclick = () => step(-1);
  $("#next").onclick = () => step(1);
  function showMenu() {
    keys.clear();
    drag = null;
    aim = 0;
    dialog.showModal();
    if (engine) engine.ctx.suspend();
    cancelAnimationFrame(frame);
    frame = 0;
  }
  $("#menu").onclick = $("#info").onclick = showMenu;
  $("#close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (sound) engine.ctx.resume();
    wake();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  };
  function save() {
    const photo = document.createElement("canvas");
    photo.width = canvas.width;
    photo.height = canvas.height;
    const q = photo.getContext("2d");
    q.drawImage(canvas, 0, 0);
    q.globalCompositeOperation = "overlay";
    q.globalAlpha = 0.31;
    q.fillStyle = q.createPattern(dust, "repeat");
    q.fillRect(0, 0, photo.width, photo.height);
    q.globalAlpha = 1;
    q.globalCompositeOperation = "source-over";
    q.scale(photo.width / W, photo.height / H);
    q.fillStyle = previous === 3 ? "#fff4d3" : "#291821";
    const m = W * 0.05,
      s = Math.min(134, W * 0.104);
    q.font = s + "px Anton, sans-serif";
    q.fillText("THE LONG WAY.", m, 55 + s);
    q.font = "bold " + Math.min(23, W * 0.032) + "px Plex, monospace";
    q.fillText("04   /   " + stops[previous].toUpperCase() + "   ·   " + times[previous], m, 95 + s);
    q.fillStyle = "#fff4d3";
    q.font = 'bold 27px Space, "PingFang SC", sans-serif';
    q.fillText("李东晓", m, 947);
    photo.toBlob((blob) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "Vincent-" + stops[previous].replaceAll(" ", "-") + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    });
  }
  $("#save").onclick = save;
  let lastWheel = 0;
  on(
    "wheel",
    (e) => {
      if (dialog.open || e.ctrlKey || Math.abs(e.deltaY) < 8) return;
      const now = performance.now();
      if (lastWheel && now - lastWheel < 880) return;
      lastWheel = now;
      if (!started) {
        if (e.deltaY > 0) start();
      } else if (mod(route) < 0.7 && e.deltaY < 0) home();
      else step(Math.sign(e.deltaY));
    },
    { passive: true },
  );
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, base: steer };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (drag && started) {
      aim = clamp(drag.base + (e.clientX - drag.x) / (innerWidth * 0.24), -1, 1);
      wake();
    } else panGoal = (e.clientX / innerWidth) * 2 - 1;
  };
  canvas.onpointerup = (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y,
      dx = e.clientX - drag.x;
    if (Math.abs(dy) > Math.max(55, Math.abs(dx) * 1.45) && started) step(-Math.sign(dy));
    else if (!started) start();
    drag = null;
    aim = 0;
    wake();
  };
  canvas.onpointercancel = () => {
    drag = null;
    aim = 0;
    wake();
  };
  on("keydown", (e) => {
    if (dialog.open || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === "Space" && e.target.closest("button,a") && e.target.matches(":focus-visible")) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      keys.add(e.key);
      if (!started) start();
      wake();
      return;
    }
    if (e.repeat) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!started) start();
      else playback(!run);
    }
    if (e.code === "KeyS") save();
    if (e.code === "KeyI") showMenu();
    if (e.key === "PageDown") step(1);
    if (e.key === "PageUp") step(-1);
    if (e.key === "Escape" || e.key === "Home") home();
    if (/^[1-4]$/.test(e.key)) go(+e.key - 1);
  });
  on("keyup", (e) => {
    keys.delete(e.key);
    wake();
  });
  on("blur", () => {
    keys.clear();
    drag = null;
    aim = 0;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      engine?.ctx.suspend();
    } else if (!dialog.open) {
      if (sound) engine.ctx.resume();
      wake();
    }
  });
  reduce.addEventListener("change", () => {
    if (reduce.matches) playback(false);
    wake();
  });
  on("resize", resize);
  resize();
  playback(false);
})();
