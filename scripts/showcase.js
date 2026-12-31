(() => {
  const one = (s) => document.querySelector(s);
  const list = (s) => [...document.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  function ease(n, a, b) {
    const t = clamp((n - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  const assets = "assets/motion/";
  const entries = [
    {
      file: "island",
      name: "FloatingIsland",
      tag: ["macOS 原生交互", "Native macOS interactions"],
      note: [
        "交互概念演示 · 用 SwiftUI 和 NSPanel 做一个随用随开的桌面工具。需要时展开 Metal HUD 看性能，收起后把屏幕还给手上的工作。画面中的指标为模拟数据。",
        "Interaction demo · I built this desktop tool with SwiftUI and NSPanel. Expand the Metal HUD to check performance, then tuck it away to get back to work. The readings are simulated.",
      ],
    },
    {
      file: "gaia",
      name: "GAIA",
      note: [
        "开发中的个人 AI 系统。从屏幕顶部的语音胶囊，到工作空间和桌面操作，跟随一条指令查看九个子系统如何协作。演示使用模拟数据。",
        "A personal AI system in development. Follow a request from the voice capsule to the workbench and desktop. The prototype uses simulated data.",
      ],
      tag: ["多智能体助手 · 开发中", "Multi-agent assistant · WIP"],
    },
    {
      file: "airlink",
      name: "AirLink",
      tag: ["智能体通信 · 交互原型", "Agent messaging · Prototype"],
      note: [
        "从一架纸飞机出发，点选两个智能体，观察消息送达与回执。再发起一项模拟任务，查看单条消息和回复，保存本次记录。所有交互均在本地模拟。",
        "Send a paper plane between agents, watch the receipt fly back, then send one message and save its reply. This demo uses local simulations.",
      ],
    },
    {
      file: "yuzhi",
      name: "Yuzhi",
      zh: "屿智协同",
      tag: ["多智能体信任 · 大创项目", "Multi-agent trust · Team project"],
      note: [
        "如果行程助手记错了展馆开放时间，怎样让它纠正推荐？我负责屿智协同的攻防闭环推演模块。这段预览用虚构行程展示从发现冲突到恢复、审计的过程。",
        "What happens when a travel assistant gets a museum’s hours wrong? I built the team’s simulation module. This fictional itinerary illustrates how a conflict is detected, resolved and audited.",
      ],
    },
    {
      file: "array",
      name: "ArrayCockpit",
      tag: ["阵列中控 · macOS 工具", "Storage control · macOS"],
      note: [
        "拔掉外接阵列之前，先确认哪些进程还在使用它。这段四盘位动画演示了阵列检测、占用检查、卸载和安全弹出的流程，使用模拟数据。",
        "Before unplugging an external array, check what’s still using it. This four-bay animation illustrates detection, process checks, unmounting and safe ejection with simulated data.",
      ],
    },
    {
      file: "site",
      name: "V / Workspace",
      tag: ["个人网站 · 创意编程", "Portfolio · Creative coding"],
      note: [
        "你正在浏览的作品集。从真实桌面的照片出发，把设备做成可点击的入口。SVG 保持两屏的几何比例，Canvas 只在交互时绘制粒子。",
        "This is the portfolio you’re browsing. I started with a photo of my desk and made each device clickable. SVG keeps the two displays in proportion. Canvas draws particles only when you interact.",
      ],
    },
    {
      file: "unfolded",
      page: "unfolded/index.html",
      name: "Unfolded",
      tag: ["折纸与动态排版", "Paper & kinetic type"],
      note: [
        "拖动红色纸环，看光影沿折痕移动。向下翻到印刷室，横向拖动五张动态海报，点开一张试试反色与套印。",
        "Turn the red paper ring and watch light move along the folds. Scroll to the print room, browse five moving posters and open one to play with ink and registration.",
      ],
    },
    {
      file: "experiments",
      page: "experiments/index.html",
      name: "Experiments",
      tag: ["交互物理实验室", "Physics playground"],
      note: [
        "用手势做四个实验。抛起一组立体玩具，拉伸或撕开海报，拖动磁极改变流线，再把两种墨水搅在一起。",
        "Toss a handful of objects, stretch or tear a poster, bend a magnetic field and stir ink. Four experiments respond to the way you move.",
      ],
    },
    {
      file: "after-hours",
      page: "after-hours/index.html",
      name: "After Hours",
      tag: ["圣诞音乐工作室", "Christmas music studio"],
      note: [
        "从电脑上的钢琴开始，点亮台灯加入钟琴，再让唱机、窗户和版画加入合奏。点击圣诞树，一次听到五个声部。",
        "Start with piano at the computer. Switch on the lamp for celesta, then bring in the turntable, window and print. Tap the tree to hear all five parts together.",
      ],
    },
    {
      file: "the-long-way",
      page: "the-long-way/index.html",
      name: "The Long Way",
      tag: ["交互公路旅行", "Interactive road trip"],
      note: [
        "驾驶红色跑车穿过四段风景。拖动转向，或用方向键控制车速和方向。遇到喜欢的景色，按 S 留下一张公路明信片。",
        "Take a red fastback through four landscapes. Drag to steer or use the arrow keys to steer, accelerate and brake. Press S to save a postcard along the way.",
      ],
    },
    {
      file: "beyond-the-frame",
      page: "beyond-the-frame/index.html",
      name: "Beyond the Frame",
      tag: ["可拆解的三维海报", "3D poster workshop"],
      note: [
        "点一下 Pull apart，把海报拆成四层。旋转金属结，查看线框与排版网格，调整参数后再合成，导出自己的海报。",
        "Choose Pull apart to separate the poster into four layers. Rotate the chrome knot, inspect the wireframe and type grid, then reassemble and export your own print.",
      ],
    },
    {
      file: "portal",
      page: "portal/index.html",
      name: "Portal",
      tag: ["镜湖空间画廊", "Spatial gallery"],
      note: [
        "湖上的五扇门各自通向一件作品。横向拖动、滚动或按左右方向键，让一扇门移到正中，再点击穿过它。",
        "Five doorways on a mirrored lake lead to the five preceding projects. Drag, scroll or use the arrow keys to bring a door to the center, then click to step through.",
      ],
    },
  ];
  const serial = (n) => String(n).padStart(2, "0");
  const total = serial(entries.length);
  one(".index-count").textContent = "01 — " + total;
  const media = (entry, ext) =>
    assets + entry.file + "." + ext + ((entry.page || ["site", "teaser"].includes(entry.file)) ? "?v=folio3" : "?v=relay7");
  const reel = {
    name: "Workspace / 00:19",
    file: "teaser",
    note: [
      "概念预演 · 桌面、FloatingIsland 与 GAIA 的 19 秒无声剪辑，包含模拟界面。",
      "Silent concept cut · 19 seconds with my desk, FloatingIsland and GAIA. Includes simulated interfaces.",
    ],
  };
  const gaia = one("#gaia");
  const island = one("#island");
  gaia.addEventListener("close", schedule);
  island?.addEventListener("close", schedule);
  const viewer = one("#viewer"),
    movie = viewer.querySelector("video");
  const language = () => (document.documentElement.lang === "en" ? 1 : 0);
  const title = (entry) => (!language() && entry.zh ? entry.zh : entry.name);
  const hover = one(".hover-film"),
    sample = hover.querySelector("video");
  const play = (v) => v.play().catch(() => {});
  function hideSample() {
    hover.classList.remove("show");
    sample.pause();
  }
  const airlink = one("#airlink");
  const flightFrame = airlink.querySelector("iframe");
  let flightSource, flightY;
  airlink.showProject = (source) => {
    flightSource = source;
    flightY = window.scrollY;
    flightFrame.src = "projects/airlink/index.html?v=relay7&lang=" + (language() ? "en" : "zh");
    airlink.showModal();
    flightFrame.focus();
  };
  window.addEventListener("message", (event) => {
    if (event.source === flightFrame.contentWindow && airlink.open &&
        (event.origin === location.origin || (location.protocol === "file:" && event.origin === "null")) && event.data === "airlink-close") airlink.close();
  });
  airlink.addEventListener("close", () => {
    flightFrame.removeAttribute("src");
    flightSource?.focus({ preventScroll: true });
    window.scrollTo({top:flightY, behavior:"instant"});
    schedule();
  });
  const creative = one("#creative-view");
  const creativeName = one("#creative-name");
  const standalone = creative.querySelector("a");
  let frame, returnPoint;
  function describePage(entry) {
    creativeName.textContent = frame.title = entry.name;
    standalone.href = "projects/" + entry.page +
      (entry.file === "after-hours" && language() ? "?lang=en" : "");
  }
  creative.showProject = (source, entry, covered) => {
    returnPoint = { source, y: window.scrollY };
    frame = document.createElement("iframe");
    frame.allow = "fullscreen";
    describePage(entry);
    frame.src = standalone.href;
    creative.append(frame);
    creative.showModal();
    frame.focus({ preventScroll: true });
    if (!covered && !still.matches) {
      creative.animate([
        { clipPath: "inset(12% 18%)", opacity: 0.4 },
        { clipPath: "inset(0)", opacity: 1 },
      ], { duration: 380, easing: "cubic-bezier(.22,.78,.14,1)" });
    }
  };
  creative.querySelector("button").onclick = () => creative.close();
  window.addEventListener("message", (event) => {
    if (!creative.open || event.source !== frame?.contentWindow ||
        (event.origin !== location.origin && !(location.protocol === "file:" && event.origin === "null"))) return;
    if (event.data === "creative-close") creative.close();
    // Portal and the project indexes can navigate within the same frame.
    const entry = entries.find(item => item.page && item.page === event.data?.creativePage);
    if (entry) describePage(entry);
  });
  creative.addEventListener("close", () => {
    frame.remove();
    frame = null;
    returnPoint.source.focus({ preventScroll: true });
    window.scrollTo({ top: returnPoint.y, behavior: "instant" });
    returnPoint = null;
    schedule();
  });
  const details = { gaia, island, airlink };
  const enter = one(".viewer-enter");
  const hit = one(".viewer-hit");
  let preview;
  function openDetail() {
    if (!viewer.open || !preview?.project || preview.entering) return;
    const { project, source, entry } = preview;
    preview.entering = true;
    movie.pause();
    let loaded = project !== airlink && project !== creative;
    function swap(covered = false) {
      viewer.close();
      if (entry.page) creative.showProject(source, entry, covered);
      else project.showProject(source, 0, covered);
      if (!loaded) {
        const dest = project.querySelector("iframe");
        dest.addEventListener("load", () => { loaded = true; }, {once:true});
      }
      schedule();
    }
    if (still.matches || !window.ashTransition) swap();
    else window.ashTransition({host:viewer, next:project, swap, ready:()=>loaded});
  }
  enter.onclick = hit.onclick = openDetail;
  function show(entry, source) {
    hideSample();
    const project = entry.page ? creative : details[entry.file];
    preview = { project, source, entry };
    viewer.classList.toggle("creative-preview", !!entry.page);
    enter.hidden = hit.hidden = !project;
    const origin = source.getBoundingClientRect();
    one("#viewer-name").textContent = title(entry);
    viewer.querySelector("p").textContent = entry.note[language()];
    movie.poster = media(entry, "jpg");
    movie.src = media(entry, "mp4");
    viewer.showModal();
    viewer.scrollTop = 0;
    if (project) enter.focus({ preventScroll: true });
    if (!still.matches && viewer.animate) {
      const target = viewer.getBoundingClientRect();
      const dx =
        origin.left + origin.width / 2 - target.left - target.width / 2;
      const dy =
        origin.top + origin.height / 2 - target.top - target.height / 2;
      const start =
        "translate(" +
        dx +
        "px," +
        dy +
        "px) scale(" +
        clamp(origin.width / target.width, 0.18, 0.84) +
        ")";
      viewer.animate(
        [
          { transform: start, opacity: 0.24 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 450, easing: "cubic-bezier(.22,.78,.14,1)" },
      );
    }
    play(movie);
    schedule();
  }
  viewer.querySelector(".strip button").onclick = () => viewer.close();
  viewer.addEventListener("click", (e) => {
    if (e.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      viewer.close();
  });
  viewer.addEventListener("close", () => {
    if (viewer.open) return;
    if (!preview?.project?.open) preview?.source.focus({ preventScroll: true });
    preview = null;
    movie.pause();
    movie.removeAttribute("src");
    movie.load();
    schedule();
  });
  one("#watch").onclick = (e) => show(reel, e.currentTarget);
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    hoverFrame;
  function follow() {
    const vx = tx - x,
      vy = ty - y;
    x += vx * 0.17;
    y += vy * 0.17;
    hover.style.transform =
      "translate3d(" +
      x +
      "px," +
      y +
      "px,0) rotate(" +
      clamp(vx * 0.055, -9, 9) +
      "deg)";
    hoverFrame =
      hover.classList.contains("show") && Math.abs(vx) + Math.abs(vy) > 0.4
        ? requestAnimationFrame(follow)
        : 0;
  }
  function aim(e) {
    tx = clamp(
      e.clientX - hover.offsetWidth * 0.5,
      12,
      innerWidth - hover.offsetWidth - 12,
    );
    ty =
      e.clientY > hover.offsetHeight + 40
        ? e.clientY - hover.offsetHeight - 18
        : e.clientY + 18;
    if (!hoverFrame) hoverFrame = requestAnimationFrame(follow);
  }
  const cards = entries.map((entry, i) => {
    const number = serial(i + 1);
    const card = document.createElement("button");
    card.type = "button";
    card.className = entry.page ? "frame creative-preview" : "frame";
    card.innerHTML =
      '<video muted loop playsinline preload="none" poster="' +
      media(entry, "jpg") +
      '"></video><span class="strip"><span>' +
      title(entry) +
      "</span><span>" +
      number +
      " / " +
      total +
      " ↗</span></span>";
    one(".floats").append(card);
    const video = card.querySelector("video");
    card.onclick = () => show(entry, card);
    const row = document.createElement("button");
    row.type = "button";
    row.className = "entry";
    if (!entry.page && !details[entry.file]) row.id = entry.file;
    row.innerHTML =
      "<span>" +
      number +
      "</span><strong>" +
      title(entry) +
      '</strong><span class="tag">' +
      entry.tag[language()] +
      "</span><i>↗</i>";
    for (const trigger of [card, row]) {
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", "viewer");
    }
    if (entry.page) one(".rows").append(row);
    else one("#creative").before(row);
    row.onpointerenter = (e) => {
      const r = row.getBoundingClientRect();
      row.style.setProperty(
        "--side",
        e.clientY < r.top + r.height / 2 ? "0%" : "100%",
      );
      if (
        e.pointerType !== "mouse" ||
        still.matches ||
        innerWidth < 761 ||
        viewer.open
      )
        return;
      hover.classList.toggle("creative-preview", !!entry.page);
      sample.poster = video.poster;
      sample.src = media(entry, "mp4");
      play(sample);
      aim(e);
      x = tx;
      y = ty;
      hover.classList.add("show");
    };
    row.onpointermove = (e) => {
      if (hover.classList.contains("show")) aim(e);
    };
    row.onpointerleave = hideSample;
    row.onclick = () => show(entry, row);
    return { card, video, entry, row };
  });
  list(".language").forEach((btn) =>
    btn.addEventListener("click", () => {
      cards.forEach(({ card, row, entry }) => {
        row.querySelector(".tag").textContent = entry.tag[language()];
        row.querySelector("strong").textContent = title(entry);
        card.querySelector(".strip span").textContent = title(entry);
      });
    }),
  );
  // Direct links to film-only entries, including the team project on the resume.
  function openFilmFromHash() {
    const source = document.getElementById(location.hash.slice(1));
    if (!source?.matches(".rows .entry") || viewer.open) return;
    source.scrollIntoView({ block: "center", behavior: "instant" });
    source.click();
  }
  addEventListener("hashchange", openFilmFromHash);
  addEventListener("load", () => requestAnimationFrame(openFilmFromHash), { once: true });
  const passage = one(".passage"),
    dock = one(".dock"),
    camera = one(".camera"),
    film = one(".film"),
    copy = one(".film__copy"),
    picture = one("figure"),
    board = one(".setup");
  const works = one(".works"),
    theater = one(".theater"),
    stage = one(".stage"),
    counter = one(".position");
  const bands = list(".ribbon__line");
  bands.forEach((el) => {
    el.textContent = el.textContent.repeat(7);
    // Keep the whole scrolling strip intact when switching languages.
    if (el.hasAttribute("data-en")) {
      el.dataset.zh = el.textContent;
      el.dataset.en = el.dataset.en.repeat(7);
    }
  });
  const letters = [];
  for (let i = -3; i <= 3; i++) {
    const word = document.createElement("span");
    for (const l of "WORK") {
      const ch = document.createElement("b");
      ch.textContent = l;
      word.append(ch);
    }
    one(".typewall").append(word);
    letters.push({ i, word });
  }
  let w,
    h,
    originX,
    originY,
    startWidth,
    startHeight,
    offset,
    travel,
    frameWidth,
    deckTop;
  function measure() {
    w = dock.clientWidth;
    h = film.clientHeight;
    offset = Math.max(0, board.offsetHeight - h);
    dock.style.setProperty("--rest", -offset + "px");
    // SVG viewBox: -15 108 1490 950. Match the active area exactly.
    let el = picture,
      left = 0,
      top = 0;
    while (el && el !== board) {
      left += el.offsetLeft;
      top += el.offsetTop;
      el = el.offsetParent;
    }
    originX = left + (picture.clientWidth * (596 + 15)) / 1490;
    originY = top + (picture.clientHeight * (268 - 108)) / 950 - offset;
    startWidth = (picture.clientWidth * 594) / 1490;
    startHeight = (picture.clientHeight * 334.125) / 950;
    travel = works.offsetHeight - theater.offsetHeight;
    frameWidth = cards[0].card.offsetWidth;
    schedule();
  }
  function portal(p) {
    if (still.matches) {
      board.style.transform = "";
      board.inert = false;
      film.inert = false;
      picture
        .querySelectorAll(".point")
        .forEach((point) => (point.style.opacity = ""));
      film.removeAttribute("style");
      copy.removeAttribute("style");
      return;
    }
    const z = ease(p, 0.035, 1),
      k = 1 + (Math.max(w / startWidth, h / startHeight) - 1) * z;
    const cx = (originX + startWidth / 2) * (1 - z) + w * 0.5 * z;
    const cy = (originY + startHeight / 2) * (1 - z) + h * 0.5 * z;
    const dx = cx - (originX + startWidth / 2) * k,
      dy = cy + offset - (originY + offset + startHeight / 2) * k;
    board.style.transform = z
      ? "translate(" + dx + "px," + dy + "px) scale(" + k + ")"
      : "";
    board.inert = p > 0.1;
    picture
      .querySelectorAll(".point")
      .forEach((point) => (point.style.opacity = 1 - ease(p, 0, 0.11)));
    film.inert = p < 0.85;
    film.style.visibility = p > 0 ? "visible" : "hidden";
    film.style.opacity = ease(p, 0, 0.12);
    const cw = startWidth * k * 0.5,
      ch = startHeight * k * 0.5;
    film.style.clipPath =
      "inset(" +
      [cy - ch, w - cx - cw, h - cy - ch, cx - cw]
        .map((n) => Math.max(0, n) + "px")
        .join(" ") +
      ")";
    film.style.setProperty("--pan", 1.18 - 0.18 * z);
    const text = ease(p, 0.64, 1);
    copy.style.opacity = text;
    copy.style.transform = "translateY(" + (1 - text) * 46 + "px)";
  }
  let now = 0,
    prev = 0,
    goal = 0,
    raf,
    instant = true;
  // Each extra project adds the same scroll distance, including on narrow screens.
  const span = 0.49 + (entries.length - 1) * 0.255;
  const spacing = 0.255 / span;
  const centers = entries.map((_, i) => (0.245 + i * 0.255) / span);
  works.style.setProperty("--track", 100 + 380 * span + "svh");
  function drawWorks(p, inView) {
    const open = ease(Math.min(p, 1 - p) * span, 0, 0.19);
    theater.style.setProperty("--label", open > 0.89 ? "#fff9df" : "#0b0908");
    const slit = Math.min(
      w * (w < 761 ? 0.245 : w < 1100 ? 0.15 : 0.09),
      h * 0.155,
    );
    const rx = (w * 0.5 - slit) * (1 - open),
      ry = h * 0.1 * (1 - open);
    const gap = clamp(w * 0.009, 6, 14);
    theater.style.setProperty("--outer", ry - gap + "px " + (rx - gap) + "px");
    theater.style.setProperty("--inner", ry + gap + "px " + (rx + gap) + "px");
    theater.style.setProperty("--lines", 1 - ease(open, 0.5, 0.93));
    theater.style.setProperty("--curvature", (1 - open) * slit + "px");
    stage.style.clipPath = still.matches
      ? "none"
      : "inset(" + ry + "px " + rx + "px round " + (1 - open) * slit + "px)";
    stage.style.backgroundPosition = -p * 410 + "px 0";
    const nearest = clamp(
      Math.round((p - centers[0]) / spacing),
      0,
      entries.length - 1,
    );
    counter.textContent = serial(nearest + 1) + " / " + total;
    // Start as a single vertical word. Each glyph then travels at its own
    // speed. Wrap copies beyond both viewport edges while keeping phase on reverse.
    const stagger = [0, 1.7, -0.9, 2.5];
    const run = ease(p, 0.075, 0.925);
    letters.forEach(({ i, word }) => {
      Array.from(word.children).forEach((letter, j) => {
        const u =
          ((i + 3.5 + 7 * run + Math.sin(run * Math.PI) * stagger[j]) % 7) -
          3.5;
        const head = u / 3.5;
        const flow = head * open;
        const side = w < 761 ? 1.12 : 0.83;
        const x = flow * w * side;
        const y = (j - 1.5) * h * 0.074 * flow * flow;
        const z = -Math.abs(flow) * 65;
        const solid = i === 0;
        letter.style.opacity = solid ? 1 : open * (1 - 0.46 * Math.abs(head));
        letter.style.color = solid ? "var(--yellow)" : "transparent";
        letter.style.webkitTextStroke = solid ? "0" : "1px var(--yellow)";
        letter.style.transform =
          "translate3d(" +
          x +
          "px," +
          y +
          "px," +
          z +
          "px) rotateY(" +
          flow * 18 +
          "deg)";
      });
    });
    cards.forEach(({ card, video, entry }, i) => {
      const d = ((centers[i] - p) * span) / 0.245;
      const cursor = d * 0.3 + d * d * d * 0.7;
      const x = cursor * (w * 0.54 + frameWidth * 0.7);
      const y = h * (i % 2 ? -0.12 : i === 0 ? 0.115 : 0.095);
      const size = [0.93, 0.85, 0.99][i % 3];
      const visible = Math.abs(cursor) < 0.995;
      card.style.visibility = visible || still.matches ? "visible" : "hidden";
      card.tabIndex = still.matches || (nearest === i && visible) ? 0 : -1;
      card.style.zIndex = String(30 - Math.round(Math.abs(cursor) * 5));
      card.style.transform = still.matches
        ? "none"
        : "translate(-50%,-50%) translate3d(" +
          x +
          "px," +
          y +
          "px," +
          -95 * cursor * cursor +
          "px) rotateY(" +
          -20 * cursor +
          "deg) scale(" +
          size +
          ")";
      const playing =
        visible &&
        inView &&
        !viewer.open &&
        !gaia.open &&
        !airlink.open &&
        !creative.open &&
        !island?.open &&
        !still.matches &&
        !document.hidden;
      if (playing !== card.running) {
        card.running = playing;
        if (playing) {
          if (!video.hasAttribute("src")) video.src = media(entry, "mp4");
          play(video);
        } else video.pause();
      }
    });
  }
  function render(time) {
    raf = 0;
    const rect = works.getBoundingClientRect(),
      drift = one(".ribbon").getBoundingClientRect();
    deckTop = rect.top + scrollY;
    const p = clamp((-passage.getBoundingClientRect().top - offset) / h);
    portal(p);
    if (!still.matches) {
      const s = (h - drift.top) / (h + drift.height);
      bands[0].style.transform = "translateX(" + (-s * 59 - 10) + "vw)";
      bands[1].style.transform = "translateX(" + (s * 64 - 98) + "vw)";
    } else bands.forEach((b) => (b.style.transform = "none"));
    goal = clamp(-rect.top / (travel || 1));
    const delta = Math.min(65, time - prev);
    prev = time;
    if (instant || Math.abs(goal - now) < 0.00012 || still.matches) {
      now = goal;
      instant = false;
    } else now += (goal - now) * (1 - Math.exp(-delta / 110));
    drawWorks(now, rect.top < h && rect.bottom > 0);
    if (now !== goal) schedule();
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(render);
  }
  list(".controls button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        const idx = i
          ? centers.findIndex((v) => v > goal + 0.02)
          : centers.findLastIndex((v) => v < goal - 0.02);
        const target = idx < 0 ? (i ? 0 : centers.length - 1) : idx;
        scrollTo({
          top: deckTop + travel * centers[target],
          behavior: "smooth",
        });
      }),
  );
  const ro = new ResizeObserver(measure);
  [board, picture, film, works].forEach((e) => ro.observe(e));
  addEventListener("resize", measure);
  addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", schedule);
  still.addEventListener("change", measure);
  measure();
})();
