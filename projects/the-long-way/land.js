// All coordinates are in a 1000-unit-tall viewport. Cache distant scenery separately from the moving verge.
window.makeLandscape = function (W, ratio) {
  const slim = W <= 1000,
    span = Math.min(W, 1800),
    horizon = slim ? 580 : 587,
    pad = 100;
  const palettes = [
    ["#ffa353", "#ffda84", "#fff3b5", "#ffb14c", "#f68737", "#de5123", "#ac3021", "#702025", "#381822", "#261722"],
    ["#539baa", "#acd4c6", "#fff4cc", "#bed7cd", "#77a9aa", "#4e838a", "#34646c", "#18494a", "#103434", "#102627"],
    ["#e66562", "#ffae6a", "#ffdb89", "#da7c67", "#aa5556", "#694459", "#44344b", "#36243c", "#262035", "#221932"],
    ["#0f102c", "#39346e", "#d9edee", "#78639f", "#514681", "#38326a", "#28254d", "#211d42", "#191732", "#121128"],
  ];
  const cache = new Map();
  function gen(seed) {
    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function surface(h) {
    const c = document.createElement("canvas"),
      k = Math.min(1.8, ratio);
    c.width = Math.round((W + 2 * pad) * k);
    c.height = Math.round(h * k);
    const g = c.getContext("2d");
    g.scale(k, k);
    g.translate(pad, 0);
    return g;
  }
  function poly(g, col, ...a) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    g.closePath();
    g.fill();
  }
  function line(g, col, d, ...p) {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.strokeStyle = col;
    g.lineWidth = d;
    g.stroke();
  }
  function disc(g, x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function grad(g, y, h, ...cols) {
    const q = g.createLinearGradient(0, y, 0, h);
    cols.forEach((v, i) => q.addColorStop(i / (cols.length - 1), v));
    return q;
  }
  function pine(g, x, y, s, col, r) {
    g.fillStyle = col;
    g.fillRect(x - s * 0.016, y - s, s * 0.032, s);
    g.beginPath();
    g.moveTo(x, y - s);
    for (let side of [1, -1]) {
      for (let j = 0; j < 14; j++) {
        let i = side === 1 ? j : 13 - j,
          t = (i + 1) / 16;
        const a = x + side * s * (0.015 + t * 0.196) * (0.7 + 0.5 * r()),
          b = y - s + s * t;
        if (side === 1) g.lineTo(x + (a - x) * 0.44, b - 0.039 * s);
        g.lineTo(a, b);
        if (side === -1) g.lineTo(x + (a - x) * 0.44, b - 0.039 * s);
      }
      g.lineTo(x, side === 1 ? y - s * 0.22 : y - s);
    }
    g.fill();
  }
  function make(id) {
    const c = palettes[id],
      r = gen(76 + id * 454),
      sky = surface(610),
      back = surface(620),
      mid = surface(630);
    const sunX = W * (slim ? 0.746 : 0.706),
      sunY = slim ? 390 : 343,
      radius = (id === 3 ? 63 : slim ? 103 : 159) * Math.min(1, W / 510);
    sky.fillStyle = grad(sky, 0, horizon, c[0], c[1], id === 3 ? "#ed8986" : "#ffdf94");
    sky.fillRect(-pad, 0, W + 2 * pad, 610);
    if (id === 3) {
      for (let i = 0; i < 1350; i++) {
        const x = r() * (W + 180) - 90,
          y = r() * 540;
        sky.globalAlpha = r() * 0.8 + 0.2;
        disc(sky, x, y, 0.2 + 1.1 * r(), c[2]);
        if (i % 40 === 0) {
          poly(
            sky,
            c[2],
            x - 4,
            y,
            x - 0.7,
            y - 0.9,
            x,
            y - 6,
            x + 0.7,
            y - 0.9,
            x + 4,
            y,
            x + 0.7,
            y + 0.9,
            x,
            y + 6,
            x - 0.7,
            y + 0.9,
          );
        }
      }
      sky.globalAlpha = 1;
    }
    disc(sky, sunX, sunY, radius, c[2]);
    if (id === 3)
      for (let j = 0; j < 28; j++) {
        const v = r() * 6.28,
          d = r() * radius * 0.87;
        disc(sky, sunX + Math.cos(v) * d, sunY + Math.sin(v) * d, r() * 6, "#abcddc52");
      }
    function cloud(x, y, width, h) {
      const p = [x, y];
      let v = 0;
      for (let j = 1; j <= 28; j++) {
        const t = j / 28;
        v = v * 0.53 + 0.47 * r();
        p.push(x + t * width, y - h * Math.sin(t * Math.PI) * (0.14 + 0.85 * v + Math.cos(12 * t) * 0.18));
      }
      poly(
        sky,
        id === 3 ? "#e2c3fc18" : "#fff3bcbd",
        ...p,
        x + width * 1.24,
        y + 2,
        x + width * 0.5,
        y + 4,
        x - width * 0.1,
        y + 3,
      );
      for (let j = 0; j < 3; j++)
        poly(
          sky,
          id === 3 ? "#d79cb71f" : "#fff4ce99",
          x + width * r(),
          y + 9 + j * 6,
          x + width * 0.97,
          y + 7 + j * 6,
          x + width * 1.13,
          y + 8 + j * 6,
        );
    }
    for (let i = 0; i < 10; i++) cloud(W * (0.39 + 0.75 * r()), 135 + r() * 340, 66 + 230 * r(), 4 + r() * 29);
    cloud(sunX - radius * 1.68, sunY + radius * 0.46, radius * 1.6, 19);
    function ridge(g, y, v, col) {
      const a = [-pad, 626];
      let offset = 0;
      for (let x = -pad; x < W + pad + 15; x += 9) {
        offset = offset * 0.83 + (r() - 0.5) * v * 0.22;
        a.push(x, y + offset + v * (Math.sin(x * 0.011 + y) * 0.48 + Math.cos(x * 0.036) * 0.18));
      }
      poly(g, col, ...a, W + pad, 626);
    }
    // Eroded vertical strata, lit planes and talus.
    function mesa(g, x, b, w, h, light, shadow, highlight) {
      g.save();
      g.translate(x, b);
      g.scale(w / 100, h / 100);
      let edge = [
        -102, 1, -73, -7, -53, -21, -46, -24, -43, -42, -39, -46, -37, -80, -34, -80, -33, -90, -28, -91, -27, -98,
        -15, -99, -14, -100, 22, -100, 23, -96, 32, -95, 33, -88, 36, -87, 37, -72, 42, -69, 44, -46, 49, -45, 50,
        -28, 60, -24, 83, -6, 112, 1,
      ];
      poly(g, light, ...edge);
      g.clip();
      for (let j = 0; j < 27; j++) {
        let a = r() * 94 - 47,
          b = -110 + r() * 80;
        poly(
          g,
          j % 3 ? highlight : shadow + "85",
          a,
          b,
          a + 1 + r() * 7,
          b - 7,
          a + r() * 3,
          b + 16 + r() * 60,
          a - 0.6,
          b + 20,
        );
      }
      poly(
        g,
        shadow,
        10,
        -102,
        18,
        -94,
        15,
        -90,
        15,
        -75,
        11,
        -69,
        13,
        -54,
        2,
        -51,
        0,
        -39,
        -8,
        -38,
        -8,
        -32,
        -17,
        -27,
        -16,
        -20,
        -48,
        1,
        135,
        2,
        100,
        -112,
      );
      for (let i = 0; i < 50; i++) {
        let a = r() * 120 - 60,
          b = -95 + r() * 90;
        poly(g, i % 3 ? shadow + "94" : light + "90", a, b, a + 2 + r() * 5, b - 0.4, a - 2, b + 1);
        if (i < 18) poly(g, highlight, a, b, a + 0.4 + r() * 1.4, b, a - 1, b + 15 * r());
      }
      for (let j = 0; j < 12; j++) {
        let a = -65 + 100 * r();
        poly(g, j % 2 ? shadow + "71" : highlight, a - 26, 1, a - 26 + r() * 9, 1, a, -22 * r() - 4);
      }
      g.restore();
    }
    function peak(x, y, w, base, col, shade, snow) {
      const h = base - y,
        edge = [x - w, base];
      for (let j = -40; j <= 40; j++) {
        const f = Math.abs(j / 40);
        edge.push(x + (w * j) / 40, y + h * (f + (r() - 0.4) * 0.076 + Math.sin(f * 13) * 0.04));
      }
      poly(back, col, ...edge, x + w, base);
      back.save();
      back.clip();
      poly(
        back,
        shade,
        x,
        y - 20,
        x - w * 0.12,
        y + h * 0.33,
        x + w * 0.03,
        y + h * 0.31,
        x - w * 0.3,
        base,
        x + w * 1.2,
        base,
        x + w * 1.2,
        y - 40,
      );
      if (snow) {
        let p = [x - w, y - 30, x + w, y - 30];
        for (let j = 22; j >= -22; j--) {
          p.push(x + (w * j) / 26, y + h * (0.18 + 0.36 * Math.abs(j / 22) + r() * 0.22));
        }
        poly(back, "#fff6db", ...p);
        for (let j = 0; j < 32; j++) {
          const v = (r() - 0.5) * 1.5;
          poly(
            back,
            j % 2 ? "#a0c8ce" : shade,
            x + w * v,
            base,
            x + w * (v + 0.12),
            base,
            x + w * v * 0.57,
            y + h * (0.07 + r() * 0.35 + Math.abs(v) * 0.55),
          );
        }
      }
      back.restore();
    }
    if (id === 0 || id === 3) {
      ridge(back, 510, 36, c[3]);
      const formations = [
        [-0.03, 130, 47],
        [0.329, 132, 61],
        [0.48, 58, 145],
        [0.535, 35, 123],
        [0.73, 100, 120],
        [0.79, 75, 180],
        [0.88, 90, 130],
      ];
      for (const [u, w, h] of formations)
        mesa(back, W * u, 559, w * (slim ? 0.45 : 1), h * (slim ? 0.56 : 1), c[4], c[5], c[3] + "99");
      ridge(back, 542, 33, c[5]);
      const m = slim ? 0.61 : 1;
      mesa(mid, W * 0.948, 578, 255 * m, 375 * m, c[5], c[7], c[4] + "88");
      mesa(mid, W * 0.839, 560, 65 * m, 241 * m, c[5], c[6], c[4] + "aa");
      mesa(mid, W * 0.429, 594, 119 * m, 110 * m, c[6], c[7], c[5] + "aa");
      ridge(mid, 575, 22, c[6]);
      poly(mid, c[7], -pad, 539, W * 0.12, 578, W * 0.35, 589, W * 0.48, 600, -pad, 616);
      poly(mid, c[7], W * 0.76, 596, W * 0.93, 508, W + pad, 443, W + pad, 615);
    } else if (id === 1) {
      ridge(back, 407, 90, c[3]);
      for (let i = 0; i < 7; i++) peak((W * i) / 6, 315 + r() * 100, 255, 618, c[4], c[5], true);
      peak(W * 0.81, slim ? 268 : 168, slim ? 222 : 450, 610, c[4], c[5], true);
      peak(W * 0.53, 320, 260, 617, c[4], c[5], true);
      ridge(mid, 505, 56, c[5]);
      for (let i = 0; i < 320; i++) {
        let x = r() * (W + 200) - 100,
          v = Math.abs(x / W - 0.53) * 2;
        pine(mid, x, 597 - v * v * 104, 25 + r() * (36 + v * 62), c[6], r);
      }
      ridge(mid, 567, 26, c[6]);
      for (let i = 0; i < 180; i++) {
        let x = r() * (W + 200) - 100,
          v = Math.abs(x / W - 0.5) * 2;
        pine(mid, x, 618 - v * v * 72, 16 + r() * v * v * 175, c[7], r);
      }
      ridge(mid, 601, 27, c[7]);
    } else {
      back.fillStyle = grad(back, 462, 600, "#ffae77", "#915371");
      back.fillRect(-pad, 462, W + 200, 150);
      for (let j = 0; j < 410; j++) {
        const x = r() * (W + 200) - 100,
          y = r() * 142 + 462;
        back.fillStyle = Math.abs(sunX - x) < 20 + r() * 95 ? "#ffedac" : "#ffca9b75";
        back.fillRect(x, y, 2 + 42 * r(), 0.5 + r() * 2);
      }
      for (let j = 0; j < 4; j++) {
        const p = [-pad, 620, -pad, 330],
          y0 = 384 + 30 * j;
        for (let i = 0; i < 100; i++) {
          const t = i / 100;
          p.push(t * W * (0.64 - 0.072 * j), y0 + t * t * 193 + 10 * r() + 17 * Math.sin(15 * t + j));
        }
        poly(mid, c[4 + j], ...p, 0, 610);
      }
      for (let i = 0; i < 5; i++) {
        let x = W * (0.85 + i * 0.055),
          y = 520 + 20 * r();
        poly(
          mid,
          c[5],
          x - 42,
          y,
          x - 25,
          y - 11,
          x - 12,
          y - 40 * r(),
          x + 3,
          y - 49 * r(),
          x + 32,
          y - 7,
          x + 50,
          y,
        );
      }
      poly(mid, c[7], -pad, 475, W * 0.42, 560, W * 0.71, 594, W + pad, 537, W + pad, 620, -pad, 620);
    }
    if (id === 0) {
      // Sunlit haze between the desert floor and the far cliffs.
      mid.fillStyle = grad(mid, 535, 592, "#ffb04700", "#fe92337d");
      mid.fillRect(-pad, 535, W + 2 * pad, 65);
    }
    return [sky.canvas, back.canvas, mid.canvas];
  }
  function paint(g, id, shift, t) {
    if (!cache.has(id)) {
      if (cache.size >= 3) cache.delete(cache.keys().next().value);
      cache.set(id, make(id));
    }
    cache
      .get(id)
      .forEach((b, i) => g.drawImage(b, -pad + shift * [0.1, 0.41, 1][i], 0, W + 2 * pad, [610, 620, 630][i]));
    if (id !== 3) {
      for (let i = 0; i < 6; i++) {
        const a = t * 0.8 + i * 2,
          x = W * (slim ? 0.6 : 0.56) + i * 13 + 24 * Math.sin(t * 0.13) + shift * 0.35,
          y = (slim ? 327 : 245) - i * 6 + Math.sin(i * 1.8) * 12 + Math.cos(a) * 3,
          s = slim ? 4 : 7 + (i % 3) * 2;
        const h = s * (0.45 + 0.28 * Math.sin(3 * t + i));
        poly(
          g,
          palettes[id][8],
          x - s,
          y - h,
          x - s * 0.3,
          y - h * 0.76,
          x,
          y,
          x + s * 0.3,
          y - h * 0.76,
          x + s,
          y - h,
          x + s * 0.4,
          y - h * 0.27,
          x,
          y + 2,
        );
      }
    } else {
      const f = (t / 9) % 1;
      if (f < 0.16) {
        let x = W * 0.68 - f * W * 2,
          y = 100 + f * 925;
        line(g, "#fffeeaab", 1.4, x, y, x + 50, y - 27);
        disc(g, x, y, 2, "#fffbd3");
      }
    }
  }
  function plant(g, id, x, y, h, col, seed) {
    const r = gen((seed * 991) | 0);
    g.save();
    g.translate(x, y);
    g.scale(h / 100, h / 100);
    if (id === 1) pine(g, 0, 0, 100, col, r);
    else if (id === 2) {
      const tx = 8 + 12 * r();
      poly(g, col, -4, 0, 3, 0, 6, -48, tx + 1, -84, tx - 2, -84, 1, -48);
      for (let j = 0; j < 12; j++) {
        const d = j % 2 ? 1 : -1,
          v = r() * 80 - 40;
        g.beginPath();
        g.moveTo(tx, -80);
        g.quadraticCurveTo(tx + d * 22, -101 + v * 0.38, tx + d * (18 + 23 * r()), -78 + v * 0.7);
        g.quadraticCurveTo(tx + d * 12, -90 + v * 0.38, tx, -78);
        g.fill();
      }
    } else {
      g.lineCap = "round";
      line(g, col, 8, 0, 0, 0, -97);
      for (let s of [-1, 1]) {
        const b = -30 - r() * 32,
          w = (12 + r() * 8) * s;
        g.beginPath();
        g.moveTo(0, b);
        g.quadraticCurveTo(w, b, w, b - 12);
        g.lineTo(w, b - 20 - r() * 15);
        g.strokeStyle = col;
        g.lineWidth = 6;
        g.stroke();
      }
      line(g, "#ffbd5740", 1, -2, -92, -2, -56);
    }
    g.restore();
  }
  return { paint, plant, poly, line, grad, gen, palettes, horizon, slim, span };
};
