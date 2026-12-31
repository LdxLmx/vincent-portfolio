(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const STATIONS = [
    { id: "codex",       name: "Codex",       short: "CDX", metric: "38%",    ratio: 0.38, tone: "ok" },
    { id: "antigravity", name: "Antigravity", short: "AGY", metric: "80%",    ratio: 0.80, tone: "warn" },
    { id: "gemini",      name: "Gemini",      short: "GMN", metric: "99%",    ratio: 0.99, tone: "crit" },
    { id: "workbuddy",   name: "WorkBuddy",   short: "WKB", metric: "493",    ratio: 0.62, tone: "ok" },
    { id: "opencode",    name: "OpenCode",    short: "OPC", metric: "≈$0.22", ratio: 0.24, tone: "ok" }
  ];

  const TONE_COLOR = {
    ok: "#34d399",
    warn: "#ffea00",
    crit: "#f87171"
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function resolveStationIndex(input, fallbackIdx) {
    if (typeof input === "number" && Number.isInteger(input) && input >= 0 && input < STATIONS.length) {
      return input;
    }
    if (input === undefined || input === null) return fallbackIdx;
    const raw = String(input).trim().toLowerCase();
    if (!raw) return fallbackIdx;
    for (let i = 0; i < STATIONS.length; i++) {
      const s = STATIONS[i];
      if (raw === s.id || raw === s.name.toLowerCase() || raw === s.short.toLowerCase()) {
        return i;
      }
    }
    for (let i = 0; i < STATIONS.length; i++) {
      const s = STATIONS[i];
      if (raw.includes(s.id) || raw.includes(s.name.toLowerCase()) || raw.includes(s.short.toLowerCase())) {
        return i;
      }
    }
    return fallbackIdx;
  }

  function createBrandIcon(id) {
    const icon = svgEl("svg", {
      viewBox: "0 0 24 24",
      class: "hud-brand-icon",
      "aria-hidden": "true",
      fill: "none"
    });

    if (id === "codex") {
      // Interlocking 6-petal rosette mark
      for (let i = 0; i < 6; i++) {
        const g = svgEl("g", { transform: "rotate(" + i * 60 + " 12 12)" });
        g.append(svgEl("path", {
          d: "M12 4.2 C15.2 4.2 16.7 6.8 15.1 9.5 L12.8 13.4 C11.9 14.9 9.7 14.9 8.8 13.4 C7.7 11.4 8.2 8.7 9.9 7.2",
          stroke: "#f8f6ee",
          "stroke-width": "1.6",
          "stroke-linecap": "round"
        }));
        icon.append(g);
      }
      return icon;
    }

    if (id === "antigravity") {
      // Sleek arched delta "A" emblem
      icon.append(svgEl("path", {
        d: "M4.5 19.2 C7.8 11.5 9.6 4.8 12 4.8 C14.4 4.8 16.2 11.5 19.5 19.2 L16.2 19.2 C14.6 15.1 13.6 12.6 12 12.6 C10.4 12.6 9.4 15.1 7.8 19.2 Z",
        fill: "#f8f6ee"
      }));
      icon.append(svgEl("circle", { cx: "12", cy: "17.4", r: "1.6", fill: "#ffea00" }));
      return icon;
    }

    if (id === "gemini") {
      // 4-point concave sparkle star
      icon.append(svgEl("path", {
        d: "M12 2.4 C12.9 7.8 16.2 11.1 21.6 12 C16.2 12.9 12.9 16.2 12 21.6 C11.1 16.2 7.8 12.9 2.4 12 C7.8 11.1 11.1 7.8 12 2.4 Z",
        fill: "#f8f6ee"
      }));
      return icon;
    }

    if (id === "workbuddy") {
      // Geometric friendly buddy bot mark
      icon.append(svgEl("rect", {
        x: "4.5", y: "6.5", width: "15", height: "12", rx: "4.5",
        stroke: "#f8f6ee", "stroke-width": "1.9"
      }));
      icon.append(svgEl("line", {
        x1: "12", y1: "3.2", x2: "12", y2: "6.5",
        stroke: "#f8f6ee", "stroke-width": "1.9", "stroke-linecap": "round"
      }));
      icon.append(svgEl("circle", { cx: "9.2", cy: "12.5", r: "1.5", fill: "#f8f6ee" }));
      icon.append(svgEl("circle", { cx: "14.8", cy: "12.5", r: "1.5", fill: "#34d399" }));
      return icon;
    }

    // opencode: nested crisp terminal frame + prompt chevron
    icon.append(svgEl("rect", {
      x: "4.2", y: "4.2", width: "15.6", height: "15.6", rx: "3.5",
      stroke: "#f8f6ee", "stroke-width": "1.9"
    }));
    icon.append(svgEl("rect", {
      x: "8.2", y: "8.2", width: "7.6", height: "7.6", rx: "1.2",
      fill: "#f8f6ee", "fill-opacity": "0.22"
    }));
    icon.append(svgEl("path", {
      d: "M9.5 14.5 H14.5",
      stroke: "#f8f6ee", "stroke-width": "2", "stroke-linecap": "round"
    }));
    return icon;
  }

  function createQuotaRing(ratio, tone) {
    const r = 17;
    const c = 2 * Math.PI * r;
    const stroke = TONE_COLOR[tone] || "#34d399";
    const svg = svgEl("svg", {
      viewBox: "0 0 40 40",
      class: "hud-ring-svg",
      "aria-hidden": "true"
    });
    svg.append(svgEl("circle", {
      cx: "20", cy: "20", r: String(r),
      fill: "none",
      stroke: "rgba(248,246,238,0.14)",
      "stroke-width": "2.6"
    }));
    svg.append(svgEl("circle", {
      cx: "20", cy: "20", r: String(r),
      fill: "none",
      stroke,
      "stroke-width": "2.8",
      "stroke-linecap": "round",
      "stroke-dasharray": c.toFixed(2),
      "stroke-dashoffset": (c * (1 - Math.max(0.04, Math.min(1, ratio)))).toFixed(2),
      transform: "rotate(-90 20 20)"
    }));
    return svg;
  }

  function buildPaperPlaneGroup(scale) {
    const g = svgEl("g", { transform: "scale(" + scale + ")" });
    g.append(svgEl("polygon", {
      points: "12,0 -9,-7.5 -4,0",
      fill: "#f8f6ee",
      stroke: "#0b0908",
      "stroke-width": "0.6"
    }));
    g.append(svgEl("polygon", {
      points: "12,0 -4,0 -9,7.5",
      fill: "#ffea00",
      stroke: "#0b0908",
      "stroke-width": "0.6"
    }));
    g.append(svgEl("line", {
      x1: "12", y1: "0", x2: "-4", y2: "0",
      stroke: "#0b0908", "stroke-width": "0.9"
    }));
    return g;
  }

  function buildFlightLane(fromIdx, toIdx, phase) {
    const wrap = el("div", "hud-lane");
    wrap.setAttribute("aria-hidden", "true");

    // ViewBox closely matches rendered desktop lane (~96x330) so paper plane & ripples stay true-scale
    const svg = svgEl("svg", {
      viewBox: "0 0 96 330",
      preserveAspectRatio: "xMaxYMid meet",
      class: "hud-lane-svg"
    });

    const yFrom = fromIdx * 66 + 33;
    const yTo = toIdx * 66 + 33;
    const dist = Math.abs(toIdx - fromIdx);
    const bulge = 46 + (dist - 1) * 9;
    const cpX = Math.max(10, 88 - bulge);

    const outPathD = "M 88 " + yFrom + " C " + cpX + " " + yFrom + " " + cpX + " " + yTo + " 88 " + yTo;
    const retPathD = "M 88 " + yTo + " C " + cpX + " " + yTo + " " + cpX + " " + yFrom + " 88 " + yFrom;

    // Static soft anchor dots ONLY for the 2 selected stations
    const fromColor = "#ffea00";
    const toColor = "#34d399";

    const reducedMotion = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Outbound soft glow track
    svg.append(svgEl("path", {
      d: outPathD,
      fill: "none",
      stroke: phase === 2 ? toColor : fromColor,
      "stroke-opacity": phase === 0 ? "0.14" : "0.20",
      "stroke-width": "6",
      "stroke-linecap": "round"
    }));

    // Main active route path
    const activeD = phase === 2 ? retPathD : outPathD;
    const pathEl = svgEl("path", {
      d: activeD,
      fill: "none",
      stroke: phase === 2 ? toColor : fromColor,
      "stroke-width": "2.2",
      "stroke-dasharray": "6 5",
      "stroke-linecap": "round",
      class: phase > 0 && !reducedMotion ? "hud-arc-dash" : ""
    });
    svg.append(pathEl);

    // Subtle secondary echo for phase 2 showing the completed outbound track
    if (phase === 2) {
      svg.append(svgEl("path", {
        d: outPathD,
        fill: "none",
        stroke: fromColor,
        "stroke-opacity": "0.28",
        "stroke-width": "1.2",
        "stroke-dasharray": "3 5"
      }));
    }

    // Endpoints ONLY on the selected pair
    svg.append(svgEl("circle", { cx: "88", cy: String(yFrom), r: "4", fill: fromColor }));
    svg.append(svgEl("circle", { cx: "88", cy: String(yTo), r: "4", fill: toColor }));

    // Arrival/Receipt ripple
    if (!reducedMotion && (phase === 1 || phase === 2)) {
      const rippleY = phase === 1 ? yTo : yFrom;
      const rippleColor = phase === 1 ? toColor : fromColor;
      svg.append(svgEl("circle", {
        cx: "88",
        cy: String(rippleY),
        r: "5.5",
        fill: "none",
        stroke: rippleColor,
        "stroke-width": "1.8",
        class: "hud-ripple"
      }));
    }

    // Paper-plane glyph strictly for the selected route
    const planeWrapper = svgEl("g", {});
    const innerPlane = buildPaperPlaneGroup(1.0);
    planeWrapper.append(innerPlane);

    if (phase === 0) {
      // Poised at sender edge waiting to depart
      const angle = yTo >= yFrom ? 145 : -145;
      planeWrapper.setAttribute("transform", "translate(76 " + yFrom + ") rotate(" + angle + ")");
      if (!reducedMotion) {
        planeWrapper.setAttribute("class", "hud-ready-pulse");
      }
    } else if (!reducedMotion) {
      const anim = svgEl("animateMotion", {
        dur: "1.7s",
        repeatCount: "indefinite",
        rotate: "auto",
        calcMode: "spline",
        keyTimes: "0;1",
        keySplines: "0.4 0 0.2 1",
        path: activeD
      });
      planeWrapper.append(anim);
    } else {
      // Static midpoint under prefers-reduced-motion
      const midY = (yFrom + yTo) / 2;
      const midX = 88 * 0.25 + cpX * 0.75;
      const angle = phase === 1 ? (yTo >= yFrom ? 90 : -90) : (yTo >= yFrom ? -90 : 90);
      planeWrapper.setAttribute("transform", "translate(" + midX.toFixed(1) + " " + midY.toFixed(1) + ") rotate(" + angle + ")");
    }

    svg.append(planeWrapper);
    wrap.append(svg);
    return wrap;
  }

  window.paintRelay = function paintRelay(opts) {
    const host = document.querySelector("article#ops") || document.getElementById("ops");
    if (!host) return;

    const cfg = opts && typeof opts === "object" ? opts : {};
    const en = Boolean(cfg.en);

    let phase = Number(cfg.phase);
    if (!Number.isFinite(phase)) phase = 0;
    phase = Math.max(0, Math.min(2, Math.trunc(phase)));

    const fromIdx = resolveStationIndex(cfg.from, 0);
    let toIdx = resolveStationIndex(cfg.to, 1);
    if (toIdx === fromIdx) {
      toIdx = (fromIdx + 1) % STATIONS.length;
    }

    const fromSt = STATIONS[fromIdx];
    const toSt = STATIONS[toIdx];

    const messageText = (cfg.message !== undefined && cfg.message !== null && String(cfg.message).trim() !== "")
      ? String(cfg.message)
      : (en
          ? "Review the updated AirLink layout and confirm the status."
          : "请确认 AirLink 第 04 屏右侧 HUD 的排版和状态。");

    const hasReply = phase === 2 && cfg.reply !== undefined && cfg.reply !== null && String(cfg.reply).trim() !== "";
    const replyDisplay = phase === 2
      ? (hasReply ? String(cfg.reply) : (en ? "Received and confirmed." : "已收到并确认完成。"))
      : (phase === 1
          ? (en ? "Delivered — waiting for reply…" : "消息已送达，等待对方回执…")
          : (en ? "Queued at sender — waiting for idle turn…" : "排队中，等待目标会话空闲后送达…"));

    const phaseLabels = en
      ? ["Queued", "Delivered", "Replied"]
      : ["排队中", "已送达", "已回复"];

    const stepLabels = en
      ? ["01 Queued", "02 Delivered", "03 Replied"]
      : ["01 排队", "02 送达", "03 已回复"];

    // Root stage inside article#ops (never mutates article#ops itself)
    const stage = el("div", "hud-stage");
    stage.setAttribute("data-phase", String(phase));
    stage.setAttribute("data-from", fromSt.id);
    stage.setAttribute("data-to", toSt.id);

    // ===== Left Column =====
    const infoCol = el("div", "hud-col-info");

    const eyebrow = el("div", "hud-eyebrow");
    eyebrow.append(el("span", "hud-eyebrow-sq"));
    eyebrow.append(document.createTextNode("04  /  DIRECT LINK"));
    infoCol.append(eyebrow);

    const title = el("h2", "hud-title");
    title.append(document.createTextNode("DIRECT LINK"));
    title.append(el("span", "hud-title-dot", "."));
    infoCol.append(title);

    infoCol.append(el(
      "p",
      "hud-subtitle",
      en
        ? "One direct paper-plane message between two chosen agents."
        : "一次发送，一位收件人。"
    ));

    const policy = el("div", "hud-policy");
    policy.append(el("span", "hud-policy-dot"));
    policy.append(el(
      "span",
      "",
      en
        ? "Single message only · Prior history is not auto-synced"
        : "仅传本条消息 · 历史对话不自动同步"
    ));
    infoCol.append(policy);

    // Relay Card
    const card = el("div", "hud-relay-card");

    const head = el("div", "hud-card-head");
    const pair = el("div", "hud-route-pair");
    pair.append(el("span", "", fromSt.name));
    pair.append(el("span", "hud-route-arrow", phase === 2 ? "⇄" : "→"));
    pair.append(el("span", "", toSt.name));
    head.append(pair);

    const pill = el("span", "hud-phase-pill");
    pill.setAttribute("data-phase", String(phase));
    pill.append(el("span", "hud-phase-dot"));
    pill.append(document.createTextNode(phaseLabels[phase]));
    head.append(pill);
    card.append(head);

    // Stepper
    const stepper = el("div", "hud-stepper");
    for (let i = 0; i < 3; i++) {
      const step = el("div", "hud-step", stepLabels[i]);
      if (i < phase) step.setAttribute("data-state", "done");
      else if (i === phase) step.setAttribute("data-state", phase === 2 ? "replied" : "current");
      else step.setAttribute("data-state", "todo");
      stepper.append(step);
    }
    card.append(stepper);

    // Outbound message block (textContent only — never innerHTML)
    const msgBlock = el("div", "hud-msg-block");
    const msgMeta = el("div", "hud-msg-meta");
    msgMeta.append(el("span", "", en ? "MESSAGE · FROM " + fromSt.short : "发出消息 · " + fromSt.short));
    msgMeta.append(el("span", "", "→ " + toSt.short));
    msgBlock.append(msgMeta);
    msgBlock.append(el("p", "hud-msg-text", messageText));
    card.append(msgBlock);

    // Receipt / Reply block (textContent only — never innerHTML)
    const replyBlock = el("div", "hud-msg-block is-reply");
    replyBlock.setAttribute("data-has-reply", phase === 2 ? "true" : "false");
    const replyMeta = el("div", "hud-msg-meta");
    replyMeta.append(el("span", "", en ? "RECEIPT · FROM " + toSt.short : "回执 · " + toSt.short));
    replyMeta.append(el("span", "", phase === 2 ? (en ? "CONFIRMED" : "已回传") : (en ? "PENDING" : "待回传")));
    replyBlock.append(replyMeta);
    replyBlock.append(el("p", "hud-msg-text", replyDisplay));
    card.append(replyBlock);

    infoCol.append(card);

    // Action row with Replay button
    const actions = el("div", "hud-actions");
    const replayBtn = el("button", "hud-replay", en ? "Replay ↻" : "重播传信 ↻");
    replayBtn.type = "button";
    replayBtn.addEventListener("click", function () {
      if (typeof window.replayRelay === "function") {
        window.replayRelay();
      }
    });
    actions.append(replayBtn);
    actions.append(el("span", "hud-action-meta", "MCP · send_message"));
    infoCol.append(actions);

    stage.append(infoCol);

    // ===== Right Column: Simulated Desktop Right Edge + Vertical HUD Dock =====
    const visualCol = el("div", "hud-col-visual");

    const desktop = el("div", "hud-desktop");
    desktop.setAttribute("aria-label", en ? "Simulated macOS right-edge Agent HUD" : "模拟桌面右边缘悬浮 Agent HUD");

    const menubar = el("div", "hud-menubar");
    const mbLeft = el("div", "hud-menubar-left");
    const dots = el("div", "hud-win-dots");
    dots.append(el("span"), el("span"), el("span"));
    mbLeft.append(dots);
    mbLeft.append(el("span", "", en ? "Desktop · Right Edge" : "桌面 · 右边缘"));
    const mbRight = el("div", "hud-menubar-right");
    mbRight.append(el("span", "hud-menubar-live"));
    mbRight.append(el("span", "", "HUD"));
    menubar.append(mbLeft, mbRight);
    desktop.append(menubar);

    const deskBody = el("div", "hud-desktop-body");

    // 5 aligned station names
    const namesCol = el("div", "hud-names");
    // 5 vertical dock rows
    const dock = el("div", "hud-dock");
    dock.setAttribute("role", "list");
    dock.setAttribute("aria-label", en ? "Agent HUD simulated quota dock" : "Agent HUD 模拟额度竖条");

    STATIONS.forEach(function (st, idx) {
      const role = idx === fromIdx ? "from" : (idx === toIdx ? "to" : "");
      const active = role !== "";

      // Name callout row
      const nameRow = el("div", "hud-name-row");
      nameRow.setAttribute("data-active", active ? "true" : "false");
      if (role) nameRow.setAttribute("data-role", role);

      const line = el("div", "hud-name-line");
      if (role === "from") {
        line.append(el("span", "hud-role-tag is-from", en ? "FROM" : "发"));
      } else if (role === "to") {
        line.append(el("span", "hud-role-tag is-to", en ? "TO" : "收"));
      }
      line.append(el("span", "hud-name-title", st.name));
      nameRow.append(line);
      nameRow.append(el("span", "hud-name-sub", st.short + " · " + st.metric));
      namesCol.append(nameRow);

      // Dock icon + ring + simulated metric row
      const dockRow = el("div", "hud-dock-row");
      dockRow.setAttribute("role", "listitem");
      dockRow.setAttribute("data-station", st.id);
      dockRow.setAttribute("data-active", active ? "true" : "false");
      if (role) dockRow.setAttribute("data-role", role);
      dockRow.title = st.name + " " + st.metric;

      const ringWrap = el("div", "hud-ring-wrap");
      ringWrap.append(createQuotaRing(st.ratio, st.tone));
      ringWrap.append(createBrandIcon(st.id));
      dockRow.append(ringWrap);

      const metric = el("span", "hud-metric", st.metric);
      metric.setAttribute("data-tone", st.tone);
      dockRow.append(metric);

      dock.append(dockRow);
    });

    deskBody.append(namesCol);
    deskBody.append(buildFlightLane(fromIdx, toIdx, phase));
    deskBody.append(dock);

    desktop.append(deskBody);
    visualCol.append(desktop);

    visualCol.append(el(
      "p",
      "hud-caption",
      en
        ? "✳ Rings show simulated quota/balance — not task progress."
        : "✳ 环形数字为模拟额度/余额，不是工作进度。"
    ));

    stage.append(visualCol);

    host.replaceChildren(stage);
  };
})();

