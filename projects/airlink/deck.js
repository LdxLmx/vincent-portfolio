const all = (s) => [...document.querySelectorAll(s)],
  deck = $("#deck"),
  layers = all(".layer"),
  chart = $("#chart"),
  map = $("#radar");
const portrait = matchMedia("(max-aspect-ratio:1/1)");
const stations = all("#stations>g"),
  names = ["Codex", "Antigravity", "Gemini", "OpenCode", "WorkBuddy"];
const title = ["Take off", "Airspace", "Chat", "Direct link", "Review", "Delivery"];
const args = new URLSearchParams(location.search),
  embedded = parent !== window;
let previous = -1;
let en = args.get("lang") === "en",
  page = -1,
  pos = 0,
  goal = 0,
  raf = 0,
  last = 0,
  theme = "black",
  settle,
  travel,
  launchTimer;
const tr = (zh, eng) => (en ? eng : zh),
  T = (s) => s.split("|")[+en] ?? s,
  clamp = (x) => Math.max(0, Math.min(1, x)),
  mix = (a, b, x) => a + (b - a) * x;
const button = (text, fn, box) => {
  const el = document.createElement("button");
  el.textContent = text;
  el.onclick = fn;
  box.append(el);
  return el;
};
const nav = title.map((n, i) => {
  let b = button("0" + (i + 1), () => go(i), $("nav"));
  b.title = n;
  return b;
});
function exit() {
  if (embedded) parent.postMessage("airlink-close", "*");
  else location.href = "../../index.html" + (en ? "?lang=en" : "") + "#catalog";
}
$("#exit").onclick = exit;
$("#prev").onclick = () => go(page - 1);
$("#next").onclick = () => (page === 5 ? exit() : go(page + 1));
all("[data-go]").forEach((b) => (b.onclick = () => go(+b.dataset.go)));
$("#palette").onclick = () => {
  theme = theme === "black" ? "yellow" : "black";
  colors();
};
$("#launch").onclick = () => {
  if (body.dataset.flying === "true") return;
  body.dataset.flying = "true";
  cancelAnimationFrame(introFrame);
  setFold(100);
  go(1);
  clearTimeout(launchTimer);
  launchTimer = setTimeout(() => (body.dataset.flying = "false"), 1600);
};
function colors() {
  body.dataset.theme = page === 0 ? theme : page === 2 || page === 5 ? "yellow" : "black";
  deck.dataset.tone = page === 4 ? "light" : "";
  $("#palette").style.display = page === 0 ? "flex" : "none";
}
function pageText() {
  $("#num").textContent = " / 0" + (page + 1);
  $("#next").textContent = page === 5 ? "Work ↗" : tr("下屏 ↓", "Next ↓");
  $("#prev").disabled = page === 0;
  $("#status span").textContent = title[page].toUpperCase();
  $("footer label").style.visibility = page ? "hidden" : "visible";
  $("#lang").textContent = tr("◎ EN", "◎ 中");
  $("#palette span").textContent = tr("切换配色", "Palette");
  $("label span").textContent = tr("折叠", "Fold");
  $(".intro p").textContent = tr("五个站点，一次一条消息。", "Five stations. One message at a time.");
  $("#launch span").textContent = tr("发起试飞", "Launch");
}
function go(n) {
  clearTimeout(settle);
  n = Math.max(0, Math.min(5, n));
  travel = null;
  if (document.activeElement.matches("input")) document.activeElement.blur();
  scrollTo({ top: n * deck.offsetHeight, behavior: "instant" });
  goal = n;
  travel = reduced.matches
    ? null
    : { from: pos, start: performance.now(), ms: Math.min(1450, 480 + 480 * Math.abs(pos - n)) };
  wake();
}
function scroll() {
  if (!deck.offsetHeight) return;
  const target = Math.max(0, Math.min(5, scrollY / deck.offsetHeight));
  if (Math.abs(goal - target) > 0.002) travel = null;
  goal = target;
  clearTimeout(settle);
  if (Math.abs(goal - Math.round(goal)) > 0.001) settle = setTimeout(() => go(Math.round(goal)), 220);
  wake();
}
let wheelTime = 0,
  wind = 0;
addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const l = e.target.closest("#log");
    if (
      l &&
      ((e.deltaY < 0 && l.scrollTop > 1) ||
        (e.deltaY > 0 && l.scrollTop + l.clientHeight < l.scrollHeight - 1))
    )
      return;
    e.preventDefault();
    const t = performance.now();
    if (t - wheelTime > 180 || Math.sign(e.deltaY) !== Math.sign(wind)) wind = 0;
    wheelTime = t;
    if (travel && Math.sign(e.deltaY) === Math.sign(goal - pos)) return;
    wind += e.deltaY * (e.deltaMode ? 38 : 1);
    if (Math.abs(wind) >= 60) {
      go(Math.round(goal) + Math.sign(wind));
      wind = 0;
    }
  },
  { passive: false },
);
addEventListener("scroll", scroll, { passive: true });
addEventListener("resize", () => {
  if (page >= 0 && deck.offsetHeight) go(page);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    exit();
    return;
  }
  if (e.target.matches("input,textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  const dir = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)
    ? 1
    : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)
      ? -1
      : 0;
  if (dir) {
    e.preventDefault();
    go(Math.round(goal) + dir);
  }
});
function change(n) {
  page = n;
  body.dataset.page = n;
  colors();
  pageText();
  nav.forEach((b, i) => b.setAttribute("aria-current", i === n));
  layers.forEach((l, i) => (l.inert = i !== n));
  chart.inert = n !== 1;
  map.style.visibility = n > 1 && n !== 2 ? "hidden" : "visible";
  if (n === 3) replayRelay();
  if (n === 2) log.scrollTop = log.scrollHeight;
  if (n === 1) resetRoute();
  if (n === 5 && !reduced.matches)
    $("#stamp").animate(
      [
        { opacity: 0, transform: "scale(2.5) rotate(-36deg)" },
        { opacity: 1, transform: "scale(.93) rotate(-16deg)" },
        { transform: "rotate(-18deg)" },
      ],
      { duration: 440, delay: 310, fill: "backwards" },
    );
}
const backdrop = all("#scene>g:not(#plane)");
function paint(p) {
  const n = Math.round(p);
  if (page !== n) change(n);
  layers.forEach((l, i) => {
    const d = i - p,
      v = 1 - ease((Math.abs(d) - 0.19) / 0.44);
    l.style.visibility = v ? "visible" : "hidden";
    l.style.opacity = v;
    if (!v) return;
    const x = i < 2 ? d * 32 : 0,
      y = i < 2 ? 0 : d * 48;
    l.style.transform = "translate(" + x + "vw," + y + "dvh) scale(" + (1 - 0.18 * Math.abs(d)) + ")";
  });
  chart.style.visibility = p >= 1.88 ? "hidden" : "visible";
  const q = ease(p),
    drop = ease(p - 1),
    curve = Math.sin(q * Math.PI);
  if (p < 1.9) {
    const mobile = portrait.matches;
    if (mobile) {
      chart.style.width =
        "min(" + mix(100, 96, q) + "vw," + mix(innerHeight < 700 ? 43 : 48, 46, q) + "dvh)";
      chart.style.right = mix(-3, 44.7, q) + "vw";
      chart.style.top = mix(innerHeight < 700 ? 51 : 54, 45, q) + "%";
    } else {
      chart.style.width = "";
      chart.style.right = "";
      chart.style.top = "";
    }
    chart.style.transform =
      "translate(" +
      (mobile ? q * 50 : 0) +
      "%," +
      (mobile ? -35 - q * 15 : 0) +
      "%) scale(" +
      (1 - 0.6 * drop) +
      ") rotate(" +
      drop * 22 +
      "deg)";
    chart.style.opacity = 1 - drop;
    backdrop.forEach((g) => {
      g.style.opacity = 1 - ease(p * 1.7);
      g.setAttribute("transform", "rotate(" + -42 * q + " 490 370)");
    });
    map.style.opacity = ease((p - 0.16) / 0.64);
    map.style.transform = "scale(" + (0.6 + 0.4 * q) + ") rotate(" + (1 - q) * 23 + "deg)";
    plane.setAttribute(
      "transform",
      "translate(" +
        (480 + 136 * curve) +
        " " +
        (370 - 83 * curve) +
        ") rotate(" +
        -138 * q +
        ") scale(" +
        (1 - 0.963 * Math.pow(q, 0.76)) +
        ") translate(-480 -370)",
    );
    plane.style.opacity = 1 - ease((p - 0.79) / 0.2);
  }
}
function wake() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
}
function tick(t) {
  raf = 0;
  if (!deck.offsetHeight) return;
  const dt = Math.min(50, t - last || 16);
  last = t;
  if (reduced.matches) pos = Math.round(goal);
  else if (travel) {
    const p = clamp((t - travel.start) / travel.ms);
    pos = mix(travel.from, goal, ease(p));
    if (p === 1) travel = null;
  } else if (Math.abs(goal - pos) < 0.001) pos = goal;
  else pos += (goal - pos) * (1 - Math.exp(-dt / 183));
  if (previous !== pos) {
    paint(pos);
    previous = pos;
  }
  let run = false;
  if (page === 1 && !reduced.matches && (!manual || notice !== 3)) {
    airTime += dt;
    traffic();
    run = true;
  }
  if (run || travel || pos !== (reduced.matches ? Math.round(goal) : goal)) wake();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
  } else wake();
});
reduced.addEventListener("change", () => {
  resetRoute();
  wake();
});
// Routes use the same cubic curves as the engraved chart, in both directions.
const svgEl = (tag, attrs) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (let k in attrs) el.setAttribute(k, attrs[k]);
  map.append(el);
  return el;
};
function dart() {
  let g = svgEl("g", { "pointer-events": "none" });
  g.innerHTML =
    '<path d="M-20 -14L24 0 -11 1Z" fill="#f8f6ee" stroke="#0b0908"/><path d="M-20 14L24 0 -11 0Z" fill="#ffea00" stroke="#0b0908"/><path d="M-11 0L-13 6 15 1Z" fill="#8c8311"/>';
  return g;
}
function along(g, path, t, size) {
  const len = path.getTotalLength(),
    d = clamp(t) * len,
    a = path.getPointAtLength(d),
    b = path.getPointAtLength(Math.min(len, d + 1)),
    c = path.getPointAtLength(Math.max(0, d - 1));
  g.setAttribute(
    "transform",
    "translate(" +
      a.x +
      " " +
      a.y +
      ") rotate(" +
      Math.atan2(b.y - c.y, b.x - c.x) / rad +
      ") scale(" +
      size +
      ")",
  );
}
let airTime = 0,
  origin = -1,
  manual = null,
  notice = -1;
const lines = all("#flight-corridors>g").map((g) => [g.children[1], g.children[2], dart()]);
const coords = [
  [480, 370],
  [178, 168],
  [782, 168],
  [178, 572],
  [782, 572],
];
const custom = svgEl("path", {
    "pointer-events": "none",
    fill: "none",
    stroke: "#ffea00",
    "stroke-width": 3,
    "stroke-dasharray": "7 5",
  }),
  jet = dart();
function resetRoute() {
  origin = -1;
  manual = null;
  notice = -1;
  custom.setAttribute("d", "");
  jet.style.display = "none";
  stations.forEach((g) => g.classList.remove("selected"));
  lines.forEach(([path, , g]) => along(g, path, 0.54, 0.94));
  $("#route").textContent = "Codex　⇄　04 " + tr("站点", "NODES");
  $("#signal").textContent = tr(
    "依次点选两个站点，发送消息并等待回执。",
    "Select two stations to send a message and watch the reply.",
  );
}
function select(i) {
  if (origin === -1 || manual) {
    resetRoute();
    wake();
    origin = i;
    stations[i].classList.add("selected");
    $("#route").textContent = names[i] + " → …";
    $("#signal").textContent = tr("选择接收消息的站点。", "Choose a destination.");
    return;
  }
  if (i === origin) {
    resetRoute();
    return;
  }
  stations[i].classList.add("selected");
  manual = { i, start: airTime };
  from = origin;
  to = i;
  demo();
  const [x, y] = coords[origin],
    [a, b] = coords[i],
    d = Math.hypot(a - x, b - y);
  custom.setAttribute(
    "d",
    "M" +
      x +
      " " +
      y +
      " Q" +
      ((x + a) / 2 + ((b - y) * 120) / d) +
      " " +
      ((y + b) / 2 - ((a - x) * 120) / d) +
      " " +
      a +
      " " +
      b,
  );
  $("#route").textContent = names[origin] + " → " + names[i];
  traffic();
  wake();
}
stations.forEach((g, i) => {
  g.setAttribute("role", "button");
  g.setAttribute("aria-label", names[i]);
  g.setAttribute("tabindex", "0");
  g.onclick = () => select(i);
  g.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      select(i);
    }
  };
});
map.setAttribute("role", "group");
function pulse(i) {
  if (reduced.matches) return;
  stations[i].querySelector("circle").animate(
    [
      { strokeWidth: 9, opacity: 1 },
      { strokeWidth: 1, opacity: 0.6 },
    ],
    { duration: 500 },
  );
}
function traffic() {
  lines.forEach(([out, back, g], i) => {
    g.style.opacity = manual ? 0 : 1;
    if (!manual) {
      const t = (airTime / 4100 + i * 0.31) % 1;
      along(g, t < 0.5 ? out : back, ease((t * 2) % 1), 0.72 + 0.35 * Math.abs(Math.sin(t * 2 * Math.PI)));
    }
  });
  if (!manual) return;
  const t = reduced.matches ? 3 : (airTime - manual.start) / 1100;
  const phase = t < 1 ? 0 : t < 1.34 ? 1 : t < 2.34 ? 2 : 3;
  if (phase !== notice) {
    notice = phase;
    $("#route").textContent =
      phase < 2 ? names[origin] + " → " + names[manual.i] : names[manual.i] + " → " + names[origin];
    $("#signal").textContent = (
      en
        ? ["Sending…", "Delivered", "Returning receipt…", "Receipt confirmed. Select another pair."]
        : ["消息发送中…", "已送达", "回执返航中…", "已收到回执。可重新点选两个站点。"]
    )[phase];
    if (phase === 1 || phase === 3) pulse(phase === 1 ? manual.i : origin);
  }
  jet.style.display = phase === 0 || phase === 2 ? "" : "none";
  along(jet, custom, phase === 0 ? ease(t) : 1 - ease(t - 1.34), phase === 0 ? 1.8 : -1.8);
}
let from = 0,
  to = 1,
  record,
  approved = false,
  timers = [],
  pending;
const log = $("#log"),
  text = $("#text"),
  recipient = $("#to");
const prompts = ["首页设计|Homepage", "手机适配|Mobile", "文案检查|Copy"];
const samples = [
  "给 AirLink 首页提一条排版建议。|Suggest a layout for AirLink.",
  "如何避免发送按钮被手机键盘挡住？|How can we keep Send above the keyboard?",
  "帮我精简「让所有智能体相互发送消息」。|Shorten “Let all agents send messages to each other.”",
];
const replies = [
  "主标题放左侧，纸飞机放右侧，首屏只保留一个试飞按钮。|Place the title left and the plane right, with one launch button.",
  "输入框随可视高度移动，只让聊天记录滚动。|Follow the visual viewport and scroll only the chat history.",
  "建议改为「点对点传信」。|Try “Direct messaging”.",
  "已收到本条消息。如需引用之前的内容，请把相关信息附在消息里。|Message received. Include any relevant earlier details in your message.",
];
function packet() {
  return {
    from: names[from],
    to: names[to],
    message: record.raw || T(samples[record.i]),
    reply: T(replies[record.i]),
    en,
  };
}
function replayRelay() {
  timers.forEach(clearTimeout);
  timers = [];
  const draw = (phase) => window.paintRelay?.({ ...packet(), phase });
  if (reduced.matches) return draw(2);
  draw(0);
  timers = [setTimeout(() => draw(1), 900), setTimeout(() => draw(2), 2000)];
}
window.replayRelay = replayRelay;
function render() {
  const data = packet();
  $("#sender").textContent = data.from;
  recipient.replaceChildren();
  names.forEach((name, i) => {
    if (i !== from) recipient.add(new Option(name, i, false, i === to));
  });
  log.replaceChildren();
  const bubble = (name, line, isMine) => {
    let m = document.createElement("div");
    m.className = "msg" + (isMine ? " me" : "");
    m.textContent = name + "　/　" + line;
    log.append(m);
  };
  bubble(data.from, data.message, true);
  bubble(data.to, pending ? tr("已送达…", "Delivered…") : data.reply, false);
  log.scrollTop = log.scrollHeight;
  all(".brief").forEach((b) => (b.textContent = data.message));
  $("#author").textContent = data.from + " → " + data.to;
  $("#ref").textContent = "01 / 01";
  $("#art").textContent = data.message;
  $("#item").textContent = data.to + " / " + tr("模拟回复", "Demo reply");
  $("#note").textContent =
    data.reply +
    "\n" +
    tr("仅发送当前消息，未附带聊天记录。", "Only this message was sent. No chat history attached.");
  $("#ticket h3").textContent =
    data.from.slice(0, 3).toUpperCase() + " → " + data.to.slice(0, 3).toUpperCase();
  $("#manifest").textContent = data.from + " → " + data.to;
  $("#stamp").textContent = approved ? "APPROVED" : "DEMO";
  if (page === 3) replayRelay();
}
function send(i, raw = "", instant = false) {
  clearTimeout(pending);
  approved = false;
  record = { i, raw };
  pending = null;
  if (!instant && !reduced.matches) {
    pending = setTimeout(() => {
      pending = null;
      render();
    }, 950);
  }
  render();
  if (pending) {
    const jet = document.createElement("div");
    jet.className = "missile";
    $(".window").append(jet);
    jet.animate(
      [
        { bottom: "9%", right: "6%", transform: "rotate(-135deg)" },
        { bottom: "58%", right: "72%", transform: "rotate(-150deg)" },
        { bottom: "80%", right: "8%", transform: "rotate(15deg)" },
      ],
      { duration: 930 },
    ).onfinish = () => jet.remove();
  }
}
function demo() {
  send(0, "", true);
}
recipient.onchange = () => {
  to = Number(recipient.value);
  demo();
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  const raw = text.value.trim();
  if (raw) {
    send(
      /手机|mobile/i.test(raw) ? 1 : /文案|copy/i.test(raw) ? 2 : /首页|homepage/i.test(raw) ? 0 : 3,
      raw,
    );
    text.value = "";
  }
};
function translate() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  all("[data-t]").forEach((el) => (el.textContent = T(el.dataset.t)));
  text.placeholder = tr("发送一条模拟消息", "Simulate a message");
  $("#prompts").replaceChildren();
  prompts.forEach((v, i) => button(T(v), () => send(i), $("#prompts")));
  pageText();
  resetRoute();
  render();
}
$("#approve").onclick = () => {
  approved = true;
  render();
  go(5);
};
$("#save").onclick = () => {
  const d = packet(),
    a = document.createElement("a");
  a.download = "AirLink-006.txt";
  a.href = URL.createObjectURL(
    new Blob([
      "AirLink / DEMO\n" +
        d.from +
        " → " +
        d.to +
        "\n" +
        d.message +
        "\n" +
        d.to +
        " → " +
        d.from +
        "\n" +
        d.reply,
    ]),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
$("#lang").onclick = () => {
  en = !en;
  translate();
};
$("#reset").onclick = () => {
  from = 0;
  to = 1;
  demo();
  theme = "black";
  pos = 0;
  previous = -1;
  go(0);
  paint(0);
};
history.scrollRestoration = "manual";
scrollTo(0, 0);
demo();
paint(0);
translate();
wake();
