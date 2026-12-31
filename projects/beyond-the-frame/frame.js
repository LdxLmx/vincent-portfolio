(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)],
    on = (t, f, o) => window.addEventListener(t, f, o);
  const media = matchMedia("(prefers-reduced-motion:reduce)"),
    box = $("#space"),
    menu = $("dialog"),
    knot = $("#knot");
  const names = ["Artwork", "Type", "Grid", "Source"],
    chapters = ["Cover", "Exploded view", "Inspector", "Print room"];
  const notes = [
    "Rotate the silver knot. Switch on Wireframe to see its mesh.",
    "Set the height of the headline behind the sculpture.",
    "Adjust the inset shared by the headline and print marks.",
    "Change the rotation rate in the live drawing loop.",
  ];
  const labels = ["Rotation", "Type height", "Page inset", "Spin rate"],
    values = [0, 66, 40, 42];
  const layers = ["art", "type", "layout", "source"].map((id) => $("#" + id)),
    buttons = [];
  const inks = ["#ff5127", "#dcfa48", "#f4ecdc", "#fd92c4"],
    inkNames = ["Vermilion", "Citron", "Ivory", "Blush"];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    mix = (a, b, v) => a + (b - a) * v,
    smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
    num = (i) => "0" + (i + 1);
  let width,
    height,
    mobile,
    page = 0,
    pos = 0,
    selected = 0,
    ink = 0,
    wire = false,
    mesh = 0,
    playing = !media.matches,
    raf = 0,
    last = 0,
    clock = 0,
    turn = 0,
    drag = null,
    orbit = 0,
    orbitNow = 0,
    flip = 0,
    tiltX = 0,
    tiltY = 0,
    mx = 0,
    my = 0,
    shown = -1,
    wheelAt = -1000;
  const steel = window.makeKnot?.(knot);
  const edge = () => Math.round(24 + values[2] * 0.8),
    headline = () => Math.round(235 + values[1] * 1.95),
    rate = () => values[3] * 0.018;
  function drawPanel(i, el, exporting = false) {
    const q = el.getContext("2d");
    el.width = exporting ? 2400 : 1800;
    el.height = el.width * 0.75;
    q.scale(el.width / 1200, el.height / 900);
    const W = 1200,
      H = 900,
      n = edge(),
      black = "#13131b",
      cream = "#f7f4e9",
      acid = "#dafe4b",
      stroke = (x, y, a, b, c = black, v = 2) => {
        q.beginPath();
        q.moveTo(x, y);
        q.lineTo(a, b);
        q.strokeStyle = c;
        q.lineWidth = v;
        q.stroke();
      };
    const block = (x, y, w, h, color) => {
      q.fillStyle = color;
      q.fillRect(x, y, w, h);
    };
    const label = (s, x, y, size = 24, color = black, font = "Plex", align = "left") => {
      q.fillStyle = color;
      q.font = size + "px " + font + ",monospace";
      q.textAlign = align;
      q.fillText(s, x, y);
    };
    block(0, 0, W, H, [null, inks[ink], acid, "#151625"][i]);
    if (!exporting) {
      block(0, 0, W, 70, cream);
      for (let j = 0; j < 3; j++) {
        q.beginPath();
        q.arc(38 + j * 36, 35, 10, 0, Math.PI * 2);
        q.fillStyle = black;
        q.fill();
      }
      stroke(0, 70, 1200, 70);
      label(["", "FORM STUDIO", "LAYOUT.GRID", "FRAME.JS"][i], 600, 45, 25, black, "Plex", "center");
      for (let j = 0; j < 2; j++) stroke(1125, 29 + j * 12, 1162, 29 + j * 12, black, 4);
    }
    if (i === 1) {
      const top = (exporting ? 0 : 70) + n;
      q.save();
      q.translate(n, top);
      q.textAlign = "left";
      q.textBaseline = "top";
      q.font = headline() + "px Anton,Impact,sans-serif";
      const mw = q.measureText("FORM").width;
      q.scale((W - 2 * n - 85) / mw, 1);
      q.fillStyle = black;
      q.fillText("FORM", 0, -headline() * 0.014);
      q.restore();
      q.beginPath();
      q.arc(W - n - 37, top + 45, 34, 0, Math.PI * 2);
      q.strokeStyle = black;
      q.lineWidth = 6;
      q.stroke();
      label("R", W - n - 37, top + 63, 51, black, "Space", "center");
      const foot = H - n;
      stroke(n, foot - 73, W - n, foot - 73, black, 3);
      label("Nº 05    /    李东晓", n, foot - 12, 28);
      label("VOLUME STUDIES", W - n, foot - 12, 28, black, "Plex", "right");
      for (let j = 0; j < 10; j++)
        stroke(n + 18 * j, foot - 160, n + 18 * j, foot - 99, black, j % 3 === 1 ? 4 : 11);
      // Hand-drawn optical registration target
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        stroke(
          W - n - 40 + Math.cos(a) * 12,
          foot - 131 + Math.sin(a) * 12,
          W - n - 40 + Math.cos(a) * 40,
          foot - 131 + Math.sin(a) * 40,
          black,
          7,
        );
      }
    } else if (i === 2) {
      const top = n + 70,
        bottom = 900 - n;
      for (let j = 0; j <= 12; j++) {
        const x = mix(n, W - n, j / 12);
        stroke(x, 70, x, H, "#161b3199", 1.5);
        if (j < 12) block(x, top, (W - n * 2) / 12 - 10, bottom - top, "#19201410");
      }
      for (let j = 0; j <= 8; j++)
        stroke(0, mix(top, bottom, j / 8), 1200, mix(top, bottom, j / 8), "#1b203a66", 2);
      q.strokeStyle = black;
      q.lineWidth = 4;
      q.strokeRect(n, top, W - 2 * n, bottom - top);
      q.strokeRect(n, top, W - 2 * n, headline());
      stroke(n, top, W - n, top + headline());
      stroke(n, top + headline(), W - n, top);
      q.strokeRect(n, bottom - 74, W - 2 * n, 74);
      for (const x of [n, W - n]) for (const y of [top, bottom]) block(x - 9, y - 9, 18, 18, black);
      block(n + 21, top + 21, 350, 57, black);
      label("12 COL  /  " + n + " PX", n + 38, top + 61, 31, acid);
      label("BASELINE  /  08", n + 16, bottom - 24, 29);
    } else {
      const rows = [
        "// FORM STUDIO  ·  LIVE PARAMETERS",
        "const poster = {",
        '  color: "' + inks[ink] + '",',
        "  inset: " + edge() + ",",
        "  typeHeight: " + headline() + ",",
        "  angle: " + (values[0] * 3.6).toFixed(1) + ",",
        "  spin: " + rate().toFixed(2),
        " };",
        "",
        "function render(dt) {",
        "  time += dt * poster.spin;",
        "  const rad = poster.angle * Math.PI / 180;",
        "  knot.draw(time, rad, wire);",
        "}",
      ];
      rows.forEach((s, j) => {
        const y = 143 + j * 53;
        if (j === 6) block(0, y - 40, W, 55, "#343940");
        label(String(j + 1).padStart(2, "0"), 28, y, 30, "#8587ac");
        label(s, 110, y, 35, j === 0 ? "#a6a9d8" : j === 6 ? acid : j === 1 || j === 9 ? "#ff916a" : cream);
      });
    }
  }
  function panels() {
    layers.slice(1).forEach((l, i) => drawPanel(i + 1, l.firstChild));
  }
  function adjust() {
    $("#slider").value = values[selected];
    $("#label").textContent = labels[selected];
    $("#value").textContent = [
      Math.round(values[0] * 3.6) + "°",
      headline() + " px",
      edge() + " px",
      rate().toFixed(2) + "×",
    ][selected];
  }
  function pick(i) {
    if (i !== selected && !media.matches && page === 2) flip = 1;
    selected = i;
    $("#no").textContent = num(i);
    $("#name").textContent = names[i] + ".";
    $("#copy").textContent = notes[i];
    all("#layerkeys button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    adjust();
    wake();
  }
  function tint(i) {
    ink = i;
    all("#inks button").forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    panels();
    wake();
  }
  function makeBtn(host, str, action, title) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = str;
    b.onclick = action;
    if (title) b.setAttribute("aria-label", title);
    $(host).append(b);
    return b;
  }
  const lines = Array.from({ length: 4 }, () => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    $("#links").append(n);
    return n;
  });
  names.forEach((s, i) => {
    makeBtn("#selectors", "<b>" + num(i) + "</b>" + s, () => inspect(i));
    makeBtn("#layerkeys", s, () => pick(i));
    buttons.push(makeBtn("nav", num(i), () => jump(i), chapters[i]));
    makeBtn("#menu", num(i) + "　" + chapters[i], () => {
      menu.close();
      jump(i);
    });
    const swatch = makeBtn("#inks", "", () => tint(i), inkNames[i]);
    swatch.style.background = inks[i];
  });
  function inspect(i) {
    pick(i);
    jump(2);
  }
  function jump(i) {
    page = clamp(i, 0, 3);
    buttons.forEach((b, j) => b.setAttribute("aria-current", j === page));
    $("#hint span").textContent = ["Drag to rotate", "Drag to orbit", "Adjust the layer", "Drag to rotate"][page];
    $("#next").setAttribute("aria-label", page === 3 ? "Back to cover" : "Next chapter");
    if (media.matches) pos = page;
    if (page === 3) {
      playing = false;
      pauseLabel();
    } else if (page === 0 && !media.matches && !paused) {
      playing = true;
      pauseLabel();
    }
    orbit = 0;
    wake();
  }
  function displayChapter() {
    const n = Math.round(pos);
    if (n === shown) return;
    shown = n;
    all(".chapter").forEach((el, i) => {
      el.hidden = n !== i;
      if (n === i && !media.matches)
        el.animate(
          [
            { opacity: 0, transform: "translateY(15px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 400, easing: "ease-out" },
        );
    });
  }
  let prevPose;
  function render() {
    displayChapter();
    const pose = [width, height, pos, selected, flip, orbitNow, tiltX, tiltY].join();
    if (prevPose === pose) return;
    prevPose = pose;
    const w = width,
      h = height,
      m = mobile,
      q = smooth(pos),
      z = smooth(pos - 1),
      f = smooth(pos - 2);
    const spread = q - z,
      alone = z - f,
      focus = selected === 0 ? 1 : selected;
    const corners = [[], [], [], []];
    // Each window has a shared vanishing point. Compose the same matrices for
    // projection and for the construction lines connecting their corners.
    for (let i = 0; i < 4; i++) {
      const rear = Math.max(0, i - 1),
        idx = i - 1.5;
      const base = Math.min(m ? 0.753 * w : 0.423 * w, m ? 0.435 * h : 0.72 * h);
      const a = [
        w * (m ? 0.47 : 0.7) + rear * base * 0.057,
        h * (m ? 0.583 : 0.516) - rear * base * 0.058,
        base,
        -19 + tiltX * 7,
        12 - tiltY * 7,
        -7,
      ];
      const b = m
        ? [
            w * (i % 2 ? 0.72 : 0.28),
            h * (i > 1 ? 0.676 : 0.414),
            Math.min(w * 0.48, h * 0.287),
            -28 + orbitNow * 32,
            12,
            -8,
          ]
        : [
            w * (0.5 + idx * 0.223),
            h * (0.52 - idx * 0.01),
            Math.min(w * 0.334, h * 0.51),
            -52 + orbitNow * 28,
            14 + tiltY * 4,
            -8,
          ];
      const c = [
        w * (m ? 0.5 : 0.709),
        h * (m ? 0.678 : 0.5),
        Math.min(w * (m ? 0.85 : 0.446), h * (m ? 0.461 : 0.75)),
        (i - focus) * -15 + flip * 13 + tiltX * 3,
        tiltY * 3,
        -1.3,
      ];
      const d = [
        w * (m ? 0.5 : 0.707),
        h * (m ? 0.632 : 0.5),
        Math.min(w * (m ? 0.84 : 0.441), h * (m ? 0.517 : 0.75)),
        -6 + tiltX * 7,
        4 - tiltY * 7,
        3,
      ];
      let [x, y, size, ry, rx, rz] = a.map((v, j) => mix(mix(mix(v, b[j], q), c[j], z), d[j], f));
      const visible = selected === i ? 1 : 0;
      let alpha = (1 - alone * (1 - visible)) * (i > 1 ? 1 - f : 1);
      if (alone > 0 && i !== selected) x += (i < selected ? -1 : 1) * alone * size * 0.27;
      if (selected === 0 && i === 1) alpha *= 1 - alone;
      if (i === 0) {
        $("#glass").style.opacity = spread + alone;
        $("#shade").style.opacity = 1 - spread * 0.54;
      }
      const el = layers[i],
        sh = size * 0.75;
      el.style.visibility = alpha < 0.003 ? "hidden" : "visible";
      el.style.opacity = alpha;
      el.style.width = size + "px";
      el.style.height = sh + "px";
      const proj = new DOMMatrix();
      proj.m34 = -1 / (size * 4.5);
      const mat = new DOMMatrix()
        .translate(x, y)
        .multiply(proj)
        .rotate(rx, ry, rz)
        .translate(-size / 2, -sh / 2);
      el.style.transform = mat.toString();

      [
        [0, 0],
        [size, 0],
        [size, sh],
        [0, sh],
      ].forEach(([a, b], j) => {
        const pt = mat.transformPoint({ x: a, y: b });
        corners[j].push([pt.x / pt.w, pt.y / pt.w].join(","));
      });
    }
    lines.forEach((line, i) => line.setAttribute("points", corners[i].join(" ")));
    $("#links").style.opacity = spread * 0.68;
  }
  function wake() {
    if (!raf && !menu.open && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function frame(t) {
    raf = 0;
    const dt = clamp((t - last) * 0.001, 0, 0.05);
    last = t;
    const follow = (x, y, n = 7) =>
      Math.abs(x - y) < 0.001 || media.matches ? y : mix(x, y, 1 - Math.exp(-dt * n));
    pos = follow(pos, page, 4.85);
    flip = follow(flip, 0);
    mesh = follow(mesh, +wire);
    orbitNow = follow(orbitNow, orbit);
    tiltX = follow(tiltX, media.matches ? 0 : mx);
    tiltY = follow(tiltY, media.matches ? 0 : my);
    turn = follow(turn, (values[0] * Math.PI) / 50, 12);
    if (playing) clock += dt * rate();
    render();
    if (pos !== 2 || selected === 0) steel?.draw(clock, turn, mesh);
    if (
      (playing && rate() > 0 && (pos !== 2 || selected === 0)) ||
      pos !== page ||
      mesh !== +wire ||
      orbitNow !== orbit ||
      flip ||
      (!media.matches && (tiltX !== mx || tiltY !== my || turn !== (values[0] * Math.PI) / 50))
    )
      wake();
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    mobile = width <= height;
    steel?.resize(
      Math.floor(Math.min(width * (mobile ? 0.8 : 0.46), height * 0.74)),
      Math.min(2, devicePixelRatio),
    );
    wake();
  }
  function pauseLabel() {
    $("#pause").innerHTML = playing
      ? '<svg viewBox="0 0 24 24"><path d="M8 4v16m8-16v16" stroke-width="4"/></svg>'
      : '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4L20 12 6 20Z"/></svg>';
    $("#pause").setAttribute("aria-label", playing ? "Pause sculpture" : "Play sculpture");
  }
  let paused = media.matches;
  function pause() {
    playing = !playing;
    paused = !playing;
    pauseLabel();
    wake();
  }
  function setWire() {
    wire = !wire;
    $("#wire").setAttribute("aria-pressed", wire);
    if (page === 2 && selected !== 0) pick(0);
    wake();
  }
  function save() {
    const photo = document.createElement("canvas");
    drawPanel(1, photo, true);
    const ctx = photo.getContext("2d");
    ctx.resetTransform();
    if (steel) {
      steel.resize(1600, 1);
      steel.draw(clock, turn, mesh);
      ctx.shadowColor = "#18122866";
      ctx.shadowBlur = 35;
      ctx.shadowOffsetY = 22;
      ctx.drawImage(knot, 417, 64, 1566, 1566);
      resize();
    }
    photo.toBlob((blob) => {
      const link = document.createElement("a");
      link.download = "Vincent-FORM-" + inkNames[ink] + ".png";
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    });
  }
  $("#slider").oninput = (e) => {
    values[selected] = +e.target.value;
    adjust();
    panels();
    if (selected === 3 && rate() > 0) {
      playing = true;
      pauseLabel();
    }
    wake();
  };
  $("#home").onclick = () => jump(0);
  $("#index").onclick = () => {
    menu.showModal();
    cancelAnimationFrame(raf);
    raf = 0;
  };
  $("#close").onclick = () => menu.close();
  menu.onclose = wake;
  $("#wire").onclick = setWire;
  $("#pause").onclick = pause;
  $("#save").onclick = save;
  all("[data-page]").forEach((b) => (b.onclick = () => jump(+b.dataset.page)));
  $("#prev").onclick = () => jump((page + 3) % 4);
  $("#next").onclick = () => jump((page + 1) % 4);
  box.onpointerdown = (e) => {
    if (e.isPrimary) {
      drag = { x: e.clientX, y: e.clientY, a: values[0], o: orbit, i: layers.indexOf(e.target.closest(".sheet")) };
      box.setPointerCapture(e.pointerId);
    }
  };
  box.onpointermove = (e) => {
    const x = e.clientX,
      y = e.clientY;
    if (!drag) {
      mx = (x / width) * 2 - 1;
      my = (y / height) * 2 - 1;
      wake();
      return;
    }
    const dx = x - drag.x;
    if (Math.abs(y - drag.y) > Math.abs(dx) * 1.2) return;
    if (page === 1) orbit = clamp(drag.o + (dx * 3) / width, -1, 1);
    else if (page !== 2 || selected === 0) {
      values[0] = drag.a + (dx * 135) / width;
      if (page === 2) adjust();
    }
    wake();
  };
  box.onpointerup = (e) => {
    if (!drag) return;
    const { x, y, i } = drag;
    drag = null;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (Math.abs(dy) > Math.max(48, Math.abs(dx) * 1.2)) jump(page - Math.sign(dy));
    else if (Math.hypot(dx, dy) < 8 && i >= 0) {
      if (page === 0) jump(1);
      else if (page === 1) inspect(i);
    }
    if (page === 1) orbit = 0;
    const revolutions = Math.floor(values[0] / 100);
    turn -= revolutions * 2 * Math.PI;
    values[0] -= 100 * revolutions;
    adjust();
    if (selected === 0 || page !== 2) panels();
    wake();
  };
  box.onpointercancel = () => {
    drag = null;
    orbit = 0;
    wake();
  };
  on(
    "wheel",
    (e) => {
      if (menu.open || e.ctrlKey || Math.abs(e.deltaY) < 7) return;
      e.preventDefault();
      if (performance.now() - wheelAt < 760) return;
      wheelAt = performance.now();
      jump(page + Math.sign(e.deltaY));
    },
    { passive: false },
  );
  on("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || menu.open || e.repeat) return;
    if (e.target.matches("input") && e.key.startsWith("Arrow")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") jump(page + 1);
    if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") jump(page - 1);
    if (/^[1-4]$/.test(e.key)) jump(+e.key - 1);
    if (e.code === "KeyW") setWire();
    if (e.code === "KeyI") $("#index").click();
    if (e.code === "Space" && !e.target.closest("button,a")) {
      e.preventDefault();
      pause();
    }
    if (e.key === "Escape") jump(page === 2 ? 1 : 0);
  });
  media.addEventListener("change", () => {
    playing = !media.matches;
    pauseLabel();
    wake();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else wake();
  });
  on("resize", resize);
  resize();
  pauseLabel();
  pick(0);
  jump(0);
  tint(0);
  document.fonts.ready.then(() => {
    panels();
    wake();
  });
})();
