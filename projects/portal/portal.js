(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    on = (t, f, o) => window.addEventListener(t, f, o),
    dialog = $("dialog"),
    stage = $("#doors");
  const projects = [
    ["Unfolded", "../unfolded/index.html", "#ffd7ae"],
    ["Experiments", "../experiments/index.html", "#d6ff47"],
    ["After Hours", "../after-hours/index.html", "#f6ab55"],
    ["The Long Way", "../the-long-way/index.html", "#ff9543"],
    ["Beyond the Frame", "../beyond-the-frame/index.html", "#7890ff"],
  ];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b)),
    smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
    mod = (n) => ((n % 5) + 5) % 5;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)"),
    main = $("main"),
    water = $("#water"),
    g = water.getContext("2d"),
    horizon = window.makeHorizon($("#sky"));
  const home = () => (/^#[1-5]$/.test(location.hash) ? Number(location.hash[1]) - 1 : 3);
  let W,
    H,
    dpr,
    small,
    position = home(),
    goal = position,
    focus = -1,
    frame = 0,
    last = 0,
    elapsed = 0,
    drag = null,
    hot = -1,
    pan = 0,
    pointer = 0,
    zoom = 0,
    leaving = false,
    arriving = false,
    lastWheel = -900,
    chime = null;
  const mirrors = [],
    doors = [],
    portals = [],
    icons = [];
  const scene = makeRooms(() => {
    mirrors[2] = undefined;
    wake();
  });
  const setFocus = (i) => {
    if (i === focus) return;
    focus = i;
    $("#name").textContent = projects[i][0];
    $("#enter").href = projects[i][1];
    $("#counter").textContent = "0" + (i + 1);
    $("#track i").style.transform = "translateX(" + 100 * i + "%)";
    doors.forEach((el, j) => {
      el.setAttribute("aria-label", (i === j ? "Enter " : "Select ") + projects[j][0]);
      el.setAttribute("aria-current", j === i);
      icons[j].setAttribute("aria-current", j === i);
    });
    if (!reduce.matches)
      $("#name").animate(
        [
          { opacity: 0, transform: "translateY(7px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 360 },
      );
  };
  function select(index) {
    if (leaving) return;
    const delta = mod(index - position + 2.5) - 2.5;
    goal = Math.round(position + delta);
    if (reduce.matches) position = goal;
    if (chime) chime.splash();
    wake();
  }
  function remember() {
    const hash = "#" + (focus + 1);
    if (location.hash !== hash)
      try {
        history.replaceState(null, "", hash);
      } catch {
        location.hash = hash;
      }
  }
  function enter(i) {
    if (leaving) return;
    if (dialog.open) dialog.close();
    if (reduce.matches) {
      setFocus(i);
      remember();
      location.assign(projects[i][1]);
      return;
    }
    select(i);
    leaving = true;
    main.classList.add("departing");
    wake();
  }
  function recover() {
    main.classList.remove("departing");
    leaving = false;
    arriving = false;
    zoom = reduce.matches ? 0 : 1;
    position = goal = home();
    last = 0;
    drag = null;
    wake();
    if (chime && !document.hidden) chime.ctx.resume();
  }
  projects.forEach(([title, url], i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.onclick = (e) => {
      if (e.detail === 0) {
        if (i === focus) enter(i);
        else select(i);
      }
    };
    el.onpointerenter = (e) => {
      if (e.pointerType === "mouse") {
        hot = i;
        wake();
      }
    };
    el.onpointerleave = () => {
      hot = -1;
      wake();
    };
    el.onfocus = () => {
      if (el.matches(":focus-visible")) select(i);
    };
    doors.push(el);
    stage.append(el);
    const a = document.createElement("a");
    a.href = url;
    a.innerHTML = "<span>0" + (i + 1) + "</span>" + title + '<svg><use href="#arrow"/></svg>';
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      enter(i);
    };
    $("nav").append(a);
    icons.push(a);
    const c = document.createElement("canvas");
    c.width = 510;
    c.height = 822;
    portals.push(c);
  });
  function resize() {
    W = innerWidth;
    H = innerHeight;
    small = W <= H;
    dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3600000 / (W * H)));
    water.width = W * dpr;
    water.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizon.resize(W, H, Math.min(dpr, 1.35));
    wake();
  }
  // Brass and dark enamel reveals are drawn into the same texture as the world,
  // so a lake reflection includes the lit threshold and the bevels.
  function doorway(i, now, active) {
    const stamp = portals[i],
      q = stamp.getContext("2d"),
      color = projects[i][2];
    if (mirrors[i] !== undefined && now - mirrors[i] < (active ? 1 / 30 : 1 / 10)) return stamp;
    const world = scene(i, now, active);
    mirrors[i] = now;
    q.clearRect(0, 0, 510, 822);
    function arch(m) {
      q.beginPath();
      q.moveTo(30 - m, 792 + m);
      q.lineTo(30 - m, 267);
      q.arc(255, 267, 225 + m, Math.PI, 2 * Math.PI);
      q.lineTo(480 + m, 792 + m);
      q.closePath();
    }
    const metal = q.createLinearGradient(0, 0, 510, 520);
    ["#292534", "#ac8867", "#fbebcb", "#73513f", "#110f1d", "#614a3e", "#ffc98d", "#251f2a"].forEach((s, j) =>
      metal.addColorStop(j / 7, s),
    );
    for (const [m, col] of [
      [27, metal],
      [24, "#0a101f"],
      [20, "#534349"],
      [18, "#1a1822"],
      [10, metal],
      [6, "#120f18"],
      [2, color],
    ]) {
      arch(m);
      q.fillStyle = col;
      q.fill();
    }
    q.save();
    arch(0);
    q.clip();
    q.drawImage(world, 30, 42, 450, 750);
    const edge = q.createLinearGradient(30, 0, 480, 0);
    [
      [0, "#0807167d"],
      [0.045, "#08071600"],
      [0.91, "#08071600"],
      [1, "#080716ad"],
    ].forEach(([n, c]) => edge.addColorStop(n, c));
    q.fillStyle = edge;
    q.fillRect(30, 42, 450, 750);
    q.restore();
    for (let k = 0; k < 37; k++) {
      const a = Math.PI + (Math.PI * k) / 36;
      q.fillStyle = k % 3 === 0 ? "#efca8b" : "#796556";
      q.save();
      q.translate(255, 267);
      q.rotate(a);
      q.fillRect(237, -0.9, k % 3 === 0 ? 7 : 3, 1.8);
      q.restore();
    }
    q.fillStyle = "#110e1b";
    q.fillRect(3, 793, 504, 25);
    for (const dy of [794, 801, 810]) {
      q.fillStyle = dy === 794 ? color : metal;
      q.fillRect(5, dy, 501, dy === 794 ? 4 : 2);
    }
    return stamp;
  }
  function glow(x, y, w, h, col, power) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const l = g.createRadialGradient(0, 0, 0.01, 0, 0, 1);
    l.addColorStop(0, col);
    l.addColorStop(1, col + "00");
    g.globalAlpha *= power;
    g.fillStyle = l;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function drawDoor({ i, x, y, h, w, fall, side, opacity }, time) {
    const image = doorway(i, time, fall < 0.5),
      col = projects[i][2],
      left = x - w / 2,
      top = y - h;
    g.save();
    g.globalAlpha = opacity;
    if (zoom < 0.5) {
      glow(x, y - h * 0.53, w * 0.93, h * 0.82, col, hot === i ? 0.31 : 0.18);
      glow(x, y, w * 1.21, w * 0.14, "#070b17", 0.95);
      glow(x, y, w * 0.83, h * 0.046, col, 0.58);
      // Compress the reflected arch with depth and refract it along wave crests.
      const rh = h * 0.87,
        step = Math.max(1.5, 2 / dpr),
        length = Math.min(rh, H - y);
      for (let v = 0; v < length; v += step) {
        const r = v / rh,
          offset =
            (Math.sin(v * 0.48 + time * 2) +
              Math.sin(v * 1.81 - time * 2.4) * 0.62 +
              Math.sin(v * 0.177 + time * 0.89)) *
            (0.75 + 13 * r);
        const light = Math.sin(v * 1.27 + time * 1.4 + i);
        g.globalAlpha = opacity * clamp((0.56 - 0.64 * r) * (0.79 + 0.21 * light));
        g.drawImage(
          image,
          0,
          Math.max(0, (1 - r) * 820 - (step / rh) * 820),
          510,
          (step / rh) * 820,
          left + offset - w * 0.08 * r,
          y + v,
          w * (1 + 0.16 * r),
          step + 0.65,
        );
      }
      g.globalAlpha = opacity;
      glow(x, y + w * 0.235, w * 0.76, w * 0.31, col, 0.095);
    }
    g.save();
    g.translate(x, y);
    g.transform(1, 0.068 * side, 0, 1, 0, 0);
    for (let k = 5; k > 0; k -= 2) {
      if (!side) break;
      g.drawImage(image, -w * 0.5 + side * w * 0.012 * k, -h, w, h);
      g.fillStyle = "#050410bd";
      g.beginPath();
      g.roundRect(-w * 0.5 + side * w * 0.012 * k, -h * 0.98, w, h * 0.98, [w * 0.5, w * 0.5, 0, 0]);
      g.fill();
    }
    g.drawImage(image, -w * 0.5, -h, w, h);
    g.restore();
    if (zoom < 0.6) {
      glow(x, y - 2, w * 0.6, h * 0.013, col, 0.56);
      for (let j = 0; j < 23; j++) {
        const up = (j * 0.487 + time * 0.044) % 1;
        const xx = x + (j % 2 ? 1 : -1) * w * (0.52 + 0.24 * Math.sin(j * 0.93 + time * 0.34));
        g.fillStyle = col;
        g.globalAlpha = opacity * Math.sin(up * Math.PI) * (0.42 + 0.3 * Math.cos(j * 31 + time));
        g.beginPath();
        g.arc(xx, y - up * h, Math.max(0.4, w * 0.0048), 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }
  function wake() {
    if (!frame && !document.hidden && !dialog.open && !arriving) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) * 0.001 || 0.016);
    last = now;
    if (!reduce.matches) elapsed += dt;
    if (!drag) position += (goal - position) * (reduce.matches ? 1 : 1 - Math.exp(-8.6 * dt));
    if (Math.abs(position - goal) < 0.0005 && !drag) position = goal;
    pan += (pointer - pan) * (reduce.matches ? 1 : 1 - Math.exp(-3 * dt));
    if (leaving && Math.abs(position - goal) < 0.09) zoom = clamp(zoom + dt / 1.04);
    else if (!leaving && zoom) zoom = clamp(zoom - dt / 0.86);
    setFocus(mod(Math.round(position)));
    const seek = Math.sin(position * 1.256) * 0.66 + pan * 0.32;
    horizon.draw(elapsed, seek);
    g.clearRect(0, 0, W, H);
    const baseH = Math.min(H * (small ? 0.428 : 0.457), W * (small ? 0.96 : 0.33));
    const center = W * 0.5 + (reduce.matches ? 0 : pan * -W * 0.009);
    const sequence = projects
      .map((_, i) => {
        const n = mod(i - position + 2.5) - 2.5,
          dist = Math.abs(n),
          side = clamp(n, -1, 1);
        const amp =
          1 - (small ? 0.32 : 0.275) * Math.min(1, dist * dist * 1.27) - (small ? 0.14 : 0.192) * clamp(dist - 1);
        let height = baseH * (amp + (hot === i && !drag && !leaving ? 0.017 : 0)),
          width = height * 0.62 * (1 - Math.abs(side) * 0.11);
        const space = small ? W * 0.53 : Math.min(W * 0.237, H * 0.403);
        const y = H * (small ? 0.71 : 0.716) - H * (small ? 0.032 : 0.041) * Math.min(dist, 2);
        const x = center + space * (n - side * 0.05 - (n - side) * 0.19);
        return {
          i,
          x,
          y,
          w: width,
          h: height,
          fall: dist,
          side,
          opacity: clamp((2.5 - dist) * 2.6) * (1 - 0.092 * dist),
        };
      })
      .sort((a, b) => b.fall - a.fall);
    const centerDoor = sequence[4];
    if (zoom) {
      const fly = zoom * zoom * zoom,
        scale = 1 + fly * (Math.max(W / centerDoor.w, H / centerDoor.h) * 1.86 - 1);
      const aimY = centerDoor.y - centerDoor.h * 0.54,
        settle = smooth(zoom * 2);
      g.save();
      g.translate(centerDoor.x + (W * 0.5 - centerDoor.x) * settle, aimY + (H * 0.5 - aimY) * settle);
      g.scale(scale, scale);
      g.translate(-centerDoor.x, -aimY);
    }
    sequence.forEach((obj, n) => {
      const { i, x, y, w, h } = obj;
      if (x + w * 0.65 > 0 && x - w * 0.65 < W) drawDoor(obj, elapsed);
      const el = doors[i];
      el.style.transform = "translate(" + (x - w * 0.5) + "px," + (y - h) + "px)";
      el.style.width = w + "px";
      el.style.height = h + "px";
      el.style.zIndex = n;
    });
    if (zoom) g.restore();
    const fade = 1 - smooth(zoom / 0.39);
    if (zoom || !leaving) {
      document.querySelectorAll(".bar,#mast").forEach((el) => (el.style.opacity = fade));
      $("#blind").style.opacity = smooth((zoom - 0.8) / 0.2);
    }
    if (zoom >= 1) {
      remember();
      arriving = true;
      location.assign(projects[focus][1]);
      return;
    }
    if (!reduce.matches || Math.abs(position - goal) > 0.001 || leaving) wake();
  }
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || leaving) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      start: position,
      prior: e.clientX,
      at: e.timeStamp,
      speed: 0,
      i: doors.indexOf(e.target),
    };
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (!drag) {
      if (!reduce.matches) pointer = clamp((e.clientX / W) * 2 - 1, -1, 1);
      return;
    }
    const unit = small ? W * 0.54 : Math.min(W * 0.24, H * 0.41);
    drag.speed = (drag.prior - e.clientX) / Math.max(12, e.timeStamp - drag.at) / unit;
    drag.prior = e.clientX;
    drag.at = e.timeStamp;
    position = drag.start + (drag.x - e.clientX) / unit;
    wake();
  };
  stage.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    const hold = drag;
    drag = null;
    if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 8 && hold.i !== -1) {
      if (hold.i === focus) enter(focus);
      else select(hold.i);
    } else select(Math.round(position + (e.timeStamp - hold.at < 95 ? clamp(hold.speed * 112, -1, 1) : 0)));
  };
  stage.onpointercancel = () => {
    drag = null;
    select(Math.round(position));
  };
  $("#prev").onclick = () => select(goal - 1);
  $("#next").onclick = () => select(goal + 1);
  $("#home").onclick = () => select(3);
  $("#enter").onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    enter(focus);
  };
  $("#index").onclick = () => {
    dialog.showModal();
    cancelAnimationFrame(frame);
    frame = 0;
    chime?.ctx.suspend();
  };
  $("#index").disabled = false;
  $("#close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (chime) chime.ctx.resume();
    wake();
  };
  on("keydown", (e) => {
    if (dialog.open || leaving || e.metaKey || e.ctrlKey || e.altKey) return;
    if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) select(goal - 1);
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) select(goal + 1);
    if (/^[1-5]$/.test(e.key)) select(+e.key - 1);
    if (e.key === "Enter" && !e.target.closest("button,a")) enter(focus);
    if (e.code === "KeyI") $("#index").click();
  });
  on(
    "wheel",
    (e) => {
      if (dialog.open || leaving || e.ctrlKey || drag) return;
      const n = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(n) < 6 || performance.now() - lastWheel < 570) return;
      lastWheel = performance.now();
      select(goal + Math.sign(n));
    },
    { passive: true },
  );
  function lake() {
    const ctx = new AudioContext(),
      air = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
      a = air.getChannelData(0);
    for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1;
    function wash(freq, gain, speed) {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain(),
        pulse = ctx.createOscillator(),
        depth = ctx.createGain();
      src.buffer = air;
      src.loop = true;
      filter.frequency.value = freq;
      level.gain.value = gain;
      pulse.frequency.value = speed;
      depth.gain.value = gain * 0.73;
      pulse.connect(depth).connect(level.gain);
      src.connect(filter).connect(level).connect(ctx.destination);
      pulse.start();
      src.start();
    }
    wash(326, 0.13, 0.12);
    wash(1400, 0.025, 0.19);
    return {
      ctx,
      splash() {
        const src = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          level = ctx.createGain(),
          now = ctx.currentTime;
        filter.type = "bandpass";
        filter.Q.value = 0.75;
        filter.frequency.setValueAtTime(210, now);
        filter.frequency.exponentialRampToValueAtTime(1700, now + 0.25);
        filter.frequency.exponentialRampToValueAtTime(260, now + 0.78);
        level.gain.setValueAtTime(0, now);
        level.gain.linearRampToValueAtTime(0.14, now + 0.25);
        level.gain.linearRampToValueAtTime(0, now + 0.79);
        src.buffer = air;
        src.connect(filter).connect(level).connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.8);
      },
    };
  }
  $("#sound").onclick = () => {
    if (!window.AudioContext) return;
    if (!chime) {
      chime = lake();
      chime.ctx.resume();
      chime.splash();
    } else {
      chime.ctx.close();
      chime = null;
    }
    $("#sound").setAttribute("aria-pressed", !!chime);
    $("#soundText").textContent = chime ? "Sound on" : "Sound off";
  };
  on("resize", resize);
  on("pageshow", (e) => {
    if (e.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward") recover();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      chime?.ctx.suspend();
    } else if (!dialog.open) {
      chime?.ctx.resume();
      last = 0;
      wake();
    }
  });
  reduce.addEventListener("change", wake);
  resize();
})();
