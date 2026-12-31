// Reveal the actual homepage beneath the burning impression.
(() => {
  const root = document.documentElement;
  const overlay = document.querySelector(".boot");
  const main = document.querySelector("main");
  const mark = document.querySelector(".mark");
  const title = document.querySelector("#name");
  const original = [...title.childNodes];
  const label = title.textContent;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const skip = overlay.querySelector("button");

  let cancel, ready = false;
  const wallpaper = new Image();
  wallpaper.src = "assets/mountain-mist.webp";
  Promise.allSettled([
    document.fonts.ready, document.querySelector(".room").decode(), wallpaper.decode()
  ]).then(() => { ready = true; });

  function reveal() {
    title.replaceChildren(...[...label].map((char, i) => {
      const b = document.createElement("b");
      b.textContent = char;
      b.style.setProperty("--i", i);
      return b;
    }));
    root.classList.add("entering");
  }

  function unlock() {
    const restore = overlay.contains(document.activeElement) || document.activeElement === document.body && reduce.matches;
    clearTimeout(window.bootFallback);
    root.classList.remove("booting", "entering");
    main.inert = false;
    overlay.hidden = true;
    overlay.style.removeProperty("--ash-progress");
    title.replaceChildren(...original);
    if (restore) mark.focus({preventScroll:true});
    cancel = null;
  }

  function play(replay = true) {
    cancel?.();
    if (reduce.matches || !window.ashTransition) return unlock();
    // The renderer now owns the deadline, even after a slow script download.
    clearTimeout(window.bootFallback);
    root.classList.add("booting");
    main.inert = true;
    overlay.hidden = false;
    if (replay) skip.focus({preventScroll:true});
    cancel = window.ashTransition({host:overlay, ready:()=>ready, reveal, done:unlock});
  }

  skip.addEventListener("click", () => cancel?.());
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") cancel?.();
  });
  document.querySelector(".restart").addEventListener("click", e => {
    e.preventDefault();
    history.replaceState(history.state,"","#home");
    window.scrollTo({top:0,left:0,behavior:"instant"});
    mark.focus({preventScroll:true});
    play();
  });
  mark.addEventListener("click", e => {
    if (scrollY < 2) {
      e.preventDefault();
      play();
    }
  });
  if (root.classList.contains("booting")) play(false);
})();
