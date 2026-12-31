// Miniature renderers for the gallery. Reuse the original meshes and paths;
// update only the worlds that are visible through a doorway.
window.makeRooms = function (invalidate) {
  const surface = (w, h = w) => {
    const b = document.createElement("canvas");
    b.width = w;
    b.height = h;
    return b;
  };
  const rooms = Array.from({ length: 5 }, () => surface(450, 750)),
    stamps = rooms.map(() => -1);
  const sheet = surface(396),
    ring = paperModel(sheet);
  ring.resize(396, 396);
  const silver = surface(416),
    knot = makeKnot(silver);
  knot.resize(416, 1);
  const studio = new Image();
  studio.onload = () => {
    stamps[2] = -1;
    invalidate();
  };
  studio.src = "../after-hours/assets/holiday-room.png";
  const desert = makeLandscape(620, 1);
  const circle = (g, x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  function wash(g, ...cols) {
    const fill = g.createLinearGradient(0, 0, 0, 750);
    cols.forEach((v, i) => fill.addColorStop(i / (cols.length - 1), v));
    g.fillStyle = fill;
    g.fillRect(0, 0, 450, 750);
  }
  function shade(g, x, y, r) {
    g.save();
    g.translate(x, y);
    g.scale(1, 0.11);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    shadow.addColorStop(0, "#17142793");
    shadow.addColorStop(1, "#0c0b1400");
    circle(g, 0, 0, r, shadow);
    g.restore();
  }
  function sphere(g, x, y, r, colors) {
    const gloss = g.createRadialGradient(x - r * 0.4, y - r * 0.55, r * 0.01, x, y, r);
    colors.forEach((v, j) => gloss.addColorStop(j / (colors.length - 1), v));
    circle(g, x, y, r, gloss);
  }
  function render(i, t, active) {
    if (Math.abs(stamps[i] - t) < (active ? 1 / 30 : 1 / 10)) return rooms[i];
    stamps[i] = t;
    const g = rooms[i].getContext("2d"),
      { sin, cos, PI } = Math;
    g.save();
    if (i === 0) {
      wash(g, "#fffbea", "#faf5e7", "#e4dcc8");
      for (let k = -3; k <= 3; k++) {
        g.fillStyle = "#3a272514";
        g.fillRect(225 + 70 * k, 0, 1, 750);
      }
      shade(g, 225, 651, 159 + sin(t) * 13);
      ring.draw(198, 201, 111, t * 0.43, 0.5 + sin(t * 0.6) * 0.31, -0.48, 0, 394);
      g.drawImage(sheet, -20, 113 + sin(t) * 13, 490, 490);
    } else if (i === 1) {
      wash(g, "#e6ff78", "#d6fc43", "#92c615");
      shade(g, 225, 672, 207);
      const dark = ["#919297", "#3e3e42", "#252426", "#111113", "#070709"];
      const chrome = ["#ffffff", "#343548", "#f7f3e9", "#12121a", "#696878", "#efeeec"];
      const orange = ["#fff196", "#ff7739", "#ff4926", "#d72718"];
      sphere(g, 72 + sin(t) * 20, 185 + sin(t * 2.4) * 21, 68, chrome);
      sphere(g, 351, 252 + sin(t * 1.6) * 42, 82, orange);
      g.save();
      g.translate(133, 534 + sin(t * 2) * 29);
      g.rotate(0.4 + t * 0.17);
      g.strokeStyle = "#ff5c22";
      g.lineWidth = 60;
      g.beginPath();
      g.ellipse(0, 0, 105, 61, 0.3, 0, PI * 2);
      g.stroke();
      g.restore();
      g.save();
      g.translate(205 + sin(t * 0.82) * 31, 346 + sin(t * 2.3) * 26);
      g.rotate(sin(t * 0.7) * 0.6 - 0.32);
      sphere(g, 0, 0, 130, ["#fff", "#fffbef", "#f8f6f2", "#c6c7ab", "#8e9269"]);
      g.fillStyle = "#111";
      for (const x of [-37, 37]) {
        g.beginPath();
        g.ellipse(x, -30, 13, 29, 0, 0, 2 * PI);
        g.fill();
      }
      g.beginPath();
      g.arc(0, -1, 73, 0.27, PI - 0.27);
      g.strokeStyle = "#171516";
      g.lineWidth = 13;
      g.lineCap = "round";
      g.stroke();
      g.restore();
      sphere(g, 325 + cos(t) * 14, 551 + sin(t * 1.88) * 53, 86, dark);
      sphere(g, 222, 610 + cos(t * 2) * 27, 42, chrome);
    } else if (i === 2) {
      wash(g, "#11232c", "#0b423b", "#151621");
      const halo = g.createRadialGradient(241, 379, 6, 225, 410, 289);
      halo.addColorStop(0, "#ffa34a91");
      halo.addColorStop(1, "#f7752000");
      g.fillStyle = halo;
      g.fillRect(0, 0, 450, 750);
      if (studio.naturalWidth) {
        const w = 689 + sin(t * 0.45) * 12;
        g.drawImage(
          studio,
          225 - w / 2 + sin(t * 0.32) * 26,
          104,
          w,
          (w * studio.naturalHeight) / studio.naturalWidth,
        );
      }
      for (let j = 0; j < 136; j++)
        circle(
          g,
          (j * 163.1 + sin(t + j) * 14) % 450,
          (j * 351.3 + (11 + (j % 17)) * t) % 750,
          1 + (j % 4) * 0.44,
          "#fffce496",
        );
    } else if (i === 3) {
      g.save();
      g.scale(0.75, 0.75);
      desert.paint(g, 0, 12 * sin(t * 0.4), t);
      g.restore();
      const road = g.createLinearGradient(0, 440, 0, 750);
      road.addColorStop(0, "#d9602d");
      road.addColorStop(0.5, "#512134");
      road.addColorStop(1, "#1a1421");
      g.fillStyle = "#cb6027";
      g.fillRect(0, 439, 450, 311);
      const x = (d) => 267 - 118 * Math.sin(d * 3.5) + 57 * d;
      function strip(l, r, c, start = 0, end = 1) {
        g.beginPath();
        for (let j = 0; j <= 80; j++) {
          const d = start + (end - start) * (1 - Math.abs(40 - j) / 40);
          g.lineTo(x(d) + (j <= 40 ? l : r) * d, 439 + 312 * d);
        }
        g.fillStyle = c;
        g.fill();
      }
      strip(-459, 459, road);
      strip(-434, -416, "#ffe29e");
      strip(416, 434, "#ffe29e");
      for (let m = 0; m < 12; m++)
        strip(-9, 9, "#ffc33e", 1 / (m + 2.44 - ((t * 1.3) % 1)), 1 / (m + 2 - ((t * 1.3) % 1)));
      desert.plant(g, 0, 32, 523, 202, "#411a23", 87);
      desert.plant(g, 0, 412, 517, 116, "#53202a", 65);
      drawCar(g, 234 + sin(t * 0.88) * 31, 643, 342, -0.76 + 0.12 * sin(t * 0.66), -t * 7, false, 0);
    } else {
      wash(g, "#4b63ff", "#213bde", "#10134d");
      g.fillStyle = "#ffffff24";
      for (let j = 0; j < 18; j++) {
        g.fillRect(0, j * 45, 450, 1);
        g.fillRect(j * 45, 0, 1, 750);
      }
      shade(g, 225, 655, 173);
      knot.draw(t * 0.54, 0, 0);
      g.drawImage(silver, 10, 162 + sin(t) * 13, 430, 430);
    }
    const fade = g.createLinearGradient(0, 613, 0, 750);
    fade.addColorStop(0, "#05041300");
    fade.addColorStop(1, "#04041466");
    g.fillStyle = fade;
    g.fillRect(0, 613, 450, 137);
    g.restore();
    return rooms[i];
  }
  return render;
};
