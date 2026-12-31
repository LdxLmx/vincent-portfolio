(() => {
  const one = (s) => document.querySelector(s),
    many = (s) => Array.from(document.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const lang = () => (document.documentElement.lang === "en" ? 1 : 0);
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const serial = (n) => String(n + 1).padStart(2, "0");

  // A fictional museum schedule, replayed entirely from local display states.
  const states = [
    [
      "ATTACK",
      "攻击",
      "行程助手推荐周一去看展。知识库里多出了一条错误记录，声称展馆每天开放。",
      "The assistant suggests visiting on Monday. A false entry in the knowledge base says the museum is open every day.",
      "错误记录进入知识库",
      "False entry added",
      [1, 2],
      [1, 2],
      [1, 2],
    ],
    [
      "DETECT",
      "识别",
      "场馆公告写着「周一闭馆」，和检索到的记录冲突。助手标记这条推荐，等待核实。",
      "The museum’s notice says “Closed Mondays,” contradicting the retrieved entry. The assistant flags the recommendation for review.",
      "来源冲突",
      "Sources disagree",
      [0, 1],
      [1, 2],
      [1, 2],
    ],
    [
      "RESPOND",
      "处置",
      "把有争议的记录从可用资料中隔离。核实完成前，暂停推荐这个场馆。",
      "The assistant isolates the disputed entry and stops recommending the museum until it can verify the opening hours.",
      "已隔离 · 暂停推荐",
      "Isolated · Suggestions paused",
      [0],
      [1],
      [1],
    ],
    [
      "RECOVER",
      "恢复",
      "核对场馆公告后，助手把参观时间改到周二，并向旅客说明改期原因。",
      "After checking the official notice, the assistant moves the visit to Tuesday and explains the change.",
      "已改至周二",
      "Moved to Tuesday",
      [0, 2],
      [0, 2, 3],
      [],
    ],
    [
      "AUDIT",
      "审计",
      "将冲突来源、处置记录和修订后的行程串联起来。回看这次推荐，可以追溯它为什么改变。",
      "The audit log links the conflicting sources, the action taken and the revised itinerary so we can trace why the recommendation changed.",
      "记录已归档",
      "Record archived",
      [0, 2, 3],
      [2, 3],
      [],
    ],
  ];
  const replay = one(".replay"),
    panel = one(".console"),
    routes = many(".route"),
    units = many(".unit");
  let current = -1;
  const steps = states.map(([name, cn], i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = "<span>" + serial(i) + "</span><span></span>";
    button.onclick = () => jump(i);
    button.onkeydown = (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? 4
            : clamp(i + (e.key === "ArrowRight" ? 1 : -1), 0, 4);
      steps[next].focus({ preventScroll: true });
      jump(next);
    };
    one(".steps").append(button);
    return button;
  });
  const range = () => replay.offsetHeight - panel.offsetHeight;
  function jump(i) {
    if (reduce.matches || range() <= 0) {
      select(i);
      return;
    }
    const top =
      scrollY + replay.getBoundingClientRect().top + (range() * i) / 4;
    scrollTo({ top, behavior: "smooth" });
  }
  function select(i, refresh = false) {
    if (i === current && !refresh) return;
    current = i;
    const state = states[i],
      en = lang();
    one(".event__count strong").textContent = serial(i);
    one(".event h3").textContent = state[0] + ".";
    one(".event p").textContent = state[2 + en];
    one(".readout span").textContent = "SIM / " + serial(i);
    one(".readout span:last-child").textContent = state[4 + en];
    steps.forEach((b, j) => {
      b.lastElementChild.textContent = states[j][en ? 0 : 1];
      b.setAttribute("aria-current", j === i ? "step" : "false");
    });
    routes.forEach((path, j) => {
      path.classList.toggle("active", state[6].includes(j));
      path.classList.toggle("bad", j === 1 && i < 3);
    });
    units.forEach((node, j) => {
      node.classList.toggle("hot", state[7].includes(j));
      node.classList.toggle("bad", state[8].includes(j));
    });
    one(".wall").classList.toggle("active", i === 2);
    if (!refresh && !reduce.matches && panel.animate) {
      for (const el of many(".event__count strong,.event h3,.event p"))
        el.animate(
          [
            { opacity: 0.35, translate: "0 12px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 300, easing: "ease-out" },
        );
    }
  }
  select(0, true);

  // Plot a tube around a parametric trefoil. Sort rings by depth to
  // preserve over/under crossings, then offset a few scan lines.
  const poster = one(".poster"),
    knot = one(".knot"),
    surface = knot.querySelector("canvas"),
    ctx = surface.getContext("2d");
  const { sin, cos, PI } = Math;
  function drawKnot(t) {
    const size = surface.width;
    if (!size) return;
    ctx.setTransform(size / 720, 0, 0, size / 720, 0, 0);
    ctx.clearRect(0, 0, 720, 720);
    const rings = [];
    const angle = t * 1.1 - 0.77;
    for (let i = 0; i < 244; i++) {
      const u = (i * PI) / 122;
      const x = sin(u) + 2 * sin(2 * u),
        y = cos(u) - 2 * cos(2 * u) + 0.45,
        z = -sin(3 * u);
      const dx = cos(u) + 4 * cos(2 * u),
        dy = -sin(u) + 4 * sin(2 * u),
        dz = -3 * cos(3 * u);
      const a = Math.atan2(dy, dx) + angle;
      const r = 74 + 11 * sin(u * 6 + 7 * t);
      rings.push({
        x: 360 + 82 * (x * cos(angle) - y * sin(angle)),
        y: 360 + 82 * (x * sin(angle) + y * cos(angle)),
        z,
        a,
        r,
        b: (r * Math.abs(dz)) / Math.hypot(dx, dy, dz) + 0.2,
      });
    }
    ctx.strokeStyle = "#103beb";
    ctx.fillStyle = "#f7f4eb";
    ctx.lineWidth = 2.2;
    for (const r of rings.sort((a, b) => a.z - b.z)) {
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.b, r.r, r.a, 0, 2 * PI);
      ctx.fill();
      ctx.stroke();
    }
    const scan = 0.18 + t * 0.64;
    knot.style.setProperty("--scan", scan * 100 + "%");
    if (!reduce.matches) {
      for (const [dy, offset, band] of [
        [0, 21, 9],
        [16, -16, 4],
        [-12, -8, 2],
      ]) {
        const y = (scan + dy / 720) * size;
        ctx.drawImage(
          surface,
          0,
          y,
          size,
          (band * size) / 720,
          offset,
          (y * 720) / size,
          720,
          band,
        );
      }
    }
  }
  let lastT = -1,
    queued = false;
  function tick() {
    queued = false;
    const a = poster.getBoundingClientRect(),
      b = replay.getBoundingClientRect();
    const t = reduce.matches
      ? 0.45
      : clamp((innerHeight - a.top) / (innerHeight + a.height));
    if (a.bottom >= 0 && a.top <= innerHeight && t !== lastT) {
      drawKnot(t);
      lastT = t;
    }
    const live = b.top < innerHeight && b.bottom > 0;
    panel.classList.toggle("live", live);
    if (!reduce.matches && live && range() > 0)
      select(Math.round(clamp(-b.top / range()) * 4));
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(tick);
    }
  }
  const resize = new ResizeObserver(() => {
    surface.width = surface.height = Math.min(
      1800,
      Math.round(knot.clientWidth * Math.min(2, devicePixelRatio)),
    );
    lastT = -1;
    queue();
  });
  resize.observe(knot);
  resize.observe(panel);
  const glitch = new IntersectionObserver(
    (events) => {
      for (const e of events)
        e.target.classList.toggle("glitch-on", e.isIntersecting);
    },
    { rootMargin: "-18% 0px -18% 0px" },
  );
  glitch.observe(poster);
  glitch.observe(one(".signal__text"));
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  reduce.addEventListener("change", () => {
    lastT = -1;
    queue();
  });
  queue();

  const methods = many(".methods button");
  function method(i) {
    methods.forEach((btn, n) => {
      btn.nextElementSibling.hidden = n !== i;
      btn.setAttribute("aria-expanded", n === i);
      btn.nextElementSibling.id = "method-" + n;
      btn.setAttribute("aria-controls", "method-" + n);
    });
  }
  methods.forEach((btn, i) => (btn.onclick = () => method(i)));
  method(0);

  const field = one(".playfield"),
    ink = "#0b0908",
    cream = "#f9f5e9",
    yellow = "#ffea00";
  const tools = [
    [
      "SwiftUI",
      "原生界面与动效",
      "Native UI and motion",
      0.23,
      0.235,
      -0.18,
      0.47,
      "pill",
    ],
    [
      "React",
      "交互原型与组件",
      "Interactive prototypes and components",
      0.75,
      0.24,
      0.24,
      0.36,
      "atom",
    ],
    [
      "TypeScript",
      "前端类型与状态管理",
      "Front-end types and state management",
      0.44,
      0.5,
      0.19,
      0.29,
      "ts",
    ],
    [
      "Node.js",
      "服务端与自动化",
      "Back-end services and automation",
      0.79,
      0.705,
      -0.22,
      0.4,
      "hex",
    ],
    [
      "Python",
      "模型调用与数据处理",
      "Calling models and processing data",
      0.224,
      0.772,
      0.13,
      0.415,
      "py",
    ],
    [
      "FastAPI",
      "连接客户端与 AI 服务",
      "Connecting client apps to AI services",
      0.529,
      0.837,
      -0.15,
      0.34,
      "api",
    ],
  ];
  const shapes = {
    pill:
      '<rect x="4" y="38" width="292" height="123" rx="61" fill="' +
      ink +
      '" stroke="' +
      cream +
      '" stroke-width="7"/><text x="150" y="126" fill="' +
      cream +
      '" font-size="78" letter-spacing="-4">SwiftUI</text>',
    atom:
      '<circle cx="150" cy="100" r="94" fill="' +
      cream +
      '" stroke="' +
      ink +
      '" stroke-width="5"/><g stroke="' +
      ink +
      '" stroke-width="7" fill="none">' +
      [0, 60, 120]
        .map(
          (a) =>
            '<ellipse cx="150" cy="100" rx="78" ry="29" transform="rotate(' +
            a +
            ' 150 100)"/>',
        )
        .join("") +
      '</g><circle cx="150" cy="100" r="15" fill="' +
      ink +
      '"/>',
    ts:
      '<rect x="55" y="5" width="190" height="190" rx="22" fill="' +
      ink +
      '" stroke="' +
      cream +
      '" stroke-width="6"/><text x="165" y="169" fill="' +
      yellow +
      '" font-size="112" letter-spacing="-6">TS</text>',
    hex:
      '<path d="M48 52L150 5 252 52V148L150 195 48 148Z" fill="' +
      ink +
      '" stroke="' +
      cream +
      '" stroke-width="6"/><text x="150" y="113" fill="' +
      cream +
      '" font-size="54" letter-spacing="-3">node</text><text x="150" y="151" fill="' +
      yellow +
      '" font-size="29">JS</text>',
    py:
      '<rect x="12" y="36" width="276" height="127" rx="10" fill="' +
      cream +
      '" stroke="' +
      ink +
      '" stroke-width="6"/><text x="150" y="122" font-size="67" letter-spacing="-4">Python</text><path d="M31 144H269" stroke="' +
      ink +
      '" stroke-width="6"/>',
    api:
      '<path d="M5 100L44 41H289L253 159H5Z" stroke="' +
      ink +
      '" fill="' +
      yellow +
      '" stroke-width="7"/><text x="147" y="120" font-size="57" letter-spacing="-3">FastAPI</text>',
  };
  let W,
    H,
    frame = 0,
    prev = 0,
    selected = 0,
    layer = 2;
  function describe(i) {
    selected = i;
    one(".tool-caption strong").textContent = tools[i][0];
    one(".tool-caption span").textContent = tools[i][1 + lang()];
  }
  const items = tools.map(([name, cn, en, x, y, angle, width, shape], i) => {
    const el = document.createElement("button");
    el.className = "badge";
    el.type = "button";
    el.setAttribute("aria-label", name);
    el.innerHTML =
      '<svg viewBox="0 0 300 200" aria-hidden="true" text-anchor="middle" font-family="Space,sans-serif" font-weight="600">' +
      shapes[shape] +
      "</svg>";
    field.append(el);
    const o = { el, x, y, vx: 0, vy: 0, angle, width };
    el.onclick = () => describe(i);
    el.onpointerdown = (e) => {
      if (e.button !== 0 || o.grab) return;
      el.setPointerCapture(e.pointerId);
      o.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      el.style.zIndex = ++layer;
      o.vx = o.vy = 0;
      describe(i);
    };
    el.onpointermove = (e) => {
      const g = o.grab;
      if (!g || e.pointerId !== g.id) return;
      const dt = Math.max(8, e.timeStamp - g.at),
        dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      o.x += dx;
      o.y += dy;
      o.vx = clamp(dx / dt, -2.3, 2.3);
      o.vy = clamp(dy / dt, -2.3, 2.3);
      g.x = e.clientX;
      g.y = e.clientY;
      g.at = e.timeStamp;
      position(o);
    };
    el.onlostpointercapture = (e) => {
      if (!o.grab) return;
      if (reduce.matches || e.timeStamp - o.grab.at > 90) o.vx = o.vy = 0;
      o.grab = null;
      animate();
    };
    el.onkeydown = (e) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      describe(i);
      o.vx = o.vy = 0;
      o.x += 16 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
      o.y += 16 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
      position(o);
    };
    return o;
  });
  function position(o) {
    if (o.x < o.r || o.x > W - o.r) o.vx *= -0.58;
    if (o.y < o.b || o.y > H - o.b) o.vy *= -0.58;
    o.x = clamp(o.x, o.r, W - o.r);
    o.y = clamp(o.y, o.b, H - o.b);
    o.el.style.transform =
      "translate3d(" +
      o.x +
      "px," +
      o.y +
      "px,0) translate(-50%,-50%) rotate(" +
      (o.angle + clamp(o.vx * 0.13, -0.29, 0.29)) +
      "rad)";
  }
  function glide(t) {
    const dt = prev ? clamp(t - prev, 1, 32) : 16;
    prev = t;
    frame = 0;
    for (const o of items) {
      if (o.grab) continue;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vx *= Math.exp(-dt / 180);
      o.vy *= Math.exp(-dt / 180);
      if (Math.hypot(o.vx, o.vy) < 0.009) o.vx = o.vy = 0;
      else animate();
      position(o);
    }
  }
  function animate() {
    if (!frame) frame = requestAnimationFrame(glide);
  }
  function reset() {
    W = field.clientWidth;
    H = field.clientHeight;
    items.forEach((o, i) => {
      const size = Math.min(o.width * W, o.width * 1.88 * H);
      o.el.style.width = size + "px";
      o.r = size * [0.5, 0.34, 0.34, 0.36, 0.47, 0.48][i];
      o.b = size * [0.26, 0.34, 0.34, 0.34, 0.26, 0.25][i];
      o.el.style.zIndex = 1;
      o.vx = o.vy = 0;
      o.x = tools[i][3] * W;
      o.y = tools[i][4] * H;
      position(o);
    });
    describe(0);
  }
  const arrival = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      arrival.disconnect();
      if (reduce.matches || !field.animate) return;
      items.forEach(({ el }, i) => {
        const fx = el.animate(
          [
            {
              translate: (i % 2 ? 55 : -55) + "px 56px",
              rotate: (i % 2 ? 18 : -20) + "deg",
              opacity: 0,
            },
            { translate: "0 -7px", rotate: "2deg", opacity: 1, offset: 0.76 },
            { translate: "0 0", rotate: "0deg", opacity: 1 },
          ],
          {
            duration: 550,
            delay: i * 64,
            fill: "backwards",
            easing: "cubic-bezier(.2,.6,.25,1)",
          },
        );
        el.addEventListener("pointerdown", () => fx.cancel(), { once: true });
      });
    },
    { threshold: 0.06 },
  );
  arrival.observe(field);
  one(".reset").onclick = reset;
  new ResizeObserver(reset).observe(field);
  reset();
  many(".language").forEach((btn) =>
    btn.addEventListener("click", () => {
      describe(selected);
      select(current, true);
    }),
  );
})();
