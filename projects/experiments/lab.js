(() => {
  const $ = (s) => document.querySelector(s),
    view = $("#view"),
    menu = $("#directory"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const down = "M12 2v19m-8-8 8 8 8-8",
    up = "M12 22V3M4 11l8-8 8 8",
    star = "M12 1v22M1 12h22M4 4l16 16M4 20 20 4";
  const scenes = [
    ["Gravity", "#d5fa45", "#141413", "Grab, throw or tap to repel.", "Drop objects", down],
    [
      "Elastic",
      "#ff582d",
      "#141413",
      "Pull gently. Swipe to tear.",
      "Whip cloth",
      "M2 9q5-8 10 0t10 0M2 16q5-8 10 0t10 0",
    ],
    ["Field", "#141413", "#f7f4e9", "Drag to bend the field.", "Flip poles", star],
    ["Ink", "#233af3", "#faf8ee", "Drag to swirl the ink.", "Spill ink", "M12 2Q-2 17 12 22Q26 17 12 2Z"],
  ];
  let active = -1,
    lens,
    layer,
    canvas,
    w,
    h,
    scale,
    raf,
    prev = 0,
    t = 0,
    paused = motion.matches,
    dir = 0,
    held = null,
    origin,
    enabled = false,
    audio,
    lastHit = 0,
    transition;
  function hit(power = 0.4, pitch = 1) {
    if (!enabled || !audio || audio.state !== "running") return;
    const a = audio.currentTime;
    if (a - lastHit < 0.045) return;
    lastHit = a;
    const v = audio.createOscillator(),
      g = audio.createGain(),
      freq = pitch * [285, 160, 480, 360][active];
    v.frequency.setValueAtTime(freq, a);
    v.frequency.exponentialRampToValueAtTime(freq * 0.32, a + 0.13);
    g.gain.setValueAtTime(0.0001, a);
    g.gain.exponentialRampToValueAtTime(0.12 * Math.min(power, 1), a + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, a + 0.21);
    v.connect(g).connect(audio.destination);
    v.start();
    v.stop(a + 0.22);
  }
  $("#sound").onclick = async () => {
    if (!audio) audio = new AudioContext();
    await audio.resume();
    enabled = !enabled;
    $("#sound").setAttribute("aria-label", enabled ? "Sound on" : "Sound off");
    $("#sound").setAttribute("aria-pressed", String(enabled));
    $("#sound span").textContent = enabled ? "Sound on" : "Sound off";
    hit(0.65);
  };
  function pause(value) {
    paused = value;
    $("#pause").setAttribute("aria-label", paused ? "Play" : "Pause");
    $("#pause").title = (paused ? "Play" : "Pause") + " (Space)";
    $("#pause svg").innerHTML = paused
      ? '<path fill="currentColor" d="M6 3v18l14-9Z"/>'
      : '<path stroke-width="4" d="M8 4v16M16 4v16"/>';
    wake();
  }
  function wake() {
    if (!raf && !menu.open && !document.hidden) {
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function frame(now) {
    raf = 0;
    if (document.hidden || menu.open || paused) return;
    let dt = Math.min(0.04, Math.max(0, (now - prev) * 0.001));
    prev = now;
    t += dt;
    lens.frame(dt, t);
    raf = requestAnimationFrame(frame);
  }
  function resize() {
    w = view.clientWidth;
    h = view.clientHeight;
    scale = Math.min(devicePixelRatio, 2, 2600 / Math.max(w, h));
    lens.resize(w, h, scale);
    lens.frame(0, t);
  }
  function actionLabel() {
    $("#action span").textContent = dir ? "Flip gravity" : scenes[active][4];
    $("#action svg").innerHTML = '<path d="' + (dir ? (dir === 1 ? up : down) : scenes[active][5]) + '"/>';
  }
  function paintUI() {
    const [name, bg, ink, hint] = scenes[active];
    document.documentElement.style.setProperty("--bg", bg);
    document.documentElement.style.setProperty("--ink", ink);
    $("meta[name=theme-color]").content = bg;
    $("#hint").textContent = hint;
    $("h2").textContent = name;
    $("#num").textContent = "0" + (active + 1);
    actionLabel();
    document
      .querySelectorAll("nav button")
      .forEach((b, i) => b.setAttribute("aria-current", String(active === i)));
  }
  function show(index, event) {
    index = (index + 4) % 4;
    if (menu.open) menu.close();
    if (active === index) return;
    if (transition) transition.finish();
    const old = layer,
      oldLens = lens;
    if (old) release();
    const dispose = () => {
      oldLens?.destroy();
      old?.remove();
    };
    active = index;
    view.dataset.scene = index;
    dir = 0;
    t = 0;
    layer = document.createElement("div");
    layer.className = "scene";
    layer.style.background = scenes[index][1];
    canvas = document.createElement("canvas");
    layer.append(canvas);
    view.append(layer);
    lens = [window.makeGravity, window.makeElastic, window.makeField, window.makeInk][index](canvas, hit);
    resize();
    paintUI();
    wake();
    if (old && !motion.matches) {
      const x = event?.clientX || w / 2,
        y = event?.clientY || h / 2;
      const circle = (r) => "circle(" + r + "px at " + x + "px " + y + "px)";
      transition = layer.animate([{ clipPath: circle(0) }, { clipPath: circle(Math.hypot(w, h)) }], {
        duration: 620,
        easing: "cubic-bezier(.56,.01,.21,1)",
      });
      transition.onfinish = dispose;
      for (const sel of [".legend", ".tools button"])
        for (const el of document.querySelectorAll(sel))
          el.animate(
            [
              { opacity: 0, translate: "0 12px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 410 },
          );
    } else dispose();
    if (!old && !motion.matches && index === 0) {
      const opts = { duration: 840, easing: "cubic-bezier(.2,.78,.25,1)" };
      layer.firstChild.animate([{ clipPath: "inset(0 0 95% 0)" }, { clipPath: "inset(0)" }], opts);
      canvas.animate(
        [
          { transform: "translateY(81%) rotate(-11deg)" },
          { transform: "translateY(-1.8%) rotate(1deg)", offset: 0.81 },
          { transform: "none" },
        ],
        { ...opts, duration: 1060 },
      );
    }
    if (old) {
      history.replaceState(null, "", "#" + scenes[index][0].toLowerCase());
      hit(0.65);
    }
  }
  for (let i = 0; i < 4; i++) {
    const b = document.createElement("button");
    b.innerHTML =
      "<span>0" +
      (i + 1) +
      "</span>" +
      scenes[i][0] +
      '<svg viewBox="0 0 24 24"><path d="M1 22 22 1M3 1h19v19"/></svg>';
    b.onclick = (e) => show(i, e);
    $("nav").append(b);
  }
  $("#menu").onclick = () => {
    release();
    menu.showModal();
    if (!motion.matches)
      menu.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], {
        duration: 410,
        easing: "ease-out",
      });
  };
  $("#close").onclick = () => menu.close();
  menu.onclose = wake;
  $("#home").onclick = (e) => (active === 0 ? $("#reset").click() : show(0, e));
  $("#prev").onclick = (e) => show(active - 1, e);
  $("#next").onclick = (e) => show(active + 1, e);
  $("#action").onclick = () => {
    pause(false);
    lens.burst();
    if (active === 0) dir = dir === 1 ? -1 : 1;
    actionLabel();
    hit(1, 0.65);
  };
  $("#pause").onclick = () => pause(!paused);
  $("#reset").onclick = () => {
    dir = 0;
    actionLabel();
    t = 0;
    lens.reset();
    lens.frame(0, 0);
    hit();
  };
  $("#save").onclick = () => {
    const out = document.createElement("canvas");
    out.width = Math.round(w * scale);
    out.height = Math.round(h * scale);
    const c = out.getContext("2d");
    c.fillStyle = scenes[active][1];
    c.fillRect(0, 0, out.width, out.height);
    lens.frame(0, t);
    layer.querySelectorAll("canvas").forEach((can) => c.drawImage(can, 0, 0, out.width, out.height));
    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Vincent-" + scenes[active][0] + ".png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    if (!motion.matches) view.animate([{ opacity: 0.32 }, { opacity: 1 }], 200);
  };
  function release(e) {
    if (held === null || (e && e.pointerId !== held)) return;
    lens.pointer("up", e?.clientX ?? origin.x, e?.clientY ?? origin.y);
    held = null;
    if (paused) lens.frame(0, t);
  }
  view.onpointerdown = (e) => {
    if (held !== null || e.button !== 0) return;
    held = e.pointerId;
    view.setPointerCapture(held);
    origin = { x: e.clientX, y: e.clientY };
    pause(false);
    lens.pointer("down", origin.x, origin.y);
    hit(0.5, 1.25);
  };
  view.onpointermove = (e) => {
    if (held === null || e.pointerId === held) lens.pointer("move", e.clientX, e.clientY);
  };
  view.onpointerleave = (e) => {
    if (held === null) lens.pointer("leave", e.clientX, e.clientY);
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = release;
  let wheelAt = -1000,
    acc = 0;
  window.addEventListener(
    "wheel",
    (e) => {
      if (menu.open || e.ctrlKey || held !== null) return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (performance.now() - wheelAt < 850) {
        acc = 0;
        return;
      }
      acc += dx * (e.deltaMode ? 42 : 1);
      if (Math.abs(acc) > 52) {
        wheelAt = performance.now();
        show(active + Math.sign(acc), e);
        acc = 0;
      }
    },
    { passive: true },
  );
  addEventListener("keydown", (e) => {
    if (menu.open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      show(active + (/Right|Down/.test(e.key) ? 1 : -1));
      return;
    }
    if (e.code === "Space" && e.target.closest("button")) return;
    const id = { Space: "pause", KeyR: "reset", KeyS: "save", KeyB: "action", KeyI: "menu" }[e.code];
    if (id) {
      e.preventDefault();
      $("#" + id).click();
    } else if (/^[1-4]$/.test(e.key)) show(+e.key - 1);
  });
  addEventListener("resize", resize);
  addEventListener("blur", () => release());
  document.addEventListener("visibilitychange", wake);
  motion.addEventListener("change", () => pause(motion.matches));
  pause(paused);
  show(
    Math.max(
      0,
      scenes.findIndex((a) => "#" + a[0].toLowerCase() === location.hash),
    ),
  );
  document.fonts.ready.then(resize);
})();
