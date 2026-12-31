// Everything on the walls, the floor and outside the window is drawn locally.
window.makePrints = function (T) {
  const tau = Math.PI * 2;
  function rng(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  function surface(w, h, paint) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    const ctx = el.getContext("2d");
    paint?.(ctx, w, h);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return { ctx, map };
  }
  function dot(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function rect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function noise(c, w, h, alpha, count) {
    const random = rng(44);
    c.save();
    c.globalAlpha = alpha;
    for (let i = 0; i < count; i++)
      rect(c, random() * w, random() * h, random() * 2.7 + 0.4, 1.4, random() > 0.5 ? "#ffeac0" : "#1d142b");
    c.restore();
  }
  function wood(col) {
    return surface(1024, 128, (c, w, h) => {
      const random = rng(204);
      rect(c, 0, 0, w, h, col);
      for (let k = 0; k < 900; k++) {
        let x = random() * w,
          y = random() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 55, y + random() * 4, x + 140, y - 4, x + random() * 510, y + random() * 4);
        c.strokeStyle = random() < 0.48 ? "#33132a25" : "#f3b26822";
        c.lineWidth = 0.18 + random() * 1.2;
        c.stroke();
      }
      rect(c, 0, 0, w, 3, "#ffda9625");
      rect(c, 0, h - 2, w, 2, "#1f091e44");
    }).map;
  }
  function poster(id) {
    return surface(540, 760, (c, w, h) => {
      const cream = "#f6edd9",
        gold = "#f2c563",
        crimson = "#c92b2a",
        spruce = "#112c24",
        pine = "#1e4e3c",
        pineMid = "#2b6b50",
        ink = "#14201c";
      rect(c, 0, 0, w, h, cream);
      rect(c, 26, 30, 488, 610, id === 0 ? spruce : id === 1 ? "#a82422" : "#12242d");
      c.save();
      c.beginPath();
      c.rect(26, 30, 488, 610);
      c.clip();
      const rand = rng(900 + id * 37);
      if (id === 0) {
        // SNOWLIGHT / 01: Deep spruce winter sky, crimson moon, snowy evergreen hills & North Star
        for (let i = 0; i < 42; i++) {
          dot(c, 36 + rand() * 468, 42 + rand() * 290, 1.4 + rand() * 2.4, rand() > 0.35 ? cream : gold);
        }
        dot(c, 270, 224, 118, crimson);
        // Subtle 4-point North Star inside upper sky
        c.save();
        c.translate(392, 118);
        c.fillStyle = gold;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const r = i % 2 === 0 ? 34 : 9;
          if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.fill();
        c.restore();
        // Rolling snowy hill silhouettes
        c.fillStyle = pine;
        c.beginPath();
        c.moveTo(0, 430);
        c.quadraticCurveTo(185, 315, 540, 420);
        c.lineTo(540, 660);
        c.lineTo(0, 660);
        c.fill();
        c.fillStyle = cream;
        c.beginPath();
        c.moveTo(0, 470);
        c.quadraticCurveTo(320, 385, 540, 465);
        c.lineTo(540, 660);
        c.lineTo(0, 660);
        c.fill();
        // Minimalist layered geometric spruce trees in foreground
        function drawPine(cx, baseY, bw, bh, col) {
          c.fillStyle = col;
          for (let t = 0; t < 3; t++) {
            const topY = baseY - bh + t * bh * 0.24;
            const botY = baseY - (2 - t) * bh * 0.2;
            const hw = bw * (0.42 + t * 0.29);
            c.beginPath();
            c.moveTo(cx, topY);
            c.lineTo(cx - hw, botY);
            c.lineTo(cx + hw, botY);
            c.closePath();
            c.fill();
          }
          // Snow cap on apex
          c.fillStyle = cream;
          c.beginPath();
          c.moveTo(cx, baseY - bh);
          c.lineTo(cx - bw * 0.17, baseY - bh * 0.8);
          c.lineTo(cx + bw * 0.17, baseY - bh * 0.8);
          c.closePath();
          c.fill();
        }
        drawPine(124, 588, 96, 224, spruce);
        drawPine(418, 594, 84, 198, pineMid);
        drawPine(272, 618, 128, 258, pine);
        // Tiny golden ornament dots on center pine
        for (const [ox, oy] of [
          [246, 468],
          [294, 492],
          [264, 536],
          [306, 560],
          [232, 568],
        ]) {
          dot(c, ox, oy, 7, gold);
        }
      } else if (id === 1) {
        // NOEL / 02: Classic crimson field with mid-century 8-point starburst & ornament medallion
        for (let i = 0; i < 36; i++) {
          dot(c, 36 + rand() * 468, 42 + rand() * 580, 1.5 + rand() * 2.1, "#f7e8cb88");
        }
        c.save();
        c.translate(270, 326);
        // Outer cream sunburst rays
        for (let i = 0; i < 16; i++) {
          c.save();
          c.rotate((i * tau) / 16);
          c.fillStyle = i % 2 === 0 ? cream : gold;
          const len = i % 2 === 0 ? 228 : 154;
          const hw = i % 2 === 0 ? 20 : 12;
          c.beginPath();
          c.moveTo(0, -len);
          c.lineTo(hw, 0);
          c.lineTo(-hw, 0);
          c.closePath();
          c.fill();
          c.restore();
        }
        dot(c, 0, 0, 108, spruce);
        dot(c, 0, 0, 88, cream);
        dot(c, 0, 0, 62, crimson);
        dot(c, 0, 0, 26, gold);
        c.restore();
        // Top hanging cap line
        rect(c, 266, 30, 8, 92, gold);
        rect(c, 240, 114, 60, 22, gold);
      } else {
        // SOLSTICE / 03: Midnight pine, glowing vermilion winter sun & scalloped snowdrift waves
        for (let i = 0; i < 32; i++) {
          dot(c, 42 + rand() * 456, 46 + rand() * 260, 1.6 + rand() * 2, cream);
        }
        dot(c, 270, 250, 178, "#e64a2e");
        for (let i = 0; i < 11; i++) {
          c.beginPath();
          c.moveTo(0, 368 + i * 27);
          c.bezierCurveTo(180, 316 + i * 25, 345, 422 + i * 26, 540, 356 + i * 27);
          c.lineTo(540, 680);
          c.lineTo(0, 680);
          c.fillStyle = i % 2 === 0 ? cream : "#1d4237";
          c.fill();
        }
        // Subtle holly berries
        dot(c, 132, 148, 12, gold);
        dot(c, 408, 162, 10, gold);
      }
      c.restore();
      c.fillStyle = ink;
      c.font = "bold 48px Arial";
      c.fillText(["雪夜松林", "NOEL", "银冬颂歌"][id], 26, 706);
      c.font = "bold 20px monospace";
      c.fillText(["SNOWLIGHT / 01", "XMAS / 02", "SOLSTICE / 03"][id], 324, 704);
      noise(c, w, h, 0.14, 42000);
    }).map;
  }
  const rug = surface(1024, 640, (c, w, h) => {
    const dark = "#531d26",
      cream = "#f6aa57",
      red = "#c43d1e";
    rect(c, 0, 0, w, h, red);
    for (let d of [15, 32, 63]) {
      c.lineWidth = d === 32 ? 12 : 5;
      c.strokeStyle = d === 32 ? dark : cream;
      c.strokeRect(d, d, w - 2 * d, h - 2 * d);
    }
    for (let j = -1; j < 2; j++) {
      c.save();
      c.translate(512 + j * 279, 320);
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        for (let k = 0; k < 4; k++) {
          const a = 136 - 25 * k;
          c.fillStyle = k % 2 ? red : cream;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(a, 0);
          c.arc(a, a, a, -Math.PI / 2, -Math.PI, true);
          c.lineTo(0, 0);
          c.fill();
        }
      }
      dot(c, 0, 0, 73, dark);
      dot(c, 0, 0, 36, cream);
      c.restore();
    }
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 17; j++) {
        c.fillStyle = cream;
        c.save();
        c.translate(96 + 52 * j, i ? 516 : 124);
        c.rotate(0.785);
        c.fillRect(-11, -11, 22, 22);
        c.restore();
      }
    for (let y = 0; y < h; y += 3) rect(c, 0, y, w, 1, "#210a193a");
    noise(c, w, h, 0.26, 176000);
  }).map;
  const shade = surface(256, 256, (c, w, h) => {
    const grad = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "#10081efa");
    grad.addColorStop(0.54, "#10081e90");
    grad.addColorStop(1, "#10081e00");
    rect(c, 0, 0, w, h, grad);
  }).map;
  const glow = surface(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffeaccd0");
    g.addColorStop(0.27, "#ffac615f");
    g.addColorStop(1, "#ff772200");
    rect(c, 0, 0, 128, 128, g);
  }).map;
  const dial = surface(256, 256, (c) => {
    dot(c, 128, 128, 128, "#f7dfb5");
    c.translate(128, 128);
    for (let i = 0; i < 60; i++) {
      c.rotate(tau / 60);
      const lng = i % 5 === 0;
      rect(c, lng ? -3 : -1, -116, lng ? 6 : 2, lng ? 17 : 7, "#241630");
    }
    function hand(a, len, width, col) {
      c.save();
      c.rotate(a);
      rect(c, -width / 2, -len, width, len + 12, col);
      c.restore();
    }
    hand(-0.9, 65, 10, "#141124");
    hand(1.58, 94, 7, "#141124");
    hand(0.4, 105, 3, "#ff350c");
    dot(c, 0, 0, 7, "#ae2c16");
  }).map;
  const snowFlake = surface(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, "rgba(255, 252, 242, 1)");
    g.addColorStop(0.42, "rgba(250, 244, 232, 0.82)");
    g.addColorStop(0.75, "rgba(235, 240, 248, 0.25)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    rect(c, 0, 0, 64, 64, g);
  }).map;
  function skyline(mode) {
    return surface(1280, 768, (c, w, h) => {
      const rand = rng(63);
      const palette = [
        ["#091728", "#1c3c5a", "#3c5f7d", "#89768d"],
        ["#361932", "#a83c3b", "#e88642", "#fae0a8"],
        ["#1c3852", "#4c7ca4", "#a9cde0", "#f4e7d6"],
      ][mode];
      let grad = c.createLinearGradient(0, 0, 0, 600);
      palette.forEach((v, i) => grad.addColorStop(i / 3, v));
      rect(c, 0, 0, w, h, grad);
      // Crisp winter starlight + distant drifting flurries
      for (let i = 0; i < 240; i++) {
        dot(c, rand() * w, rand() * 440, 0.9 + rand() * 1.9, i % 9 === 0 ? "#ffe7a8d0" : "#fff8ebba");
      }
      let mx = mode === 1 ? 787 : 563,
        my = mode === 1 ? 326 : 265;
      grad = c.createRadialGradient(mx, my, 26, mx, my, 200);
      grad.addColorStop(0, mode === 0 ? "#fff1c668" : "#ffeab370");
      grad.addColorStop(1, "#ffb48b00");
      rect(c, 0, 0, w, h, grad);
      dot(c, mx, my, mode === 1 ? 104 : 64, "#fff4d1");
      // Soft winter twilight haze wisps
      for (let n = 0; n < 20; n++) {
        let x = rand() * w,
          y = rand() * 260 + 150;
        for (let k = 0; k < 5; k++)
          rect(c, x + rand() * 95, y + rand() * 12, rand() * 165, rand() * 5, "#f8ead828");
      }
      // Snow-capped winter mountain ridges
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(0, h);
        for (let i = 0; i <= w; i += 4)
          c.lineTo(
            i,
            396 + Math.sin(i * 0.009 + k * 2) * 38 + Math.sin(i * 0.026) * 14 + rand() * 4 + k * 54,
          );
        c.lineTo(w, h);
        c.fillStyle =
          mode === 0
            ? ["#506b8a", "#304968", "#1a2f48"][k]
            : mode === 1
              ? ["#b8747c", "#8c4e64", "#4d2f4b"][k]
              : ["#a8c6d8", "#7ea1bc", "#547696"][k];
        c.fill();
        // Snow rim highlights along ridge crest
        c.strokeStyle = mode === 2 ? "#f9f3e8d8" : "#efe9dfd0";
        c.lineWidth = 4 - k * 0.8;
        c.beginPath();
        for (let i = 0; i <= w; i += 12) {
          const y = 396 + Math.sin(i * 0.009 + k * 2) * 38 + Math.sin(i * 0.026) * 14 + k * 54;
          if (i === 0) c.moveTo(i, y);
          else c.lineTo(i, y);
        }
        c.stroke();
      }
      // Winter cityscape with warm golden lit windows and snow-dusted rooftops
      for (let k = 0; k < 3; k++) {
        let x = 0;
        while (x < w) {
          let bw = 26 + rand() * 90,
            bh = rand() * 170 + 110 - k * 48,
            y = 708 - bh + k * 44;
          if (((x > 755 && x < 854) || (x > 210 && x < 260)) && k === 0) y -= 168;
          const base =
            mode === 2
              ? ["#546d8c", "#3a506e", "#22344c"][k]
              : ["#23334c", "#19253b", "#101829"][k];
          rect(c, x, y, bw, 768 - y, base);
          // Snow cap resting on each building roof
          rect(c, x - 1, y - 4, bw + 2, 7, mode === 1 ? "#fae7d4d8" : "#f2efe8e0");
          rect(c, x, y + 3, 4, 760 - y, "#d4e6ff28");
          if (rand() < 0.4) {
            rect(c, x + bw * 0.15, y - 16, bw * 0.5, 13, base);
            rect(c, x + bw * 0.15, y - 19, bw * 0.5, 4, "#f4efe4d0");
            rect(c, x + bw * 0.3, y - 56, 3, 40, base);
            dot(c, x + bw * 0.3, y - 56, 3, "#e8483c");
          }
          for (let m = x + 9; m < x + bw - 6; m += 13)
            for (let n = y + 10; n < 759; n += 16)
              if (rand() < 0.4) rect(c, m, n, 6, 7, rand() < 0.62 ? "#ffcb72" : "#b8dcff");
          x += bw + rand() * 8;
        }
      }
      // Faint winter snow bokeh dots across glass horizon
      for (let i = 0; i < 65; i++) {
        dot(c, rand() * w, rand() * h, 1.8 + rand() * 3.2, "rgba(255,248,236,0.22)");
      }
      for (let k = 0; k < 2; k++) {
        c.strokeStyle = "#121a28";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, 252 + k * 29);
        c.quadraticCurveTo(555, 561 + k * 32, 1280, 323 + k * 26);
        c.stroke();
      }
      noise(c, w, h, 0.1, 68000);
    }).map;
  }
  return { wood, poster, rug, glow, shade, skyline, dial, snowFlake, surface, rng };
};
