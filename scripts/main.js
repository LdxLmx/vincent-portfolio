const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const hero = $(".hero");
const stage = $(".hero__stage");
const scene = $(".hero__scene");
const pins = all(".pin");
const motion = matchMedia("(prefers-reduced-motion: reduce)");

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  timeStyle: "medium",
  hour12: false,
});
function showTime() {
  $("time").textContent = clock.format(new Date());
}
showTime();
setInterval(showTime, 1000);

const translations = all("[data-en]");
translations.forEach((el) => (el.dataset.zh = el.textContent));
const translatedAttributes = ["aria-label", "alt", "title"].flatMap((attr) =>
  all(`[data-en-${attr}]`).map((el) => ({
    el, attr, zh: el.getAttribute(attr), en: el.getAttribute(`data-en-${attr}`),
  })),
);
function changeLanguage() {
  const english = document.documentElement.lang !== "en";
  document.documentElement.lang = english ? "en" : "zh-CN";
  translations.forEach(
    (el) => (el.textContent = english ? el.dataset.en : el.dataset.zh),
  );
  translatedAttributes.forEach(({ el, attr, zh, en }) =>
    el.setAttribute(attr, english ? en : zh),
  );
  all(".language span").forEach(
    (el) => (el.textContent = english ? "中文" : "EN"),
  );
}
all(".language").forEach((button) =>
  button.addEventListener("click", changeLanguage),
);

const articles = all("article");
function selectDevice(index) {
  articles.forEach((article, i) => {
    const selected = i === index;
    article.classList.toggle("open", selected);
    article.querySelector("button").setAttribute("aria-expanded", selected);
    article.querySelector("div").inert = !selected;
  });
  all(".point").forEach((point, i) => {
    point.classList.toggle("active", i === index);
    point.setAttribute("aria-pressed", i === index);
  });
}
selectDevice(0);
all("[data-index]").forEach((control) =>
  control.addEventListener("click", (event) => {
    const index = Number(control.dataset.index);
    const heading = articles[index].querySelector("button");
    const collapse =
      control === heading && heading.getAttribute("aria-expanded") === "true";
    selectDevice(collapse ? -1 : index);
    if (control.matches(".pin,.point")) {
      event.preventDefault();
      heading.focus({ preventScroll: true });
      const setup = $("#setup");
      // Stay inside the equipment section even if a tall mobile layout
      // would scroll past its end when the selected row is centered.
      const section = $(".passage");
      const viewport = $(".film").clientHeight;
      const bottom = Math.max(0, setup.offsetHeight - viewport);
      scrollTo({ top: scrollY + section.getBoundingClientRect().top + bottom });
    }
  }),
);

const canvas = $(".hero canvas");
const ctx = canvas.getContext("2d");
let width, height;
function layout() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  const dpr = Math.min(
    devicePixelRatio,
    2,
    Math.sqrt(4400000 / (width * height)),
  );
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = scene.clientWidth,
    h = scene.clientHeight;
  const box = stage.getBoundingClientRect();
  const image = scene.getBoundingClientRect();
  pins.forEach((pin) => {
    const x = parseFloat(pin.style.getPropertyValue("--x")) / 100;
    const y = parseFloat(pin.style.getPropertyValue("--y")) / 100;
    pin.style.left =
      ((image.left - box.left) * width) / box.width + w * x + "px";
    pin.style.top =
      ((image.top - box.top) * height) / box.height + h * y + "px";
  });
  updateScroll();
}

let pending = false;
const setup = $("#setup");
const phase = (p, from, to) => {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
function updateScroll() {
  pending = false;
  const progress = motion.matches
    ? 0
    : Math.min(1, Math.max(0, scrollY / height));
  const eased = phase(progress, 0, 1);
  const expand = phase(progress, 0, 0.63);
  hero.style.setProperty("--shift", -eased * 24 + "%");
  hero.style.setProperty("--shrink", 1 - eased * 0.12);
  stage.style.setProperty("--zoom", 1 + eased * 0.25);
  hero.style.setProperty("--rise", -eased * height * 0.14 + "px");
  $(".intro").style.opacity = 1 - phase(progress, 0.18, 0.69);
  $(".hero__foot").style.opacity = 1 - phase(progress, 0, 0.13);
  $(".hero__foot").inert = progress > 0.13;
  stage.style.opacity = 1 - eased * 0.75;
  setup.style.setProperty("--gutter", (1 - expand) * 17 + "%");
  setup.style.setProperty("--bar-offset", (1 - expand) * 17 + "vw");
  setup.style.setProperty("--rule", phase(progress, 0.1, 0.68));
  setup.style.setProperty("--reveal", (1 - expand) * height * 0.06 + "px");
  setup.style.setProperty(
    "--expand",
    0.87 + 0.13 * phase(progress, 0.12, 0.84),
  );
}
addEventListener(
  "scroll",
  () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updateScroll);
    }
  },
  { passive: true },
);
const observer = new ResizeObserver(layout);
observer.observe(scene);
observer.observe(hero);
motion.addEventListener("change", layout);
layout();

// Only allocate frames while glowing fragments from pointer activity remain.
let flecks = [],
  frame,
  previous;
function scatter(event, count) {
  if (motion.matches || event.target.closest("header,.hero__foot")) return;
  const box = stage.getBoundingClientRect();
  const x = ((event.clientX - box.left) * width) / box.width;
  const y = ((event.clientY - box.top) * height) / box.height;
  const bounds = scene.getBoundingClientRect();
  if (event.clientY < bounds.top || event.clientX < bounds.left) return;
  for (let i = 0; i < count && flecks.length < 210; i++) {
    const angle = Math.random() * Math.PI * 2;
    const power = Math.random() * 52 + 10;
    flecks.push({
      x,
      y,
      dx: Math.cos(angle) * power,
      dy: Math.sin(angle) * power,
      life: 0,
      duration: 400 + Math.random() * 540,
      size: Math.random() * 2.4 + 0.6,
    });
  }
  if (!frame) {
    previous = performance.now();
    frame = requestAnimationFrame(draw);
  }
}
function draw(now) {
  ctx.clearRect(0, 0, width, height);
  flecks = motion.matches ? [] : flecks.filter((f) => f.life < 1);
  for (const f of flecks) {
    f.life = Math.min(1, f.life + Math.max(0, now - previous) / f.duration);
    const k = 1 - (1 - f.life) ** 3;
    ctx.globalAlpha = 1 - f.life;
    ctx.fillStyle = f.size > 2 ? "#ffdc00" : "#fff4bd";
    ctx.fillRect(f.x + f.dx * k, f.y + f.dy * k - 24 * f.life, f.size, f.size);
  }
  previous = now;
  frame = flecks.length ? requestAnimationFrame(draw) : null;
}
hero.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "touch") scatter(e, 3);
});
hero.addEventListener("pointerdown", (e) => scatter(e, 42));
