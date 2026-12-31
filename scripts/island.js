/* FloatingIsland — four scenes, one pinned panel. */
(() => {
  const dialog = document.querySelector("#island");
  if (!dialog) return;

  const q = (s) => dialog.querySelector(s);
  const all = (s) => [...dialog.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const isEn = () => document.documentElement.lang === "en";
  const tr = (zh, en) => (isEn() ? en : zh);
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (v, lo, hi) => {
    const u = clamp((v - lo) / (hi - lo));
    return u * u * (3 - 2 * u);
  };

  const pages = q(".is-pages");
  const stage = q(".is-stage");
  const bg = q(".is-bg");
  let hardware;
  const heroTitle = q(".is-hero-title");
  const hwWrap = q(".is-hw-wrap");
  const chassis = q(".is-chassis");
  const hwBase = q(".is-hw-base");
  const hwUi = q(".is-hw-ui");
  const caliper = q(".is-caliper");

  const islandHost = q(".is-island-host");
  const pill = q(".is-pill");
  const pillStatus = q(".is-pill-status");
  const pillClock = q(".is-pill-time");

  const deskLayer = q(".is-layer-desk");
  const cinemaLayer = q(".is-layer-cinema");
  const caption = q(".is-cinema-caption");
  const archLayer = q(".is-layer-arch");
  const stack = q(".is-stack");
  const slabs = all(".is-slab");

  const settingsPop = q(".is-settings-pop");
  const wakeEdge = q(".is-wake-edge");
  const splashCanvas = q(".is-splash-canvas");
  const splashCtx = splashCanvas.getContext("2d");
  const splashBtn = q(".is-splash-btn");
  const railBtns = all(".is-rail button");
  const [prevBtn, nextBtn] = all(".is-bottom button");

  const chapterNames = [
    ["01", "显示适配", "Displays"],
    ["02", "桌面交互", "Desktop"],
    ["03", "水滴隐身", "Splash"],
    ["04", "技术架构", "Architecture"],
  ];

  const layerCopy = [
    {
      zhT: "SwiftUI 与水滴物理",
      enT: "SwiftUI & Splash Physics",
      zhD: "SwiftUI 负责三套外观与展开动效。全屏时，面板先收成一颗水珠，再分成 14 颗水滴落下。",
      enD: "Pure SwiftUI top layer drives 3 skins, spring morphs, and the 14-droplet WaterSplash vanishing effect.",
      code: `// WaterSplashView.swift — 14 refractive droplets\nwithAnimation(.timingCurve(0.16, 1, 0.3, 1, duration: 0.64)) {\n  progress = 1.0\n}`,
    },
    {
      zhT: "AppKit 无焦点浮窗",
      enT: "Non-Activating NSPanel",
      zhD: "切换桌面或进入全屏时，面板始终跟随。只有编辑笔记时才接收键盘输入，其他时候把焦点留给当前应用。",
      enD: ".nonactivatingPanel with .fullScreenAuxiliary keeps the island pinned without flickering or stealing focus.",
      code: `// IslandPanel.swift\noverride var canBecomeKey: Bool {\n  IslandState.shared.allowKeyboardInput\n}`,
    },
    {
      zhT: "Darwin Mach 内核采样",
      enT: "Darwin Mach Telemetry",
      zhD: "每秒读取一次 CPU 与内存用量，再结合屏幕刷新率和系统热状态更新面板，无需额外的后台服务。",
      enD: "Samples CPU deltas, unified memory, refresh rate and thermalState at 1 Hz directly from Mach.",
      code: `// SystemMonitor.swift — Zero daemons\nrefreshRateHz = bestScreen.maximumFramesPerSecond\nthermalState = ProcessInfo.processInfo.thermalState`,
    },
  ];

  let hwMode = "mbp";
  let hwMargin = 18;
  let hwPos = "top";
  let activeSkin = "frosted";
  let activeTab = "hud";
  let files = [{ name: "会议提纲.key", icon: "assets/gaia/mac/keynote.png" }];
  let activeLayer = 0;
  let splashPhase = "visible"; // visible | shrinking | splashing | hidden
  let countdown = 0;
  let splashRaf = 0,
    burstDelay = 0;

  let p = 0,
    goal = 0,
    time = 0,
    lastTs = 0,
    raf = 0;
  let travel = 1,
    w = 1440,
    h = 900;
  let mx = 0,
    my = 0,
    dx = 0,
    dy = 0;
  let flight = null,
    lastScene = -1,
    closing = false;
  let origin = null,
    savedScroll = { top: 0, left: 0, behavior: "instant" },
    prevHash = "#catalog",
    iris = null;
  let hudTick = 0;

  // Metal HUD live bars
  const hudBars = q(".is-hud-bars");
  const hudCpu = q(".is-hud-cpu");
  const hudMem = q(".is-hud-mem");
  const barVals = [
    18, 26, 22, 31, 38, 29, 21, 19, 27, 42, 49, 36, 28, 24, 33, 41, 34, 27, 23, 30, 36, 29, 26, 28,
  ];
  hudBars.innerHTML = barVals.map((v) => `<i style="height:${v}%"></i>`).join("");

  function updateHud() {
    if (
      !dialog.open ||
      document.hidden ||
      reduced.matches ||
      activeTab !== "hud" ||
      pill.dataset.state !== "expanded"
    )
      return;
    const nxt = clamp(barVals[barVals.length - 1] + (Math.random() - 0.48) * 18, 12, 82);
    barVals.push(nxt);
    barVals.shift();
    for (let i = 0; i < hudBars.children.length; i++) {
      const v = barVals[i];
      hudBars.children[i].style.height = `${v}%`;
    }
    hudCpu.textContent = `${nxt.toFixed(1)}%`;
    hudMem.textContent = `${(42.2 + (nxt / 82) * 8.6).toFixed(1)} / 128G`;
  }

  function renderTray() {
    const tip = q(".is-tray-tip");
    const box = q(".is-tray-items");
    tip.hidden = files.length > 0;
    box.innerHTML = files
      .map(
        (f, i) =>
          `<span class="is-tray-chip"><img src="${f.icon}" alt=""><span>${f.name}</span><button type="button" data-rm="${i}" aria-label="Remove">×</button></span>`,
      )
      .join("");
  }

  const noteInput = q(".is-note-input");
  const noteZh = noteInput.value;
  const noteEn = "Test the 18 pt offset and fullscreen wake on the 5K display tomorrow.";
  let edited = false;
  noteInput.addEventListener("input", () => {
    edited = true;
  });
  function syncUI() {
    if (!edited) noteInput.value = tr(noteZh, noteEn);
    chassis.dataset.hw = hwMode;
    chassis.dataset.pos = hwPos;
    hwBase.dataset.hw = hwMode;

    caliper.querySelector("span").textContent = `${hwMargin} pt`;
    all("[data-hw-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hwBtn === hwMode)));
    all("[data-margin-btn]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.marginBtn) === hwMargin)),
    );
    all("[data-pos-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.posBtn === hwPos)));
    pill.dataset.skin = activeSkin;
    all("[data-skin-btn]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.skinBtn === activeSkin)),
    );
    all("[data-tab-btn]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tabBtn === activeTab)),
    );
    all(".is-pill-pane").forEach((el) => {
      el.hidden = el.dataset.pane !== activeTab;
    });
    const note = q(".is-note-input");
    q(".is-note-count").textContent = tr(
      `${note.value.length} 字 · 本次预览`,
      `${note.value.length} chars · session only`,
    );
    renderTray();
    const lc = layerCopy[activeLayer];
    q(".is-spec h3").textContent = tr(lc.zhT, lc.enT);
    q(".is-spec-desc").textContent = tr(lc.zhD, lc.enD);
    q(".is-code-peek pre").textContent = lc.code;
    slabs.forEach((s, i) => {
      s.classList.toggle("is-hot", i === activeLayer);
      s.setAttribute("aria-pressed", String(i === activeLayer));
    });
    wakeEdge.classList.toggle("is-armed", splashPhase === "hidden");
    splashBtn.disabled = splashPhase !== "visible" || Boolean(countdown);
  }

  // Terrain contour lines echo the desktop wallpaper.
  const terrain = q(".is-terrain");
  const rows = (length, fn) => Array.from({ length }, (_, i) => fn(i)).join("");
  terrain.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none" stroke="#d2a666">
    <g stroke-width=".75" opacity=".26">${rows(71, (i) => {
      const y = 126 + i * 11;
      const crest = Math.cos(i * 0.07) * 136;
      return `<path opacity="${Math.sin((i / 71) * Math.PI)}" d="M-50 ${y + 130} C320 ${y + 195} 425 ${y + crest} 745 ${y - 30} S1020 ${y - 90 + crest} 1230 ${y - 90} S1490 ${y - 260 - crest} 1710 ${y - 150}"/>`;
    })}</g>
    <path opacity=".22" stroke-dasharray="1 8" d="M0 450H1600M1088 0V900"/>
    </svg>`;
  q(".is-wave").innerHTML = [5, 10, 16, 10, 6, 14, 18, 7, 12, 4]
    .map((v, i) => `<i style="height:${v}px;animation-delay:${-i * 0.32}s"></i>`)
    .join("");
  // A cutaway of the same panel, with independent clickable planes.
  const diagrams = [
    `<rect x="76" y="78" width="368" height="110" rx="55" fill="currentColor"/>
     <g class="is-inverse" stroke="none">${rows(18, (i) => {
       const h = 13 + 38 * (0.5 + 0.5 * Math.sin(i * 5)) * Math.sin((i / 18) * Math.PI);
       return `<rect x="${114 + i * 7}" y="${133 - h / 2}" width="4" height="${h}" rx="2"/>`;
     })}
     <text x="280" y="146" font-size="38">19:42</text></g>`,
    `<rect x="84" y="78" width="352" height="117" rx="12"/><path d="M85 110H435"/>
     <circle cx="103" cy="95" r="4"/><circle cx="118" cy="95" r="4"/><circle cx="133" cy="95" r="4"/>
     <path d="M110 126h85v52h-85z M222 132H390M222 150H352M222 168H303"/>
     <path d="M374 146l9 44 9-12 10 14 7-6-11-14 14-4z" fill="currentColor"/>`,
    `<rect x="210" y="83" width="100" height="100" rx="9"/>
     <rect x="220" y="93" width="80" height="80" rx="5"/>
     <text x="233" y="142" font-size="27" stroke="none" fill="currentColor">CPU</text>
     ${rows(4, (i) => `<g transform="rotate(${i * 90} 260 133)">${rows(10, (j) => `<path d="M${224 + 8 * j} 83v-12"/>`)}</g>`)}
     ${rows(2, (i) => `<g transform="rotate(${i * 180} 260 133)">${rows(7, (j) => `<path d="M210 ${109 + j * 8} h-${55 - Math.abs(3 - j) * 7} l-30 ${(j - 3) * 10} h-42"/>`)}</g>`)}`,
  ];
  slabs.forEach((slab, i) => {
    slab.style.setProperty("--level", 1 - i);
    slab.insertAdjacentHTML(
      "afterbegin",
      `<svg aria-hidden="true" viewBox="0 0 520 260" fill="none" stroke="currentColor" stroke-width="2" font-family="Plex">
      <rect x="11" y="11" width="498" height="238" rx="23" opacity=".55"/>
      ${[29, 491].map((x) => [29, 231].map((y) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("")).join("")}
      <g stroke="none" fill="currentColor" font-size="18"><text x="53" y="50">0${i + 1} / ${["SWIFTUI", "APPKIT", "DARWIN MACH"][i]}</text>
      <text x="53" y="226">${["IslandView", "NSPanel", "SystemMonitor"][i]}</text></g>
      <path stroke-dasharray="2 4" stroke-width="10" d="M386 43H465M386 219H465"/>${diagrams[i]}</svg>`,
    );
  });
  /* ---------- WaterSplashView — 14-droplet demo ---------- */
  const droplets = [
    [-2.9, 54, 7],
    [-2.4, 74, 5.5],
    [-1.9, 60, 7.5],
    [-1.4, 48, 5],
    [-0.9, 78, 6.5],
    [-0.4, 62, 6],
    [0.1, 70, 8],
    [0.6, 56, 5.5],
    [1.1, 66, 7],
    [1.6, 52, 5],
    [2.1, 76, 6.5],
    [2.6, 58, 6],
    [-0.15, 96, 4],
    [3.05, 92, 4],
  ];
  function fireSplash() {
    cancelAnimationFrame(splashRaf);
    if (reduced.matches) {
      splashPhase = "hidden";
      syncUI();
      draw();
      return;
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    splashCanvas.width = 340 * dpr;
    splashCanvas.height = 170 * dpr;
    splashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const start = performance.now();
    function tick(now) {
      const u = clamp((now - start) / 680);
      const e = 1 - Math.pow(1 - u, 3);
      splashCtx.clearRect(0, 0, 340, 170);
      const rw = 16 + e * 118,
        rh = 16 + e * 56;
      splashCtx.strokeStyle = `rgba(255,233,136,${(1 - e) * 0.9})`;
      splashCtx.lineWidth = Math.max(0.6, 2.8 * (1 - e));
      splashCtx.beginPath();
      splashCtx.ellipse(170, 48, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      splashCtx.stroke();
      for (const [ang, dist, size] of droplets) {
        const x = 170 + Math.cos(ang) * dist * 1.66 * (1 - (1 - u) ** 2);
        const y = 48 + Math.sin(ang) * dist * 1.06 * u + 72 * u * u;
        const sc = 1.28 - u * 0.84;
        const a = 1 - smooth(u, 0.42, 1);
        splashCtx.save();
        splashCtx.translate(x, y);
        splashCtx.rotate(Math.atan2(Math.sin(ang) * dist + 144 * u, Math.cos(ang) * dist * 3 * (1 - u)));
        splashCtx.scale(sc, sc);
        const g = splashCtx.createLinearGradient(-size, 0, size, 0);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, `rgba(255,196,50,${a * 0.9})`);
        splashCtx.fillStyle = g;
        splashCtx.beginPath();
        splashCtx.roundRect(-size * 0.72, -size * 0.45, size * 1.45, size * 0.9, size * 0.45);
        splashCtx.fill();
        splashCtx.restore();
      }
      if (u < 1 && dialog.open && !document.hidden) {
        splashRaf = requestAnimationFrame(tick);
      } else {
        splashCtx.clearRect(0, 0, 340, 170);
        splashPhase = "hidden";
        syncUI();
        draw();
      }
    }
    splashRaf = requestAnimationFrame(tick);
  }
  function resetSplash() {
    clearTimeout(burstDelay);
    clearInterval(countdown);
    countdown = 0;
    cancelAnimationFrame(splashRaf);
    splashCtx.clearRect(0, 0, splashCanvas.width, splashCanvas.height);
    splashPhase = "visible";
    syncUI();
  }
  function wakeIsland() {
    clearInterval(countdown);
    countdown = 0;
    cancelAnimationFrame(splashRaf);
    splashCtx.clearRect(0, 0, splashCanvas.width, splashCanvas.height);
    splashPhase = "visible";
    pillStatus.textContent = tr("全屏常驻中", "Pinned in fullscreen");
    pillClock.textContent = "19:42";
    syncUI();
    draw();
  }
  function triggerSplashDemo() {
    if (countdown || splashPhase !== "visible") return;
    if (reduced.matches) {
      splashPhase = "hidden";
      syncUI();
      draw();
      return;
    }
    let left = 3;
    pillStatus.textContent = tr("闲置收缩中", "Auto-hiding");
    pillClock.textContent = `0${left}s`;
    syncUI();
    splashBtn.disabled = true;
    countdown = setInterval(() => {
      left -= 1;
      if (left > 0) {
        pillClock.textContent = `0${left}s`;
      } else {
        clearInterval(countdown);
        countdown = 0;
        splashPhase = "shrinking";
        syncUI();
        draw();
        burstDelay = setTimeout(() => {
          if (!dialog.open) return;
          splashPhase = "splashing";
          syncUI();
          draw();
          fireSplash();
        }, 430);
      }
    }, 640);
  }

  /* ---------- Continuous Scroll-Driven Cinema Choreography (p: 0 -> 3) ---------- */
  function updateNav(scene) {
    if (scene === lastScene) return;
    if (lastScene === 2 && scene !== 2) resetSplash();
    lastScene = scene;
    stage.dataset.chapter = scene;
    q(".is-progress b").textContent = chapterNames[scene][0];
    railBtns.forEach((b, i) => {
      const [num, zh, en] = chapterNames[i];
      b.querySelector("span").dataset.num = num;
      b.querySelector("span").textContent = `${num} ${isEn() ? en : zh}`;
      if (i === scene) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    const prevIdx = Math.max(0, scene - 1);
    const nextIdx = Math.min(3, scene + 1);
    prevBtn.style.visibility = scene === 0 ? "hidden" : "visible";
    prevBtn.textContent = `↑ ${chapterNames[prevIdx][0]}　${tr(chapterNames[prevIdx][1], chapterNames[prevIdx][2])}`;
    nextBtn.textContent =
      scene === 3
        ? tr("返回 Work ↗", "Back to Work ↗")
        : `${chapterNames[nextIdx][0]}　${tr(chapterNames[nextIdx][1], chapterNames[nextIdx][2])} ↓`;
    if (dialog.open && !closing) {
      const target = `#island-0${scene + 1}`;
      if (location.hash !== target) history.replaceState(null, "", target);
    }
  }

  function draw() {
    if (!dialog.open || !settingsPop.hidden) return;
    const chapter = Math.round(p);
    updateNav(chapter);
    const zoom = smooth(p, 0, 1);
    const intro = 1 - smooth(p, 0, 0.42);
    const desk = smooth(p, 0.49, 0.96) * (1 - smooth(p, 1.04, 1.56));
    const reveal = smooth(p, 1.12, 1.87),
      collapse = smooth(p, 2.08, 2.78);
    const cinema = smooth(p, 1.11, 1.25) * (1 - smooth(p, 2.46, 2.74));
    const arch = smooth(p, 2.42, 2.96);
    stage.style.setProperty("--read", (p + 1) / 4);
    stage.style.setProperty("--shade", smooth(p, 0.55, 1) * (1 - smooth(p, 2.22, 2.79)));
    terrain.style.opacity = 1 - smooth(p, 0.1, 0.72) + arch;
    bg.style.transform = `scale(1.1) translate(${dx * 14}px,${dy * 9}px)`;
    for (const [el, alpha, index] of [
      [heroTitle, intro, 0],
      [hwUi, 1 - smooth(p, 0, 0.27), 0],
      [deskLayer, desk, 1],
      [cinemaLayer, cinema, 2],
      [archLayer, arch, 3],
    ]) {
      el.style.opacity = alpha;
      el.style.visibility = alpha > 0 ? "visible" : "hidden";
      el.inert = chapter !== index || alpha < 0.2;
    }
    heroTitle.style.transform = `translateX(${(intro - 1) * 140}px)`;
    hwUi.style.transform = `translateY(${zoom * 120}px)`;

    // Translate the actual display centre to the viewport, then overscan
    // its bezel. Heights are measured in unscaled CSS pixels.
    const { cx, cy, sw, sh, offset, wrapWidth } = hardware;
    const scale = mix(1, Math.max(w / sw, h / sh) * 1.018, zoom);
    const x = mix(cx + dx * 5, w / 2, zoom),
      y = mix(cy + dy * 4, h / 2 - offset * scale, zoom);
    hwWrap.style.transform = `translate(${x - cx}px,${y - cy}px) scale(${scale})`;
    hwWrap.style.opacity = 1 - smooth(p, 1.37, 1.82);
    hwWrap.style.visibility = p >= 1.82 ? "hidden" : "visible";
    hwWrap.style.setProperty("--hardware", 1 - smooth(p, 0.25, 0.68));
    hwWrap.style.setProperty("--darken", zoom * 0.18);
    deskLayer.style.setProperty("--rise", `${(1 - desk) * 100}px`);
    const textAlpha = smooth(p, 1.53, 1.94) * (1 - smooth(p, 2.04, 2.32));
    caption.style.opacity = textAlpha;
    caption.style.transform = `translateY(${48 * (1 - textAlpha)}px)`;
    cinemaLayer.style.clipPath = reveal === 1 ? "none" : `circle(${reveal * 110}% at 70% 34%)`;
    cinemaLayer.style.transform = `translateX(${-21 * collapse}%) perspective(1500px) rotateX(${54 * collapse}deg) rotateZ(${-25 * collapse}deg) scale(${1 - 0.71 * collapse})`;
    cinemaLayer.style.borderRadius = collapse * 6 + "vw";
    cinemaLayer.style.overflow = "hidden";
    const compactScale = clamp(sw / 710, 0.53, 1.12);
    const margin = hwMode === "mbp" ? sw * 0.013 : (hwMargin * sw) / 750;
    caliper.style.setProperty("--gap", margin + "px");
    const inset =
      hwPos === "bottom" ? sh - wrapWidth * 0.108 - 40 * compactScale : wrapWidth * 0.0365 + margin;
    const seat = y + (offset - sh / 2 + inset) * scale;
    const pin = smooth(p, 0.33, 0.78);
    const top = Math.max(58, h * (w <= 720 ? 0.015 : 0.031) + 54) + smooth(p, 1, 2) * h * 0.036;
    stage.style.setProperty("--pill-top", top + "px");
    const px = mix(x, w * 0.5, pin),
      py = mix(Math.max(top, seat), top, pin);
    const pillScale = mix(compactScale, 1, pin);
    islandHost.style.opacity = 1 - smooth(p, 2.04, 2.4);
    islandHost.style.visibility = p >= 2.4 ? "hidden" : "visible";
    islandHost.style.transform = `translate3d(${px}px,${py}px,0) translateX(-50%) scale(${pillScale})`;
    const state =
      p >= 1.41 && p < 2.5
        ? splashPhase === "visible"
          ? "compact"
          : splashPhase
        : p >= 0.62 && p < 1.41
          ? "expanded"
          : "compact";
    if (pill.dataset.state !== state) pill.dataset.state = state;
    if (!countdown || chapter !== 2) {
      pillStatus.textContent = chapter === 2 ? tr("全屏模式", "Fullscreen") : "Metal HUD";
      pillClock.textContent = chapter === 0 ? "CPU 28%" : "19:42";
    }
    archLayer.style.transform = `translateY(${(1 - arch) * 48}px)`;
    stack.style.setProperty("--ex", arch);
    stack.style.transform = `rotateX(${54 - dy * 4}deg) rotateZ(${-25 + dx * 5}deg) scale(${0.77 + arch * 0.23})`;
    if (flight && p === flight.end) flight = null;
  }

  function loop(now) {
    raf = 0;
    if (!dialog.open || document.hidden || reduced.matches) return;
    const dt = lastTs ? Math.min(100, now - lastTs) : 16;
    lastTs = now;
    time += dt;
    dx += (mx - dx) * (1 - Math.exp(-dt / 140));
    dy += (my - dy) * (1 - Math.exp(-dt / 140));
    if (flight) {
      const u = smooth(time - flight.began, 0, flight.dur);
      p = goal = u === 1 ? flight.end : mix(flight.from, flight.end, u);
      pages.scrollTop = p * travel;
    } else {
      p += (goal - p) * (1 - Math.exp(-dt / 110));
      if (Math.abs(goal - p) < 0.0005) p = goal;
    }
    draw();
    if (flight || p !== goal || Math.abs(mx - dx) + Math.abs(my - dy) > 0.002)
      raf = requestAnimationFrame(loop);
    else lastTs = 0;
  }

  function syncLoop() {
    cancelAnimationFrame(raf);
    clearInterval(hudTick);
    raf = lastTs = hudTick = 0;
    if (!dialog.open || document.hidden) return;
    if (reduced.matches) {
      p = goal = flight ? flight.end : Math.round(goal);
      flight = null;
      pages.scrollTop = p * travel;
      draw();
      return;
    }
    hudTick = setInterval(updateHud, 950);
    raf = requestAnimationFrame(loop);
  }

  function measure() {
    if (!dialog.open) return;
    w = stage.clientWidth;
    h = stage.clientHeight;
    travel = Math.max(1, (pages.scrollHeight - pages.clientHeight) / 3);
    const screen = q(".is-screen");
    const sw = screen.offsetWidth,
      sh = screen.offsetHeight;
    hardware = {
      cx: hwWrap.offsetLeft,
      cy: hwWrap.offsetTop,
      sw,
      sh,
      wrapWidth: hwWrap.offsetWidth,
      offset: screen.offsetTop + sh / 2 - hwWrap.offsetHeight / 2,
    };
    hwWrap.dataset.zoom = "";
    pages.scrollTop = goal * travel;
    draw();
  }

  function schedule() {
    if (!raf && dialog.open && !document.hidden && !reduced.matches) raf = requestAnimationFrame(loop);
  }
  function go(step) {
    const end = clamp(step, 0, 3);
    if (reduced.matches) {
      p = goal = end;
      pages.scrollTop = p * travel;
      draw();
      return;
    }
    schedule();
    flight = { from: p, end, began: time, dur: 460 + 300 * Math.abs(end - p) };
  }

  pages.addEventListener(
    "scroll",
    () => {
      if (!dialog.open || flight) return;
      goal = clamp(pages.scrollTop / travel, 0, 3);
      if (Math.abs(goal - Math.round(goal)) < 0.001) goal = Math.round(goal);
      if (reduced.matches) {
        p = Math.round(goal);
        draw();
      } else schedule();
    },
    { passive: true },
  );
  for (const ev of ["wheel", "touchstart"]) {
    pages.addEventListener(
      ev,
      () => {
        flight = null;
      },
      { passive: true },
    );
  }
  dialog.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    schedule();
    mx = (e.clientX / Math.max(1, w)) * 2 - 1;
    my = (e.clientY / Math.max(1, h)) * 2 - 1;
  });

  let settingsTrigger;
  function settingsToggle(show) {
    if (show) {
      settingsTrigger = document.activeElement;
      flight = null;
    }
    settingsPop.hidden = !show;
    pages.style.overflowY = show ? "hidden" : "";
    for (const el of stage.children) if (el !== settingsPop) el.inert = show;
    if (show) q(".is-pop-close").focus({ preventScroll: true });
    else {
      draw();
      settingsTrigger?.focus({ preventScroll: true });
    }
  }
  function configureDisplay() {
    const oldBox = hwWrap.getBoundingClientRect();
    const oldPill = pill.getBoundingClientRect();
    syncUI();
    measure();
    if (reduced.matches) return;
    const duration = { duration: 440, easing: "cubic-bezier(.22,.78,.24,1)" };
    const ratio = oldBox.height / hwWrap.getBoundingClientRect().height;
    const delta = oldPill.top - pill.getBoundingClientRect().top;
    hwWrap.animate([{ scale: "1 " + ratio }, { scale: "1 1" }], duration);
    islandHost.animate([{ translate: "0 " + delta + "px" }, { translate: "0 0px" }], duration);
  }
  // Event delegation for controls
  dialog.addEventListener("click", (e) => {
    if (e.target.closest(".is-start")) {
      go(1);
      return;
    }
    if (e.target.closest(".is-pill-compact")) {
      if (p < 0.62) go(1);
      else triggerSplashDemo();
      return;
    }
    const hw = e.target.closest("[data-hw-btn]");
    if (hw) {
      hwMode = hw.dataset.hwBtn;
      configureDisplay();
      return;
    }
    const mg = e.target.closest("[data-margin-btn]");
    if (mg) {
      hwMargin = Number(mg.dataset.marginBtn);
      hwMode = "display";
      hwPos = "top";
      configureDisplay();
      return;
    }
    const ps = e.target.closest("[data-pos-btn]");
    if (ps) {
      hwPos = ps.dataset.posBtn;
      configureDisplay();
      return;
    }
    const sk = e.target.closest("[data-skin-btn]");
    if (sk) {
      activeSkin = sk.dataset.skinBtn;
      syncUI();
      return;
    }
    const tb = e.target.closest("[data-tab-btn]");
    if (tb) {
      activeTab = tb.dataset.tabBtn;
      syncUI();
      return;
    }
    const rm = e.target.closest("[data-rm]");
    if (rm) {
      files.splice(Number(rm.dataset.rm), 1);
      renderTray();
      return;
    }
    const fl = e.target.closest("[data-file-name]");
    if (fl) {
      const name = fl.dataset.fileName,
        icon = fl.dataset.fileIcon;
      if (!files.some((f) => f.name === name)) files.unshift({ name, icon });
      activeTab = "tray";
      syncUI();
      return;
    }
    const slab = e.target.closest("[data-idx]");
    if (slab) {
      const next = Number(slab.dataset.idx);
      if (next === activeLayer) return;
      activeLayer = next;
      syncUI();
      if (!reduced.matches) {
        slab.animate([{ translate: "0 0" }, { translate: "0 -6%" }, { translate: "0 0" }], {
          duration: 520,
          easing: "ease-out",
        });
        for (const el of all(".is-spec h3, .is-spec-desc, .is-code-peek")) {
          el.animate(
            [
              { opacity: 0.25, transform: "translateY(9px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 340, easing: "ease-out" },
          );
        }
      }
      return;
    }
    if (e.target.closest(".is-open-settings")) {
      settingsToggle(true);
      return;
    }
    if (e.target.closest(".is-pop-close") || e.target === settingsPop) {
      settingsToggle(false);
      return;
    }
    if (e.target.closest(".is-note-clear")) {
      q(".is-note-input").value = "";
      syncUI();
      return;
    }
    if (e.target.closest(".is-splash-btn")) {
      triggerSplashDemo();
      return;
    }
    if (e.target.closest(".is-wake-edge")) {
      wakeIsland();
      return;
    }
    if (e.target.closest(".is-to-top")) {
      go(0);
      return;
    }
    if (e.target.closest(".is-to-gaia")) {
      const gaia = document.querySelector("#gaia");
      closing = true;
      history.replaceState(null, "", prevHash);
      dialog.close();
      if (gaia?.showProject) {
        const trigger =
          [...document.querySelectorAll(".rows .entry")].find((b) => b.textContent.includes("GAIA")) || null;
        gaia.showProject(trigger, 0);
      }
      return;
    }
    if (e.target.closest(".is-to-work") || e.target.closest(".is-back")) {
      leave();
    }
  });

  // Drag & Drop from Finder onto FloatingIsland
  all("[data-file-name]").forEach((btn) => {
    btn.addEventListener("dragstart", (e) => {
      e.dataTransfer?.setData(
        "application/json",
        JSON.stringify({ name: btn.dataset.fileName, icon: btn.dataset.fileIcon }),
      );
    });
  });
  pill.addEventListener("dragover", (e) => {
    e.preventDefault();
    pill.classList.add("is-drop-over");
  });
  pill.addEventListener("dragleave", () => pill.classList.remove("is-drop-over"));
  pill.addEventListener("drop", (e) => {
    e.preventDefault();
    pill.classList.remove("is-drop-over");
    try {
      const item = JSON.parse(e.dataTransfer?.getData("application/json") || "");
      const valid = all("[data-file-name]").find((el) => el.dataset.fileName === item?.name);
      if (!valid) return;
      if (!files.some((f) => f.name === item.name))
        files.unshift({ name: item.name, icon: valid.dataset.fileIcon });
      activeTab = "tray";
      syncUI();
    } catch {}
  });
  q(".is-note-input").addEventListener("input", syncUI);
  dialog.addEventListener("pointermove", (e) => {
    if (splashPhase === "hidden" && e.pointerType === "mouse" && e.clientY < 14) wakeIsland();
  });
  railBtns.forEach((b, i) => b.addEventListener("click", () => go(i)));
  prevBtn.addEventListener("click", () => go(Math.max(0, Math.round(goal) - 1)));
  nextBtn.addEventListener("click", () => {
    if (Math.round(goal) === 3) leave();
    else go(Math.round(goal) + 1);
  });
  dialog.addEventListener("keydown", (e) => {
    if (
      !settingsPop.hidden ||
      e.target.matches("textarea") ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey
    )
      return;
    if (["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const from = flight?.end ?? Math.round(goal);
      go(
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? 3
            : from + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1),
      );
    }
  });
  q(".is-lang").addEventListener("click", () => {
    setTimeout(() => {
      lastScene = -1;
      syncUI();
      updateNav(Math.round(p));
    }, 0);
  });

  function animateIris(out) {
    const r = origin
      ? origin.getBoundingClientRect()
      : { left: innerWidth / 2, top: innerHeight / 2, width: 120, height: 80 };
    const ax = r.left + r.width / 2,
      ay = r.top + r.height / 2;
    const maxR = Math.hypot(Math.max(ax, innerWidth - ax), Math.max(ay, innerHeight - ay));
    const small = {
      clipPath: `circle(${Math.max(24, r.height * 0.4)}px at ${ax}px ${ay}px)`,
      transform: "scale(0.9)",
      opacity: out ? 0 : 0.45,
    };
    const full = { clipPath: `circle(${maxR + 4}px at ${ax}px ${ay}px)`, transform: "scale(1)", opacity: 1 };
    dialog.style.transformOrigin = `${ax}px ${ay}px`;
    iris?.cancel();
    iris = dialog.animate(out ? [full, small] : [small, full], {
      duration: out ? 280 : 460,
      easing: out ? "cubic-bezier(.46,.04,.79,.35)" : "cubic-bezier(.2,.78,.2,1)",
      fill: out ? "forwards" : "none",
    });
    return iris;
  }

  const ro = new ResizeObserver(measure);
  dialog.showProject = (source = null, initialStep = 0, covered = false) => {
    if (dialog.open) {
      go(initialStep);
      return;
    }
    prevHash = location.hash && !/^#island/i.test(location.hash) ? location.hash : "#catalog";
    origin = source;
    savedScroll = { top: scrollY, left: scrollX, behavior: "instant" };
    closing = false;
    settingsPop.hidden = true;
    files = [{ name: "会议提纲.key", icon: "assets/gaia/mac/keynote.png" }];
    activeTab = "hud";
    activeSkin = "frosted";
    splashPhase = "visible";
    lastScene = -1;
    p = goal = clamp(initialStep, 0, 3);
    flight = null;
    syncUI();
    dialog.showModal();
    pages.focus({ preventScroll: true });
    measure();
    ro.observe(stage);
    if (!reduced.matches && source) {
      if (!covered) animateIris(false);
      if (!initialStep)
        for (const [i, el] of [...heroTitle.children, q(".is-config")].entries()) {
          el.animate(
            [
              { opacity: 0, translate: "0 24px" },
              { opacity: 1, translate: "0 0" },
            ],
            { duration: 560, delay: (covered ? 362 : 100) + 65 * i, easing: "cubic-bezier(.18,.76,.22,1)", fill: "backwards" },
          );
        }
    }
    syncLoop();
  };

  function leave() {
    if (closing || !dialog.open) return;
    closing = true;
    clearInterval(countdown);
    countdown = 0;
    cancelAnimationFrame(splashRaf);
    if (reduced.matches) {
      dialog.close();
      return;
    }
    animateIris(true).onfinish = () => dialog.close();
  }

  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (!settingsPop.hidden) settingsToggle(false);
    else leave();
  });
  dialog.addEventListener("close", () => {
    ro.disconnect();
    resetSplash();
    syncLoop();
    iris?.cancel();
    iris = null;
    if (document.querySelector("#gaia").open) return;
    if (/^#island/i.test(location.hash)) history.replaceState(null, "", prevHash);
    origin?.focus({ preventScroll: true });
    window.scrollTo(savedScroll);
  });
  document.addEventListener("visibilitychange", syncLoop);
  reduced.addEventListener("change", syncLoop);

  function openFromHash() {
    const m = location.hash.match(/^#island(?:-0?([1-4]))?$/i);
    if (!m) return;
    const step = m[1] ? Number(m[1]) - 1 : 0;
    const trigger =
      [...document.querySelectorAll(".rows .entry")].find((b) => b.textContent.includes("FloatingIsland")) ||
      null;
    dialog.showProject(trigger, step);
  }
  addEventListener("hashchange", openFromHash);
  requestAnimationFrame(() => requestAnimationFrame(openFromHash));
})();
