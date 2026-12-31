(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const stage = $("#stage"),
    sections = all("main>section"),
    canvas = $("#paper"),
    handle = $("#handle"),
    fold = $("#typefield"),
    menu = $("#index");
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x)),
    mix = (x, y, p) => x + (y - x) * p;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const names = ["Cover", "About me", "Print room", "Contact"];
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  function updateClock() {
    $("time").textContent = clock.format(new Date());
  }
  updateClock();
  setInterval(updateClock, 1000);
  const grain = $("#noise").getContext("2d"),
    noise = grain.createImageData(190, 190);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data.fill(Math.random() * 255, i, i + 3);
    noise.data[i + 3] = 255;
  }
  grain.putImageData(noise, 0, 0);
  document.documentElement.style.setProperty("--grain", "url(" + grain.canvas.toDataURL() + ")");
  const shape = paperModel(canvas);
  const shadow = document.createElement("div");
  shadow.id = "shadow";
  $("#cover").append(shadow);
  const words = all(".headline");
  for (const word of words) {
    const letters = [...word.textContent];
    word.textContent = "";
    word.setAttribute("aria-label", letters.join(""));
    for (const l of letters) {
      const s = document.createElement("span");
      s.textContent = l === " " ? " " : l;
      word.append(s);
    }
  }
  const gallery = window.mountGallery($(".print-room"));
  gallery.setActive(false);
  let galleryProgress = -1,
    width,
    height,
    mobile,
    unit,
    px,
    py,
    radius,
    p = 0,
    goal = 0,
    current = -1,
    last = 0,
    raf = 0,
    angle = 0.18,
    velocity = 0,
    drag = null,
    tilt = 0,
    targetTilt = 0,
    lean = 0,
    leanGoal = 0,
    variable = 0.5,
    bend = 0.5,
    settle = 0,
    loading = 0;
  const ticks = names.map((name, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", name);
    b.onclick = () => go(i);
    $(".folio").append(b);
    const link = document.createElement("button");
    link.innerHTML = "<small>0" + (i + 1) + "</small>" + name;
    link.onclick = () => {
      menu.close();
      go(i);
    };
    $("nav").append(link);
    return b;
  });
  let lowerEdge, lastStop = 0;
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    mobile = width / height <= 0.8;
    unit = ($("#track").offsetHeight - height) / 3;
    shape.resize(width, height);
    lowerEdge = mobile ? height * 0.695 : height - $("footer").offsetHeight - height * 0.026;
    radius = mobile ? Math.min(width * 0.268, height * 0.129) : Math.min(width * 0.155, height * 0.21);
    px = width * (mobile ? 0.5 : 0.569);
    py = height * (mobile ? 0.49 : 0.57);
    const diameter = radius * 3;
    Object.assign(handle.style, {
      left: px - diameter / 2 + "px",
      top: py - diameter / 2 + "px",
      width: diameter + "px",
      height: diameter + "px",
    });
    Object.assign(shadow.style, {
      left: px + "px",
      top: py + radius * 1.46 + "px",
      width: diameter * 0.87 + "px",
      height: diameter * 0.15 + "px",
    });
    const mx = width - parseFloat(getComputedStyle(sections[0]).paddingLeft) * 2;
    words.forEach((word, i) => {
      const h = [
        mobile ? Math.min(0.202 * height, 0.38 * width) : height * 0.335,
        height * (mobile ? 0.225 : 0.364),
        height * (mobile ? 0.21 : 0.44),
      ][i];
      word.style.fontSize = h + "px";
      word.style.transform = "scaleX(" + mx / (word.offsetWidth + 0.03 * h) + ")";
    });
    goal = clamp(scrollY / unit, 0, 3);
    wake();
  }
  function go(index) {
    if ($(".print-room .is-open")) return;
    clearTimeout(settle);
    const dest = clamp(index, 0, 3);
    scrollTo({ top: unit * dest, behavior: still.matches ? "instant" : "smooth" });
  }
  all("[data-to]").forEach((b) => (b.onclick = () => go(+b.dataset.to)));
  $("#more").onclick = () => go(current === 3 ? 0 : current + 1);
  $("#menu").onclick = () => {
    gallery.setActive(false);
    menu.showModal();
    $("#menu").setAttribute("aria-expanded", "true");
    if (!still.matches)
      menu.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], {
        duration: 470,
        easing: "cubic-bezier(.22,.75,.14,1)",
      });
  };
  $("#close").onclick = () => menu.close();
  menu.onclose = () => {
    gallery.setActive(current === 2);
    $("#menu").setAttribute("aria-expanded", "false");
    wake();
  };
  const card = $("#business");
  card.onclick = () => card.setAttribute("aria-pressed", card.getAttribute("aria-pressed") !== "true");
  $("#copy").onclick = async () => {
    const mail = $(".contact-links a").href.slice(7);
    try {
      await navigator.clipboard.writeText(mail);
      $("#copy").textContent = "Copied ✓";
      setTimeout(() => ($("#copy").innerHTML = "Copy email <span>⧉</span>"), 1800);
    } catch {
      $("#copy").textContent = mail;
      const range = document.createRange();
      range.selectNodeContents($("#copy"));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
  };
  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(render);
  }
  addEventListener("resize", resize);
  addEventListener(
    "scroll",
    () => {
      goal = clamp(scrollY / unit, 0, 3);
      wake();
      clearTimeout(settle);
      const nearest = Math.round(goal);
      if (Math.abs(goal - nearest) <= 0.004) lastStop = nearest;
      else settle = setTimeout(() => {
        const delta = goal - lastStop;
        go(Math.abs(delta) > 0.19 && nearest === lastStop ? lastStop + Math.sign(delta) : nearest);
      }, 320);
    },
    { passive: true },
  );
  const wire = $("#wire");
  wire.onclick = () => {
    const on = wire.getAttribute("aria-pressed") !== "true";
    wire.setAttribute("aria-pressed", String(on));
    wire.textContent = on ? "◆ Solid" : "◇ Wireframe";
    shape.setWire(on);
    wake();
  };
  let wheelAt = 0;
  addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || menu.open || $(".print-room .is-open"))
        return;
      if (e.deltaMode === 0 && Math.abs(e.deltaY) < 75 && !still.matches) {
        if (wheelAt && performance.now() - wheelAt < 680) e.preventDefault();
        return;
      }
      e.preventDefault();
      const t = performance.now();
      if (!wheelAt || t - wheelAt > 630) {
        wheelAt = t;
        go(Math.round(goal) + Math.sign(e.deltaY));
      }
    },
    { passive: false },
  );
  document.addEventListener("visibilitychange", () => {
    gallery.setActive(!menu.open && !document.hidden && current === 2);
    wake();
  });
  still.addEventListener("change", wake);
  addEventListener("keydown", (e) => {
    if (menu.open || $(".print-room .is-open") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyD" && !e.repeat && current === 0) wire.click();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const d = e.key === "ArrowLeft" ? -1 : 1;
      if (current === 0) {
        angle += d * 0.18;
        wake();
      }
      if (current === 1) {
        variable = clamp(variable + d * 0.09);
        wake();
      }
    } else if (["PageUp", "PageDown", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      go(e.key === "Home" ? 0 : e.key === "End" ? 3 : current + (/Up/.test(e.key) ? -1 : 1));
    }
  });
  handle.onpointerdown = (e) => {
    handle.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
    velocity = 0;
  };
  handle.onlostpointercapture = () => {
    drag = null;
    targetTilt = 0;
    wake();
  };
  handle.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag[0];
    velocity = clamp((dx / radius) * 0.42, -0.23, 0.23);
    angle += dx / radius;
    targetTilt = clamp((e.clientY - drag[1]) / radius, -1, 1);
    drag[0] = e.clientX;
    wake();
  };
  $("#twist").onclick = () => {
    if (still.matches) angle += 0.6;
    else velocity = 0.22;
    wake();
  };
  fold.onpointermove = (e) => {
    variable = clamp(e.clientX / width);
    wake();
  };
  fold.onpointerdown = (e) => {
    fold.setPointerCapture(e.pointerId);
    fold.onpointermove(e);
  };
  addEventListener("pointermove", (e) => {
    if (!drag && current === 0 && e.pointerType === "mouse" && !still.matches) {
      leanGoal = e.clientX / width - 0.5;
      targetTilt = (e.clientY / height - 0.5) * 0.36;
      wake();
    }
  });
  function chapter(n) {
    current = n;
    ticks.forEach((b, i) => b.setAttribute("aria-current", String(i === n)));
    $("#count").textContent = "0" + (n + 1) + " / 04";
    $("#more span").textContent = ["Scroll to unfold", "Print room", "Get in touch", "Back to top"][n];
    $("#more b").textContent = n === 3 ? "↑" : "↓";
    stage.dataset.ink = n === 2 ? "white" : "black";
    stage.dataset.bg = n === 1 ? "red" : "";
    sections.forEach((s, i) => (s.inert = i !== n));
    handle.inert = n !== 0;
    handle.style.pointerEvents = n === 0 ? "auto" : "none";
    gallery.setActive(n === 2 && !document.hidden);
  }
  function render(time) {
    raf = 0;
    const dt = clamp(time - last, 1, 40);
    last = time;
    const instant = still.matches;
    const target = instant ? Math.round(goal) : goal;
    p = instant || Math.abs(target - p) < 0.0005 ? target : mix(p, target, 1 - Math.exp(-dt / 84));
    const n = Math.round(p);
    if (n !== current) chapter(n);
    const enter = instant ? 1 : clamp((time - loading) / 890);
    const q = ease(p),
      open = ease((p - 0.16) / 0.68);
    const second = ease(p - 1),
      end = ease(p - 2);
    sections.forEach((s, i) => (s.style.visibility = Math.abs(p - i) < 1 ? "visible" : "hidden"));
    stage.style.background = p < 0.8 ? "var(--paper)" : p < 1.99 ? "var(--red)" : "var(--ink)";
    sections[0].style.transform = "translateY(" + -18 * q + "%)";
    sections[1].style.clipPath = "inset(" + (1 - ease((p - 0.3) / 0.38)) * 100 + "% 0 0)";
    sections[1].style.transform = "translateY(" + -second * 24 + "%)";
    sections[2].style.clipPath = "inset(0 " + (1 - second) * 100 + "% 0 0)";
    sections[3].style.clipPath = "inset(" + (1 - end) * 100 + "% 0 0)";
    if (p > 1 && p < 3 && galleryProgress !== second) {
      galleryProgress = second;
      gallery.setProgress(second);
    }
    [...words[0].children].forEach((s, i) => {
      const shift = 1 - ease((enter - i * 0.04) / 0.65);
      s.style.transform = "translateY(" + (shift * -123 - q * (i % 2 ? 88 : 34)) + "%)";
      s.style.opacity = 1 - shift;
    });
    bend = instant ? variable : mix(bend, variable, 1 - Math.exp(-dt / 95));
    if (p > 0 && p < 2) {
      fold.setAttribute("aria-valuenow", Math.round(bend * 100));
      [...words[1].children].forEach((s, i) => {
        const dist = bend * 6 - i,
          stretch = Math.exp(-dist * dist * 0.7);
        s.style.transform = "scaleY(" + (0.61 + 0.42 * stretch) + ") skewX(" + dist * stretch * 3.2 + "deg)";
      });
    }
    card.style.translate = "0 " + (1 - end) * 160 + "%";
    canvas.style.visibility = p < 1 ? "visible" : "hidden";
    if (p < 1) {
      if (!drag && !instant) {
        angle += ((velocity + 0.00135) * dt) / 16;
        velocity *= Math.exp(-dt / 275);
      }
      lean = instant ? 0 : mix(lean, leanGoal, 1 - Math.exp(-dt / 165));
      tilt = instant ? targetTilt : mix(tilt, targetTilt, 1 - Math.exp(-dt / 115));
      handle.setAttribute("aria-valuenow", Math.floor((((angle / rad) % 360) + 360) % 360));
      canvas.style.opacity = 1 - ease((p - 0.7) / 0.29);
      shadow.style.opacity = 1 - q;
      const zoom = mix(radius, Math.max(width / 4.1, height / 2.78), open);
      shape.draw(
        mix(px, width * 0.5, q),
        mix(py, height * 0.5, q) + (1 - ease(enter)) * height * 0.68,
        zoom,
        angle + q * 1.65,
        0.55 + tilt + 0.23 * Math.sin(angle * 1.3),
        -0.32 + lean * 0.46 + 0.9 * (1 - ease(enter)),
        open,
        lowerEdge + (1 - ease(enter)) * height * 0.68,
      );
    }
    if (
      !menu.open &&
      (p !== target || enter < 1 || (n === 0 && !instant) || Math.abs(bend - variable) > 0.001)
    )
      wake();
  }
  const rad = Math.PI / 180;
  resize();
  document.fonts.ready.then(() => {
    resize();
    loading = performance.now();
    wake();
  });
})();
