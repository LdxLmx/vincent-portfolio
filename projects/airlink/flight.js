const $ = (s) => document.querySelector(s),
  body = document.body,
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
const rad = Math.PI / 180;
for (let i = 0; i < 120; i++) {
  const major = i % 5 === 0;
  $("#ticks").insertAdjacentHTML(
    "beforeend",
    '<path opacity="' +
      (major ? 0.72 : 0.32) +
      '" transform="rotate(' +
      i * 3 +
      ' 490 370)" d="M490 76v' +
      (major ? 14 : 6) +
      '"/>',
  );
}
const panel = (color, detail = "") =>
  '<g clip-path="url(#cut)"><rect width="800" height="280" fill="var(--' +
  color +
  ')"/><rect width="800" height="280" opacity=".17" filter="url(#grain)"/>' +
  detail +
  "</g>";
$("#plane").innerHTML =
  panel(
    "wing",
    '<path d="M0 0H800L0 60Z" fill="#fff" opacity=".25"/><g fill="var(--print)" transform="translate(72 181) scale(1 -1) rotate(12)"><path d="M0 0h18l-22 57h-18zm27 0h18L23 57H5zm27 0h18L50 57H32z"/><text x="85" y="40" font-family="Space" font-size="35">AIRLINK</text></g>',
  ) +
  panel("inner", '<path d="M0 0H800L0 280Z" fill="url(#dots)" opacity=".58"/>') +
  panel("spine", '<path d="M0 0H800L0 105Z" opacity=".2"/>') +
  panel(
    "near",
    '<path d="M0 0H800L0 52Z" fill="#000" opacity=".12"/><path d="M0 98H516L0 280Z" fill="url(#dots)" opacity=".16"/><path d="M0 96H525" stroke="var(--print)" stroke-width="5"/>',
  );
const faces = [...$("#plane").children];
const mul = (v, s) => v.map((x) => x * s),
  add = (v, w) => v.map((x, i) => x + w[i]),
  dot = (v, w) => v.reduce((n, x, i) => n + x * w[i], 0),
  unit = (v) => mul(v, 1 / Math.hypot(...v)),
  cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
function turn(v, n, a) {
  return add(
    add(mul(v, Math.cos(a)), mul(cross(n, v), Math.sin(a))),
    mul(n, dot(n, v) * (1 - Math.cos(a))),
  );
}
const rays = [
  [-760, 153, 95],
  [-535, 283, -40],
  [-503, 490, -217],
  [-430, 340, 2],
  [-347, 601, 110],
];
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
function draw(f, bank = 0, offset = 0) {
  // Flatten the two wing hinges towards the central panel, then open the spine.
  const v = rays.map((r) => r.slice());
  for (let [a, b, c, part, t] of [
    [0, 1, 2, [0], 0],
    [4, 3, 2, [4], 0.08],
    [1, 2, 3, [0, 1], 0.42],
  ]) {
    const axis = unit(v[b]),
      n = unit(cross(v[a], axis)),
      m = unit(cross(axis, v[c]));
    const angle = Math.atan2(dot(axis, cross(n, m)), dot(n, m));
    for (let i of part) v[i] = turn(v[i], axis, angle * ease((1 - f - t) / 0.58));
  }
  const flat = ease(1 - f),
    roll = bank - flat * 0.12;
  const normal = unit(cross(v[1], v[2]));
  const axis = unit(cross(normal, [0, 0, -1]));
  const projected = v.map((r) => turn(turn(r, axis, Math.acos(-normal[2]) * flat), [0, 0, 1], roll));
  const scale = 1 - 0.39 * flat;
  const tip = [845 - 130 * flat, 70 + 80 * flat + offset];
  faces.forEach((g, i) => {
    const base = projected[i === 0 ? 1 : i],
      other = projected[i === 0 ? 0 : i + 1];
    const [x, y] = add(tip, mul(base, scale)),
      [a, b] = mul(base, -scale / 800),
      [c, d] = mul(add(other, mul(base, -1)), scale / 280);
    g.setAttribute("transform", "matrix(" + [a, b, c, d, x, y].join(" ") + ")");
  });
}
const plane = $("#plane"),
  fold = $("#fold");
function setFold(n) {
  fold.value = n;
  $("output").textContent = fold.value + "%";
  draw(n / 100);
}
let introFrame,
  begin = performance.now();
function intro(t) {
  const f = ease((t - begin) / 950);
  setFold(100 * f);
  if (f < 1) introFrame = requestAnimationFrame(intro);
}
if (reduced.matches) setFold(100);
else introFrame = requestAnimationFrame(intro);
fold.oninput = () => {
  cancelAnimationFrame(introFrame);
  setFold(+fold.value);
};
