(() => {
  const one = (s) => document.querySelector(s);
  const english = () => document.documentElement.lang === "en";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tv = one("#television"),
    landscape = one("#landscape");
  function openGame() {
    const from = one(".cinema__screen").getBoundingClientRect();
    landscape.showModal();
    const to = landscape.getBoundingClientRect();
    if (!reduced.matches && landscape.animate)
      landscape.animate(
        [
          {
            transform:
              "translate(" +
              (from.left - to.left) +
              "px," +
              (from.top - to.top) +
              "px) scale(" +
              from.width / to.width +
              ")",
          },
          { transform: "none" },
        ],
        { duration: 520, easing: "cubic-bezier(.22,.7,.2,1)" },
      );
  }
  tv.onclick = one(".zoom-game").onclick = openGame;
  tv.onpointermove = (e) => {
    if (reduced.matches || e.pointerType !== "mouse") return;
    const r = tv.getBoundingClientRect();
    tv.style.setProperty("--cx", e.clientX - r.left + "px");
    tv.style.setProperty("--cy", e.clientY - r.top + "px");
  };
  landscape.onclick = () => landscape.close();

  // The loading sequence is reversible. Both ends of the bar use the same progress.
  const bar = one(".barbell"),
    gym = one("#train");
  const clamp = (t) => Math.max(0, Math.min(1, t));
  let frame = 0,
    replayStart = null;
  function paint(now) {
    frame = 0;
    const rect = bar.getBoundingClientRect();
    const view = innerHeight;
    // Start when the bar itself becomes visible, even on tall or stacked layouts.
    const barTop = rect.top - gym.getBoundingClientRect().top;
    const travel = Math.max(76, Math.min(view * 0.3, view - barTop));
    const scrollProgress = clamp((view - rect.top + 12) / travel);
    const progress = reduced.matches
      ? 1
      : replayStart === null
        ? scrollProgress
        : clamp((now - replayStart) / 1350);
    const plate = (pair, t) => {
      bar.style.setProperty("--slide" + pair, (1 - clamp(t)) ** 3 * 235 + "px");
      bar.style.setProperty("--loaded" + pair, clamp(t * 5));
    };
    plate(1, (progress - 0.1) / 0.57);
    plate(2, (progress - 0.38) / 0.62);
    if (replayStart !== null) {
      if (progress < 1) schedule();
      else replayStart = null;
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const replay = one(".load-again");
  replay.onclick = () => {
    replayStart = performance.now();
    schedule();
  };
  function syncMotion() {
    replay.style.display = reduced.matches ? "none" : "";
    schedule();
  }
  let watching = false;
  new IntersectionObserver(
    (entries) => {
      watching = entries[0].isIntersecting;
      if (watching) schedule();
    },
    { rootMargin: "15%" },
  ).observe(gym);
  addEventListener(
    "scroll",
    () => {
      if (watching) schedule();
    },
    { passive: true },
  );
  addEventListener("resize", schedule);
  reduced.addEventListener("change", syncMotion);
  syncMotion();

  const qr = one("#qr-modal");
  const status = qr.querySelector('[role="status"]');
  document.querySelectorAll("[data-channel]").forEach((button) => {
    button.onclick = () => {
      const wechat = button.dataset.channel === "wechat";
      one("#qr-title").textContent = wechat ? "WeChat / V" : "VenView";
      one("#qr-image").src = wechat
        ? "assets/qr-wechat.webp"
        : "assets/qr-xhs.webp";
      one("#qr-image").alt = wechat
        ? english()
          ? "WeChat QR code"
          : "微信二维码"
        : english()
          ? "Xiaohongshu QR code"
          : "小红书二维码";
      one("#wechat-note").hidden = !wechat;
      one("#xhs-note").hidden = wechat;
      status.textContent = "";
      qr.showModal();
    };
  });
  qr.onclick = (e) => {
    const r = qr.getBoundingClientRect();
    if (
      e.target === qr &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      qr.close();
  };
  one(".qr-close").onclick = () => qr.close();
  qr.onclose = () => (one("#qr-image").alt = "");
  let clearFeedback;
  async function copy(button) {
    const value = button.dataset.copy;
    const feedback = qr.open ? status : one("#copy-feedback");
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      const input = document.createElement("textarea");
      input.value = value;
      input.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      (qr.open ? qr : document.body).append(input);
      input.select();
      try {
        copied = document.execCommand("copy");
      } catch {}
      input.remove();
      button.focus({ preventScroll: true });
    }
    clearTimeout(clearFeedback);
    one("#copy-feedback").textContent = "";
    feedback.textContent =
      (copied
        ? english()
          ? "Copied · "
          : "已复制 · "
        : english()
          ? "Copy manually · "
          : "请手动复制 · ") + value;
    clearFeedback = setTimeout(
      () => (feedback.textContent = ""),
      copied ? 2200 : 7500,
    );
  }
  document
    .querySelectorAll("[data-copy]")
    .forEach((btn) => (btn.onclick = () => copy(btn)));
  document.querySelectorAll(".language").forEach((btn) =>
    btn.addEventListener("click", () => {
      one(".resume-link").href = english()
        ? "resume.html?lang=en"
        : "resume.html";
    }),
  );
  if (new URLSearchParams(location.search).get("lang") === "en")
    one(".language").click();
})();
