// One clock for the aperture and the hero. The original V is sliced into
// vertical strips, so the drawing and exit travel in the same direction.
(() => {
  const root = document.documentElement;
  const overlay = document.querySelector(".boot");
  const main = document.querySelector("main");
  const mark = document.querySelector(".mark");
  const title = document.querySelector("h1");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const strokes = [...overlay.querySelectorAll("rect")];
  const skip = overlay.querySelector("button");
  const ease = "cubic-bezier(.77,0,.2,1)";
  const wallpaper = new Image();
  wallpaper.src = "assets/mountain-mist.webp";
  const ready = Promise.allSettled([
    document.fonts.ready,
    document.querySelector(".room").decode(),
    wallpaper.decode(),
  ]);
  let generation = 0;
  const text = title.textContent;
  function restore() {
    title.textContent = text;
    root.classList.remove("entering");
  }
  function unlock() {
    clearTimeout(window.bootFallback);
    root.classList.remove("booting");
    main.inert = false;
    overlay.hidden = true;
    overlay.getAnimations({ subtree: true }).forEach((anim) => anim.cancel());
  }
  function stop() {
    generation++;
    unlock();
    restore();
  }
  function aperture(x, y) {
    return (
      "polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0," +
      "calc(50% - " +
      x +
      ") calc(50% - " +
      y +
      "),calc(50% - " +
      x +
      ") calc(50% + " +
      y +
      "),calc(50% + " +
      x +
      ") calc(50% + " +
      y +
      "),calc(50% + " +
      x +
      ") calc(50% - " +
      y +
      "),calc(50% - " +
      x +
      ") calc(50% - " +
      y +
      "))"
    );
  }
  async function play() {
    stop();
    if (reduce.matches || !overlay.animate) return;
    const id = generation;
    window.bootFallback = setTimeout(stop, 5500);
    main.inert = true;
    overlay.hidden = false;
    root.classList.add("booting");
    strokes.forEach((el, i) =>
      el.animate(
        [{ transform: "translateY(101%)" }, { transform: "translateY(0%)" }],
        { duration: 850, delay: i * 108, fill: "both", easing: ease },
      ),
    );
    await Promise.all([wait(1600), Promise.race([ready, wait(2850)])]);
    if (id !== generation) return;
    strokes.forEach((el, i) =>
      el.animate(
        [{ transform: "translateY(0%)" }, { transform: "translateY(-102%)" }],
        {
          duration: 645,
          delay: i * 58,
          fill: "forwards",
          easing: "cubic-bezier(.64,0,.92,.5)",
        },
      ),
    );
    skip.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 450,
      delay: 450,
      fill: "forwards",
    });
    await wait(650);
    if (id !== generation) return;
    title.replaceChildren(
      ...[...text].map((char, i) => {
        const b = document.createElement("b");
        b.textContent = char;
        b.style.setProperty("--i", i);
        return b;
      }),
    );
    root.classList.add("entering");
    const curtain = overlay.querySelector(".boot__curtain");
    curtain.animate(
      [
        { clipPath: aperture("0%", "0px"), offset: 0, easing: ease },
        {
          clipPath: aperture("47%", "2px"),
          offset: 0.34,
          easing: "cubic-bezier(.7,0,.12,1)",
        },
        { clipPath: aperture("49%", "48%"), offset: 0.85, easing: "ease-out" },
        { clipPath: aperture("51%", "51%") },
      ],
      { duration: 1120, fill: "both" },
    );
    await wait(1140);
    if (id !== generation) return;
    unlock();
    await wait(680);
    if (id === generation) restore();
  }
  skip.addEventListener("click", stop);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("booting")) stop();
  });
  reduce.addEventListener("change", stop);
  window.addEventListener("pagehide", stop);
  document.querySelector(".restart").addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState(history.state, "", "#home");
    window.scrollTo({top: 0, left: 0, behavior: "instant"});
    mark.focus({preventScroll: true});
    play().catch(stop);
  });
  mark.addEventListener("click", (e) => {
    if (scrollY < 2) {
      e.preventDefault();
      play().catch(stop);
    }
  });
  if (root.classList.contains("booting")) play().catch(stop);
})();
