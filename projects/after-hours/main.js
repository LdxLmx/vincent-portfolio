(function () {
  "use strict";

  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const main = $("main"),
    canvas = $("#room"),
    menu = $("dialog"),
    pins = $("#pins"),
    toastEl = $("#toast"),
    fallbackStage = $("#fallback-stage"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (a, b, c) => Math.max(b, Math.min(c, a)),
    smooth = (x) => x * x * (3 - 2 * x),
    pi = Math.PI;
  const qs = new URLSearchParams(location.search);
  const forceFallback = qs.get("fallback") === "1";

  // Non-blocking font warm-up (blocked or missing .woff2 files must NEVER stall page boot).
  if (document.fonts && typeof document.fonts.load === "function") {
    Promise.allSettled([
      document.fonts.load("80px Anton"),
      document.fonts.load("16px Space"),
      document.fonts.load("12px Plex"),
    ]).catch(() => {});
  }

  /* ---------- Bilingual Copy Table ---------- */
  const COPY = {
    zh: {
      vol: "VOL. 03",
      sub: "圣诞音乐盒 · SNOWLIGHT",
      intro: "点物件加入乐器，再点一次关闭。点圣诞树，听五件乐器合奏。",
      playStart: "开始演奏",
      playPause: "暂停演奏",
      playResume: "继续演奏",
      soundOff: "播放 Snowlight",
      soundOn: "Snowlight 演奏中",
      allOn: "五轨全开",
      allClear: "全部清空",
      tour: "特写漫游",
      back: "返回全景",
      index: "目录",
      close: "关闭 ✕",
      dialogTitle: "房间乐器目录",
      guide: "拖动旋转",
      langBtn: "EN",
      fbLabel: "轻量互动模式",
      retry3d: "重试 3D",
      loading: "点亮冬夜房间…",
      skies: ["雪夜", "壁炉黄昏", "冬晨"],
      shortTracks: ["钢琴", "钟琴", "低音", "铃声", "弦乐"],
      on: "已点亮",
      off: "已关闭",
      allToastOn: "圣诞树已点亮：Snowlight 五轨全开 (5/5)",
      allToastOff: "已清空全部乐器 (0/5)",
      ctxLost: "3D 画面已切换至轻量互动模式，音乐不受影响",
      audioErr: "音频启动失败：",
      items: [
        {
          name: "电脑",
          voice: "钢琴 Piano",
          title: "CRT 电脑",
          desc: "冬夜桌前的复古显示器，负责柔和的毛毡钢琴伴奏。开启后屏幕上的迷你琴键会随旋律点亮。",
          alt: () => ["切换终端界面", "切换波形界面", "切换雪夜琴键"][state.screen],
        },
        {
          name: "蘑菇灯",
          voice: "钟琴 Celesta · 主旋律",
          title: "蘑菇桌灯",
          desc: "温暖的红橙色小灯，点亮后响起《Snowlight》主旋律钟琴，柔和光晕随节拍轻呼吸。",
          alt: null,
        },
        {
          name: "唱机",
          voice: "低音提琴 Bass",
          title: "黑胶唱机",
          desc: "黑胶转动、唱针落下，沉稳温暖的低音提琴托起整首圣诞小曲的摇摆律动。",
          alt: null,
        },
        {
          name: "窗户",
          voice: "雪橇铃 Sleigh bells",
          title: "雪夜长窗",
          desc: "窗外城市飘起冬雪。开启雪橇铃后，窗外雪花会随节拍加速飞舞，闪烁节庆微光。",
          alt: () => ["切换壁炉黄昏", "切换冬晨雪景", "切换静谧雪夜"][state.sky],
        },
        {
          name: "版画",
          voice: "弦乐 Strings",
          title: "圣诞版画",
          desc: "三幅程序绘制的圣诞现代版画。开启弦乐后，画框暖金氛围亮起，铺陈绵长和声。",
          alt: () => ["换挂 NOEL", "换挂 银冬颂歌", "换挂 雪夜松林"][state.art],
        },
        {
          name: "圣诞树",
          voice: "全五声部 · Full Ensemble",
          title: "冬夜圣诞树",
          desc: "点亮这棵松柏树，一次开启全部 5 件乐器声部！开启越多，树上与墙面的暖灯越璀璨。",
          alt: null,
        },
      ],
    },
    en: {
      vol: "VOL. 03",
      sub: "HOLIDAY MUSIC BOX · SNOWLIGHT",
      intro: "Tap an object to add or mute its part. Tap the tree to play all five.",
      playStart: "Play Snowlight",
      playPause: "Pause",
      playResume: "Resume",
      soundOff: "Play Snowlight",
      soundOn: "Playing",
      allOn: "Light all 5",
      allClear: "Clear all",
      tour: "Close-ups",
      back: "Full room",
      index: "Index",
      close: "Close ✕",
      dialogTitle: "Room instruments",
      guide: "Drag to orbit",
      langBtn: "中文",
      fbLabel: "Lite mode",
      retry3d: "Retry 3D",
      loading: "Warming up the room…",
      skies: ["Snow night", "Fireside", "Frost morning"],
      shortTracks: ["Piano", "Celesta", "Bass", "Bells", "Strings"],
      on: "On",
      off: "Off",
      allToastOn: "Tree lit: all 5 Snowlight parts playing (5/5)",
      allToastOff: "Cleared all instruments (0/5)",
      ctxLost: "Switched to lite mode — music keeps playing",
      audioErr: "Audio error: ",
      items: [
        {
          name: "Monitor",
          voice: "Piano · Chords",
          title: "The Monitor",
          desc: "A retro CRT playing felt piano chords. Its mini keyboard glows along with the music.",
          alt: () => ["Show console", "Show waveform", "Show piano keys"][state.screen],
        },
        {
          name: "Lamp",
          voice: "Celesta · Melody",
          title: "The Lamp",
          desc: "Switch on the warm mushroom lamp to hear the sparkling Snowlight celesta melody.",
          alt: null,
        },
        {
          name: "Turntable",
          voice: "Bass · Groove",
          title: "The Vinyl",
          desc: "Drop the needle on Snowlight LP for a warm plucked double bass foundation.",
          alt: null,
        },
        {
          name: "Window",
          voice: "Sleigh bells",
          title: "The Window",
          desc: "Add brisk sleigh bells and watch the snowfall outside swell with every beat.",
          alt: () => ["Fireside dusk", "Frost morning", "Snow night"][state.sky],
        },
        {
          name: "Print",
          voice: "Strings · Pad",
          title: "The Print",
          desc: "Three procedural holiday prints backed by warm sustained chamber strings.",
          alt: () => ["Hang Noel", "Hang Solstice", "Hang Snowlight"][state.art],
        },
        {
          name: "Tree",
          voice: "All 5 Voices",
          title: "The Tree",
          desc: "Tap the tree to toggle the entire Snowlight quintet. More voices make every light brighter.",
          alt: null,
        },
      ],
    },
  };

  /* ---------- Music-First Initialization (Decoupled from WebGL) ---------- */
  function missingAudio() {
    showToast(lang === "zh" ? "音乐文件加载失败，请刷新页面重试。" : "Music unavailable. Reload to retry.", 3200);
  }

  const music = window.createSnowlight?.() ?? {
    tracks: Array(5).fill(false), playing: false, beat: 0, playPause: missingAudio
  };

  let lang = qs.get("lang") === "en" ? "en" : "zh";
  let active = -1;
  let showPins = true;
  let isFallback = false;
  let toastTimer = 0;
  let dirty = true;
  let lightsDirty = true;
  let elapsed = 0;
  let last = performance.now();
  let raf = 0;
  let fbRaf = 0;
  let drag = null;
  let turn = 0;
  let rise = 0;
  let zoom = 1;
  let W = innerWidth;
  let H = innerHeight;
  let portrait = W / H <= 1.1;

  // Room visual state mirrored to 3D modules
  const state = {
    screen: 0,
    art: 0,
    sky: 0,
    lamp: false,
    vinyl: false,
    snow: false,
    piano: false,
    strings: false,
    tracks: music.tracks,
    beat: 0,
    playing: false,
    still: motion.matches,
  };

  function trackCount() {
    let n = 0;
    for (let i = 0; i < 5; i++) if (music.tracks[i]) n++;
    return n;
  }
  function allTracksOn() {
    return trackCount() === 5;
  }
  function showToast(msg, ms = 1900) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, ms);
  }

  function triggerObjectMusic(i, announce = true) {
    if (!music.toggle) return missingAudio();
    const c = COPY[lang];
    if (i === 5) {
      if (allTracksOn()) {
        music.clear();
        if (announce) showToast(c.allToastOff);
      } else {
        music.all();
        if (announce) showToast(c.allToastOn);
      }
      return;
    }
    music.toggle(i);
    if (announce) {
      const it = c.items[i];
      const status = music.tracks[i] ? c.on : c.off;
      showToast(`${status}：${it.name} · ${it.voice} (${trackCount()}/5)`);
    }
  }

  function syncRoomFlags() {
    state.piano = Boolean(music.tracks[0]);
    state.lamp = Boolean(music.tracks[1]);
    state.vinyl = Boolean(music.tracks[2]);
    state.snow = Boolean(music.tracks[3]);
    state.strings = Boolean(music.tracks[4]);
    state.tracks = music.tracks;
    state.playing = Boolean(music.playing);
    state.beat = Number.isFinite(music.beat) ? music.beat : 0;
    state.still = motion.matches;
    lightsDirty = true;
  }

  function syncMusicUI() {
    syncRoomFlags();
    const c = COPY[lang];
    const cnt = trackCount();
    const playing = Boolean(music.playing);
    const allOn = cnt === 5;

    $("#progress-label").textContent = `${cnt}/5`;
    $("#sound").setAttribute("aria-pressed", String(playing));
    $("#sound-label").textContent = playing ? c.soundOn : c.soundOff;
    $("#start-play").dataset.playing = String(playing);
    $("#start-play-label").textContent = playing
      ? c.playPause
      : cnt > 0
        ? c.playResume
        : c.playStart;
    $("#play-icon").innerHTML = playing
      ? '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>'
      : '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>';

    $("#toggle-all").dataset.all = String(allOn);
    $("#toggle-all-label").textContent = allOn ? c.allClear : c.allOn;

    all(".track-btn").forEach((b, i) => {
      const on = Boolean(music.tracks[i]);
      b.setAttribute("aria-pressed", String(on));
    });
    all(".dot").forEach((d, i) => {
      d.dataset.on = String(Boolean(music.tracks[i]));
    });
    all(".fb-spot").forEach((b, i) => {
      b.dataset.on = String(i < 5 ? Boolean(music.tracks[i]) : allOn);
    });
    all(".pin").forEach((p, i) => {
      p.dataset.on = String(i < 5 ? Boolean(music.tracks[i]) : allOn);
    });
    all("nav button").forEach((b, i) => {
      b.dataset.on = String(i < 5 ? Boolean(music.tracks[i]) : allOn);
      b.setAttribute("aria-current", String(i === active));
    });

    if (active >= 0) updateDetailCopy();
    if (isFallback) wakeFallbackLoop();
    else wake();
  }

  function updateDetailCopy() {
    if (active < 0) return;
    const c = COPY[lang];
    const it = c.items[active];
    $("#count").textContent = `0${active + 1}   /   06`;
    $("h2").textContent = it.title;
    $("#obj-voice").textContent = it.voice;
    $("#object p").textContent = it.desc;
    const on = active < 5 ? Boolean(music.tracks[active]) : allTracksOn();
    const actBtn = $("#action");
    actBtn.textContent =
      active === 5
        ? on
          ? c.allClear
          : c.allOn
        : on
          ? `${c.off === "已关闭" ? "关闭" : "Mute"} ${c.shortTracks[active]}`
          : `${c.on === "已点亮" ? "点亮" : "Play"} ${c.shortTracks[active]}`;
    const altBtn = $("#alt-action");
    if (it.alt) {
      altBtn.hidden = false;
      altBtn.textContent = it.alt();
    } else {
      altBtn.hidden = true;
    }
  }

  function applyLanguage() {
    const c = COPY[lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    $("#eyebrow-vol").textContent = c.vol;
    $("#eyebrow-sub").textContent = c.sub;
    $("#intro").textContent = c.intro;
    $("#tour-label").textContent = c.tour;
    $("#back-label").textContent = c.back;
    $("#index-label").textContent = c.index;
    $("#close").textContent = c.close;
    $("#dialog-title").textContent = c.dialogTitle;
    $("#guide-label").textContent = c.guide;
    $("#lang").textContent = c.langBtn;
    $("#brand-name").textContent = lang === "zh" ? "李东晓" : "Li Dongxiao";
    const home = $("[data-portfolio-home]");
    home.textContent = lang === "zh" ? "← 作品目录" : "← Portfolio";
    home.href = home.href.split(/[?#]/)[0] + (lang === "zh" ? "" : "?lang=en") + "#catalog";
    $("#fb-label").textContent = c.fbLabel;
    $("#retry-3d").textContent = c.retry3d;
    $("#loading-label").textContent = c.loading;

    all("#sky button").forEach((b, i) => {
      b.setAttribute("aria-label", c.skies[i]);
      b.title = c.skies[i];
    });
    all(".track-btn").forEach((b, i) => {
      b.querySelector(".track-name").textContent = c.shortTracks[i];
      b.title = `${c.items[i].name} · ${c.items[i].voice}`;
      b.setAttribute("aria-label", `${c.items[i].name} · ${c.items[i].voice}`);
    });
    all(".fb-spot").forEach((b, i) => {
      b.setAttribute("aria-label", `${c.items[i].name} · ${c.items[i].voice}`);
      const tag = b.querySelector(".fb-tag");
      if (tag) tag.textContent = i < 5 ? c.shortTracks[i] : c.allOn;
    });
    all(".pin").forEach((p, i) => {
      p.setAttribute("aria-label", `${c.items[i].name} · ${c.items[i].voice}`);
      p.querySelector("span").textContent = `${c.items[i].name} · ${c.items[i].voice}`;
    });
    all("nav button").forEach((b, i) => {
      b.innerHTML =
        `<span>0${i + 1}</span>${c.items[i].name}<span class="nav-sub">${c.items[i].voice}</span>` +
        '<svg viewBox="0 0 24 24"><path d="M2 22 22 2M2 2h20v20"/></svg>';
    });
    syncMusicUI();
  }

  function buildStaticLists() {
    pins.innerHTML = "";
    const nav = $("nav");
    nav.innerHTML = "";
    for (let i = 0; i < 6; i++) {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "pin" + (i === 5 ? " pin-tree" : "");
      pin.dataset.index = String(i);
      pin.innerHTML = "<span></span>";
      pin.onclick = () => triggerObjectMusic(i, true);
      pins.append(pin);

      const b = document.createElement("button");
      b.type = "button";
      b.onclick = () => {
        if (isFallback) {
          menu.close();
          triggerObjectMusic(i, true);
        } else {
          inspect(i);
        }
      };
      nav.append(b);
    }
  }

  function setSky(i) {
    state.sky = ((i % 3) + 3) % 3;
    main.dataset.sky = String(state.sky);
    all("#sky button").forEach((el, j) => el.setAttribute("aria-pressed", String(state.sky === j)));
    lightsDirty = true;
    if (active >= 0) updateDetailCopy();
    if (!isFallback) wake();
  }

  function doAltAction() {
    if (active === 0) state.screen = (state.screen + 1) % 3;
    else if (active === 3) setSky(state.sky + 1);
    else if (active === 4) state.art = (state.art + 1) % 3;
    lightsDirty = true;
    updateDetailCopy();
    if (!isFallback) wake();
  }

  music.onchange = syncMusicUI;
  music.onerror = (msg) => {
    showToast(COPY[lang].audioErr + String(msg || "unknown"), 3200);
  };

  /* ---------- Background Ambient Snowfall Canvas (#dust) ---------- */
  const dustCanvas = $("#dust");
  const snowSeeds = [];
  for (let i = 0; i < 110; i++) {
    snowSeeds.push({
      x: ((i * 73.17) % 1000) / 1000,
      y: ((i * 191.3) % 1000) / 1000,
      r: 0.65 + (i % 5) * 0.32,
      s: 0.012 + (i % 7) * 0.004,
      a: 0.16 + (i % 6) * 0.07,
    });
  }
  function resizeDust() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    dustCanvas.width = Math.max(1, Math.floor(W * ratio));
    dustCanvas.height = Math.max(1, Math.floor(H * ratio));
    const g = dustCanvas.getContext("2d");
    if (!g) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawDust(elapsed);
  }
  function drawDust(t) {
    const g = dustCanvas.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, W, H);
    const swayBoost = state.snow ? 24 : 10;
    const speedMul = state.snow ? 1.9 : 1.0;
    for (let i = 0; i < snowSeeds.length; i++) {
      const f = snowSeeds[i];
      const y = ((f.y + t * f.s * speedMul) % 1) * H;
      const x = ((f.x * W + Math.sin(t * 0.6 + i) * swayBoost) + W * 2) % W;
      g.fillStyle = `rgba(255,248,232,${state.snow ? Math.min(0.85, f.a * 1.4) : f.a})`;
      g.beginPath();
      g.arc(x, y, f.r * (state.snow ? 1.25 : 1), 0, pi * 2);
      g.fill();
    }
  }

  /* ---------- Lightweight Fallback Mode (No WebGL Needed) ---------- */
  function wakeFallbackLoop() {
    if (!isFallback || fbRaf || document.hidden || menu.open) return;
    if (!music.playing || motion.matches) {
      main.style.setProperty("--beat", "0");
      return;
    }
    fbRaf = requestAnimationFrame(fallbackTick);
  }
  function fallbackTick(now) {
    fbRaf = 0;
    if (!isFallback || document.hidden || menu.open) return;
    const dt = clamp((now - last) / 1000, 0, 0.06);
    last = now;
    if (!motion.matches) elapsed += dt;
    const b = Number.isFinite(music.beat) ? ((music.beat % 1) + 1) % 1 : 0;
    const hit = music.playing && !motion.matches ? Math.pow(1 - b, 2.4) : 0;
    main.style.setProperty("--beat", hit.toFixed(3));
    drawDust(elapsed);
    if (music.playing && !motion.matches) wakeFallbackLoop();
  }

  function enterFallbackMode(reasonToast) {
    isFallback = true;
    active = -1;
    $("#cover").hidden = false;
    $("#detail").hidden = $("#turn").hidden = true;
    $("#tour-btn").hidden = true;
    cancelAnimationFrame(raf);
    raf = 0;
    canvas.hidden = true;
    pins.hidden = true;
    fallbackStage.hidden = false;
    $("#markers").hidden = true;
    $("#home").hidden = true;
    $("#guide").hidden = true;
    $("#loading").hidden = true;
    W = main.clientWidth || innerWidth;
    H = main.clientHeight || innerHeight;
    portrait = W / H <= 1.1;
    resizeDust();
    syncMusicUI();
    if (reasonToast) showToast(reasonToast, 3400);
    wakeFallbackLoop();
  }

  /* ---------- 3D WebGL Diorama Setup ---------- */
  let renderer, world, camera, studio, loft, christmas;
  let ambient, key, warm, moon, amber, monitor, glow;
  let entries = [];
  let transitioning = false;
  let startPose, goal, started;
  const pose = { x: 0, y: 2.04, z: 0, yaw: 0.635, pitch: 0.452, span: 10.9, ax: 0.665, ay: 0.495 };
  let ray;

  function acquireGL() {
    const tries = [
      ["webgl2", { alpha: true, antialias: true }],
      ["webgl2", { alpha: true, antialias: false }],
      ["webgl", { alpha: true, antialias: true }],
      ["webgl", { alpha: true, antialias: false }],
    ];
    for (const [kind, opts] of tries) {
      try {
        const c = canvas.getContext(kind, opts);
        if (c) return c;
      } catch (_) {}
    }
    return null;
  }

  function init3D() {
    if (forceFallback && !isFallback) return false;
    const T = window.THREE;
    if (!T || !window.buildStudio || !window.buildLoft || !window.buildChristmas) return false;
    const ctx = acquireGL();
    if (!ctx) return false;

    renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    world = new T.Scene();
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.01, 140);
    ray = new T.Raycaster();

    studio = window.buildStudio(T);
    loft = window.buildLoft(T, world, studio);
    christmas = window.buildChristmas(T, world);

    const add = (o) => {
      world.add(o);
      return o;
    };
    ambient = add(new T.HemisphereLight(0xd9e8de, 0x7b5678, 0.92));
    key = add(new T.DirectionalLight(0xffe0b8, 1.15));
    key.position.set(3.8, 9.6, 5.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 28 });
    key.shadow.normalBias = 0.016;
    key.shadow.bias = -0.00035;

    const point = (x, y, z, c, p, d) => {
      const l = add(new T.PointLight(c, p, d, 1.72));
      l.position.set(x, y, z);
      return l;
    };
    warm = point(0.39, 1.84, -1.57, 0xff923d, 5.4, 7.0);
    moon = point(-3.38, 3.41, 0.26, 0x7ca2ff, 12.2, 8.2);
    amber = point(2.12, 2.98, 1.14, 0xffb35c, 2.9, 6.2);
    monitor = point(-1.35, 1.87, -1.38, 0xf2c563, 1.2, 3.0);

    glow = new T.Sprite(
      new T.SpriteMaterial({
        map: loft.prints.glow,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.42,
      }),
    );
    glow.position.set(0.36, 1.92, -1.68);
    glow.scale.set(2.3, 2.3, 1);
    world.add(glow);

    const foot = add(
      new T.Mesh(
        new T.PlaneGeometry(14.1, 11.6),
        new T.MeshBasicMaterial({
          map: loft.prints.shade,
          opacity: 0.94,
          depthWrite: false,
          transparent: true,
        }),
      ),
    );
    foot.position.y = -0.62;
    foot.rotation.x = -pi / 2;

    // 6 interactive 3D entries (0..4 match Snowlight tracks strictly; 5 = Christmas tree toggles all)
    entries = [
      { target: [-1.35, 1.99, -2.16], yaw: 0.225, pitch: 0.184, span: 4.32, obj: studio.screen, pin: [-1.35, 2.19, -1.76] },
      { target: [0.34, 1.74, -2.065], yaw: 0.43, pitch: 0.21, span: 3.45, obj: studio.lamp, pin: [0.43, 2.16, -2.04] },
      { target: [2.55, 1.09, 1.15], yaw: 0.48, pitch: 0.78, span: 3.42, obj: studio.vinyl, pin: [2.54, 1.38, 1.12] },
      { target: [-3.89, 2.83, 0], yaw: 1.36, pitch: 0.106, span: 5.16, obj: loft.windowGroup, pin: [-3.73, 2.94, 0.08] },
      { target: [0.345, 3.49, -2.89], yaw: 0.178, pitch: 0.062, span: 3.28, obj: loft.art, pin: [0.345, 3.55, -2.81] },
      { target: [-2.95, 1.55, 1.77], yaw: 0.72, pitch: 0.34, span: 5.1, obj: christmas.tree, pin: [-2.95, 2.18, 1.77] },
    ];

    renderer.shadowMap.needsUpdate = true;

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      enterFallbackMode(COPY[lang].ctxLost);
    });

    canvas.onpointerdown = (e) => {
      if (isFallback || drag || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, turn, rise, id: e.pointerId, moved: false };
    };
    canvas.onpointermove = (e) => {
      if (isFallback) return;
      if (!drag) {
        if (e.pointerType === "mouse" && !transitioning && e.buttons === 0) {
          canvas.style.cursor = pick(e.clientX, e.clientY) >= 0 ? "pointer" : "grab";
        }
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      canvas.style.cursor = "grabbing";
      const span = active === -1 ? 0.573 : 0.41;
      turn = clamp(drag.turn - (dx * 2.22) / W, -span, span);
      rise = clamp(drag.rise + (dy * 1.41) / H, active < 0 ? -0.285 : -0.125, active < 0 ? 0.51 : 0.37);
      transitioning = false;
      Object.assign(pose, destination());
      dirty = true;
      wake();
    };
    canvas.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && !isFallback) {
        const i = pick(e.clientX, e.clientY);
        if (i >= 0) {
          // Direct room interaction: immediately play/toggle without forcing close-up!
          triggerObjectMusic(i, true);
          if (active >= 0 && i !== active) inspect(i);
        } else if (active >= 0) {
          inspect(-1);
        }
      }
      drag = null;
      canvas.style.cursor = "grab";
    };
    canvas.onpointercancel = canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onwheel = (e) => {
      if (isFallback || e.ctrlKey) return;
      e.preventDefault();
      zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.78, 1.45);
      transitioning = false;
      Object.assign(pose, destination());
      dirty = true;
      wake();
    };

    isFallback = false;
    fallbackStage.hidden = true;
    $("#tour-btn").hidden = false;
    canvas.hidden = false;
    pins.hidden = !showPins || active >= 0;
    $("#markers").hidden = active >= 0;
    $("#home").hidden = active >= 0;
    $("#guide").hidden = active >= 0;
    resize();
    move(true);
    cancelAnimationFrame(raf);
    draw(performance.now());
    $("#loading").hidden = true;
    return true;
  }

  function destination() {
    const aspect = W / H;
    const isFull = active < 0;
    const e = isFull ? null : entries[active];
    const [x, y, z] = isFull ? [0, 2.02, 0] : e.target;
    const yaw = (isFull ? 0.635 : e.yaw) + turn;
    const pitch = (isFull ? 0.452 : e.pitch) + rise;
    const span =
      (isFull
        ? portrait
          ? Math.max(10.6 / aspect, 18.6)
          : Math.max(10.9, 16.9 / aspect)
        : portrait
          ? Math.max(e.span * 1.65, (e.span * 0.85) / aspect)
          : e.span * Math.max(1, 1.37 / aspect)) / zoom;
    return {
      x,
      y,
      z,
      yaw,
      pitch,
      span,
      ax: portrait ? 0.5 : isFull ? 0.675 : 0.68,
      ay: portrait ? (isFull ? 0.475 : 0.36) : 0.475,
    };
  }

  function move(first = false) {
    if (isFallback || !renderer) return;
    startPose = { ...pose };
    goal = destination();
    started = performance.now();
    transitioning = !motion.matches;
    if (!transitioning) Object.assign(pose, goal);
    else if (first) {
      startPose.yaw -= 0.32;
      startPose.span *= 1.24;
      startPose.ay += 0.06;
    }
    dirty = true;
    wake();
  }

  function positionCamera(time) {
    if (transitioning) {
      const t = clamp((time - started) / 920, 0, 1),
        k = smooth(t);
      for (const key in pose) pose[key] = startPose[key] * (1 - k) + goal[key] * k;
      pose.span += Math.sin(t * pi) * 0.38;
      if (t >= 1) transitioning = false;
    }
    const { x, y, z, span, ax, ay, yaw, pitch } = pose;
    camera.left = ((-span * W) / H) * ax;
    camera.right = ((span * W) / H) * (1 - ax);
    camera.top = span * ay;
    camera.bottom = span * (ay - 1);
    camera.position.set(
      x + 31 * Math.sin(yaw) * Math.cos(pitch),
      y + 31 * Math.sin(pitch),
      z + 31 * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(x, y, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (active < 0 && showPins) {
      const T = window.THREE;
      entries.forEach((e, i) => {
        const v = new T.Vector3(...e.pin).project(camera);
        const a = ((v.x + 1) * W) / 2;
        const b = ((1 - v.y) * H) / 2;
        const pin = pins.children[i];
        if (!pin) return;
        pin.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`;
        pin.hidden = a < 20 || a > W - 20 || b < 56 || b > H - 120 || transitioning;
      });
    }
  }

  function lighting() {
    const mode = state.sky;
    const energy = trackCount() / 5;
    ambient.intensity = [0.92, 1.24, 1.72][mode] + energy * 0.14;
    ambient.color.set([0xc3dcce, 0xffd0ba, 0xebf5ff][mode]);
    moon.color.set([0x7ca2ff, 0xff8b4b, 0x9ed4ff][mode]);
    moon.intensity = [13.2, 16.5, 17.2][mode] + (state.snow ? 2.4 : 0);
    key.color.set([0xffe0bd, 0xffb376, 0xfff3d6][mode]);
    key.intensity = [1.08, 1.48, 1.74][mode];
    warm.intensity = state.lamp ? 10.6 : 3.2;
    amber.intensity = state.lamp ? 4.2 : 1.9 + energy * 1.4;
    glow.visible = true;
    glow.material.opacity = state.lamp ? 0.56 : 0.18;
    monitor.color.set(state.piano ? 0xf2c563 : 0x5c7c70);
    monitor.intensity = state.piano ? 2.1 : 0.7;
    main.dataset.sky = String(mode);
    lightsDirty = false;
  }

  function pick(x, y) {
    if (isFallback || !ray || !camera) return -1;
    ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (y / H) * 2 }, camera);
    let nearest = Infinity,
      id = -1;
    entries.forEach((e, i) => {
      const hit = ray.intersectObject(e.obj, true)[0];
      if (hit && hit.distance < nearest) {
        id = i;
        nearest = hit.distance;
      }
    });
    return id;
  }

  function wake() {
    if (isFallback || raf || document.hidden || menu.open) return;
    raf = requestAnimationFrame(draw);
  }

  function draw(now) {
    raf = 0;
    if (isFallback || !renderer || document.hidden || menu.open) return;
    const dt = clamp((now - last) / 1000, 0, 0.06);
    last = now;
    if (!motion.matches) elapsed += dt;

    syncRoomFlags();
    const beatHit = music.playing && !motion.matches ? Math.pow(1 - state.beat, 2.4) : 0;
    main.style.setProperty("--beat", beatHit.toFixed(3));

    if (lightsDirty || music.playing) lighting();
    if (dirty || transitioning) {
      positionCamera(now);
      dirty = false;
    }
    studio.tick(elapsed, state);
    loft.tick(elapsed, state);
    christmas.tick(elapsed, state);
    drawDust(elapsed);
    renderer.render(world, camera);
    if (!motion.matches) wake();
  }

  function resize() {
    W = main.clientWidth || innerWidth;
    H = main.clientHeight || innerHeight;
    portrait = W / H <= 1.1;
    resizeDust();
    if (isFallback || !renderer) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1, 2550 / Math.max(W, H)));
    renderer.setSize(W, H, false);
    transitioning = false;
    goal = destination();
    Object.assign(pose, goal);
    dirty = true;
    wake();
  }

  function inspect(i) {
    if (menu.open) menu.close();
    if (isFallback) {
      if (i >= 0) triggerObjectMusic(i, true);
      return;
    }
    const was = active;
    active = i;
    turn = 0;
    rise = 0;
    zoom = 1;
    const full = i < 0;
    $("#cover").hidden = !full;
    $("#detail").hidden = full;
    $("#turn").hidden = full;
    for (const el of [$("#guide"), $("#markers"), $("#home")]) el.hidden = !full;
    pins.hidden = !full || !showPins;
    if (!full) updateDetailCopy();
    all("nav button").forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
    if (was !== i && !motion.matches) {
      (full ? $("#cover") : $("#object")).animate(
        [
          { opacity: 0, translate: "0 18px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 420, easing: "ease-out" },
      );
    }
    move();
  }

  function next(dir) {
    const n = 6;
    inspect(active === -1 ? (dir === 1 ? 0 : n - 1) : (active + dir + n) % n);
  }

  /* ---------- Wire DOM Events Synchronously ---------- */
  buildStaticLists();
  applyLanguage();

  $("#start-play").onclick = () => music.playPause();
  $("#sound").onclick = () => music.playPause();
  $("#toggle-all").onclick = () => triggerObjectMusic(5, true);
  $("#tour-btn").onclick = () => inspect(0);
  $("#lang").onclick = () => {
    lang = lang === "zh" ? "en" : "zh";
    applyLanguage();
  };
  $("#retry-3d").onclick = () => {
    try {
      if (init3D()) return;
    } catch {
      enterFallbackMode(null);
    }
    showToast(COPY[lang].ctxLost, 2600);
  };

  all(".track-btn").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.track);
      triggerObjectMusic(idx, false);
    };
  });
  all(".fb-spot").forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.hit);
      triggerObjectMusic(idx, true);
    };
  });

  $("#markers").onclick = () => {
    showPins = !showPins;
    $("#markers").setAttribute("aria-pressed", String(showPins));
    pins.hidden = !showPins || active >= 0;
    dirty = true;
    wake();
  };
  $("#action").onclick = () => {
    if (active >= 0) triggerObjectMusic(active, true);
  };
  $("#alt-action").onclick = doAltAction;
  $("#home").onclick = $("#brand").onclick = $("#back").onclick = () => inspect(-1);
  $("#prev").onclick = () => next(-1);
  $("#next").onclick = () => next(1);
  $("#index").onclick = () => {
    menu.showModal();
    if (!motion.matches) {
      menu.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], {
        duration: 380,
        easing: "ease-out",
      });
    }
  };
  $("#close").onclick = () => menu.close();
  menu.onclose = () => (isFallback ? wakeFallbackLoop() : wake());

  all("#sky button").forEach((b, i) => {
    b.onclick = () => setSky(i);
  });

  addEventListener("keydown", (e) => {
    if (menu.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.key === "Escape" && active >= 0) inspect(-1);
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") next(e.key === "ArrowRight" ? 1 : -1);
    else if (/^[1-5]$/.test(e.key)) triggerObjectMusic(Number(e.key) - 1, true);
    else if (e.key === "6" || e.code === "KeyA") triggerObjectMusic(5, true);
    else if (e.code === "Space" || e.code === "KeyM") {
      if (e.code === "Space") e.preventDefault();
      music.playPause();
    } else if (e.code === "KeyR") inspect(-1);
  });

  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => (isFallback ? wakeFallbackLoop() : wake()));
  motion.addEventListener("change", () => {
    state.still = motion.matches;
    resize();
    syncMusicUI();
  });

  // Expose tiny read-only diagnostics hook for QA automation without affecting UX
  window.__AFTER_HOURS__ = {
    get music() {
      return music;
    },
    get fallback() {
      return isFallback;
    },
    get active() {
      return active;
    },
    get state() {
      return { ...state, tracks: [...music.tracks] };
    },
  };

  /* ---------- Launch 3D or Seamless Holiday Fallback ---------- */
  try {
    const ok = init3D();
    if (!ok) enterFallbackMode(null);
  } catch (err) {
    console.error("3D init fell back to lite mode:", err);
    enterFallbackMode(null);
  }
})();
