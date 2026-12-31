/* PRINT ROOM — Act III of Vincent Creative Universe: UNFOLDED
 * Classic script exposing window.mountGallery(host) -> { setActive(bool), setProgress(p), destroy() }.
 * Pure Canvas 2D generative Swiss experimental posters + seamless infinite horizontal gallery.
 */
(function () {
  "use strict";

  var INK = "#171612";
  var CREAM = "#f5f0e5";
  var VERMILION = "#fa4022";
  var COBALT = "#1b4dff";
  var EMERALD = "#00b86b";

  var PLATES = [
    {
      id: "moire",
      no: "01",
      code: "PL.01",
      title: "KINETIC MOIRÉ",
      process: "OPTICAL INTERFERENCE · 2-PLATE",
      edition: "ED. 01 / 24",
      stock: "CARBON 320 GSM",
      ratio: "3 : 4 · 500 × 667 MM",
      year: "2026",
      colors: [CREAM, VERMILION],
      desc: "Counter-drifting concentric rulings collide against an oblique screen angle, turning pure mathematical phase shift into living op-art moiré.",
      draw: drawMoirePoster
    },
    {
      id: "halftone",
      no: "02",
      code: "PL.02",
      title: "RISO HALFTONE",
      process: "DUOTONE ROSETTE · 15° / 45°",
      edition: "ED. 02 / 24",
      stock: "ARCHIVAL CREAM 280 GSM",
      ratio: "3 : 4 · 500 × 667 MM",
      year: "2026",
      colors: [COBALT, VERMILION, INK],
      desc: "Two rotated risograph dot screens modulated by acoustic interference waves overprint in cobalt and vermilion on uncoated archival stock.",
      draw: drawHalftonePoster
    },
    {
      id: "modular",
      no: "03",
      code: "PL.03",
      title: "SWISS MODULAR",
      process: "CONSTRUCTIVIST GRID · 4×4",
      edition: "ED. 03 / 24",
      stock: "CARBON 320 GSM",
      ratio: "3 : 4 · 500 × 667 MM",
      year: "2026",
      colors: [EMERALD, CREAM, VERMILION],
      desc: "A strict 4-by-4 typographic matrix where quarter-arcs, wedges, and letterforms rotate through quantized Swiss intervals.",
      draw: drawModularPoster
    },
    {
      id: "topographic",
      no: "04",
      code: "PL.04",
      title: "TOPOGRAPHIC FOLD",
      process: "PARAMETRIC RELIEF · LINEWORK",
      edition: "ED. 04 / 24",
      stock: "CARBON 320 GSM",
      ratio: "3 : 4 · 500 × 667 MM",
      year: "2026",
      colors: [VERMILION, CREAM],
      desc: "Thirty-four stacked contour splines simulate pleated archival paper under raking side light, bisected by a single vermilion fold band.",
      draw: drawTopographicPoster
    },
    {
      id: "prism",
      no: "05",
      code: "PL.05",
      title: "CHROMATIC PRISM",
      process: "SLIT-SCAN OVERPRINT · 3-PLATE",
      edition: "ED. 05 / 24",
      stock: "ARCHIVAL CREAM 280 GSM",
      ratio: "3 : 4 · 500 × 667 MM",
      year: "2026",
      colors: [COBALT, EMERALD, VERMILION],
      desc: "Monumental letterpress word bands sliced by optical louvers and intentionally misregistered across cobalt, emerald, and vermilion plates.",
      draw: drawPrismPoster
    }
  ];

  /* ---------------- Small DOM / Math Helpers ---------------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return node;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  /* ========================================================================
   *  5 ORIGINAL GENERATIVE SWISS ART POSTERS (Pure Canvas 2D)
   * ======================================================================== */

  /* Poster 01: KINETIC MOIRÉ — Op-Art Concentric + Linear Interference */
  function drawMoirePoster(ctx, w, h, t, opts) {
    var inv = opts && opts.invert;
    var bg = inv ? CREAM : INK;
    var fg = inv ? INK : CREAM;
    var spot = VERMILION;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Outer subtle Swiss frame
    var m = w * 0.055;
    ctx.strokeStyle = inv ? "rgba(23,22,18,0.22)" : "rgba(245,240,229,0.20)";
    ctx.lineWidth = Math.max(1, w * 0.0025);
    ctx.strokeRect(m, m, w - m * 2, h - m * 2);

    // Clip field for moiré aperture
    var fx = m, fy = h * 0.135, fw = w - m * 2, fh = h * 0.595;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    // Base static concentric rings
    var c1x = w * 0.5;
    var c1y = fy + fh * 0.48;
    var step = Math.max(5.5, w * 0.024);
    var maxR = Math.hypot(fw, fh) * 0.65;

    ctx.strokeStyle = fg;
    ctx.globalAlpha = inv ? 0.68 : 0.72;
    ctx.lineWidth = Math.max(1.2, step * 0.28);
    ctx.beginPath();
    for (var r = step; r < maxR; r += step) {
      ctx.moveTo(c1x + r, c1y);
      ctx.arc(c1x, c1y, r, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Drifting vermilion concentric interference field
    var c2x = c1x + Math.cos(t * 0.65) * w * 0.105;
    var c2y = c1y + Math.sin(t * 0.48) * fh * 0.08;
    ctx.strokeStyle = spot;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = Math.max(1.2, step * 0.27);
    ctx.beginPath();
    for (var r2 = step * 0.85; r2 < maxR; r2 += step * 0.96) {
      ctx.moveTo(c2x + r2, c2y);
      ctx.arc(c2x, c2y, r2, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Third sweeping diagonal slit grating
    ctx.save();
    ctx.translate(c1x, c1y);
    ctx.rotate(Math.sin(t * 0.28) * 0.16 + 0.24);
    ctx.strokeStyle = bg;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1, step * 0.18);
    var span = maxR * 1.1;
    ctx.beginPath();
    for (var x = -span; x < span; x += step * 1.9) {
      ctx.moveTo(x, -span);
      ctx.lineTo(x, span);
    }
    ctx.stroke();
    ctx.restore();

    // Crisp central vermilion target disc
    ctx.globalAlpha = 1;
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(c2x, c2y, w * 0.048, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(c2x, c2y, w * 0.017, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Border around aperture
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = Math.max(1, w * 0.003);
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.globalAlpha = 1;

    // Header micro typography
    ctx.fillStyle = fg;
    ctx.font = "600 " + (w * 0.031).toFixed(1) + "px Plex, monospace";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText("OP-ART / PL.01", m + w * 0.02, m + w * 0.024);
    ctx.textAlign = "right";
    ctx.fillStyle = spot;
    ctx.fillText("PHASE " + ((Math.sin(t * 0.65) * 180) | 0) + "°", w - m - w * 0.02, m + w * 0.024);

    // Monumental footer Anton title
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 " + (w * 0.24).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("MOIRÉ", m + w * 0.01, h * 0.925);

    ctx.fillStyle = spot;
    ctx.textAlign = "right";
    ctx.font = "400 " + (w * 0.145).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("01", w - m - w * 0.015, h * 0.885);

    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.6;
    ctx.font = "500 " + (w * 0.026).toFixed(1) + "px Plex, monospace";
    ctx.fillText("INTERFERENCE STUDY", w - m - w * 0.015, h * 0.93);
    ctx.globalAlpha = 1;

    drawPosterRegMarks(ctx, w, h, opts && opts.reg, fg, spot);
  }

  /* Poster 02: RISO HALFTONE — Offset Cobalt + Vermilion Wave Matrix */
  function drawHalftonePoster(ctx, w, h, t, opts) {
    var inv = opts && opts.invert;
    var bg = inv ? INK : CREAM;
    var inkMain = inv ? CREAM : INK;
    var c1 = COBALT;
    var c2 = VERMILION;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var m = w * 0.06;
    var cols = 15;
    var rows = 20;
    var gx = m;
    var gy = h * 0.085;
    var gw = w - m * 2;
    var gh = h * 0.61;
    var cw = gw / cols;
    var ch = gh / rows;

    // Subtle print grid frame
    ctx.strokeStyle = inv ? "rgba(245,240,229,0.16)" : "rgba(23,22,18,0.14)";
    ctx.lineWidth = Math.max(0.8, w * 0.002);
    ctx.strokeRect(gx, gy, gw, gh);

    // Blend mode for authentic riso overprint
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();
    ctx.globalCompositeOperation = inv ? "screen" : "multiply";

    // Layer A: Cobalt 15° offset dots
    ctx.fillStyle = c1;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var nx = c / (cols - 1);
        var ny = r / (rows - 1);
        var d1 = Math.hypot(nx - 0.35, ny - 0.36);
        var d2 = Math.hypot(nx - 0.72, ny - 0.68);
        var wave = 0.5 + 0.5 * Math.sin(d1 * 11.5 - t * 1.45) * 0.6 + 0.4 * Math.cos(d2 * 9.0 + t * 0.9);
        var rad = Math.max(0.6, wave * cw * 0.49);
        var px = gx + (c + 0.5) * cw + Math.cos(0.26) * cw * 0.06;
        var py = gy + (r + 0.5) * ch + Math.sin(0.26) * ch * 0.06;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Layer B: Vermilion 45° offset dots
    ctx.fillStyle = c2;
    for (var r2 = 0; r2 < rows; r2++) {
      for (var c2i = 0; c2i < cols; c2i++) {
        var nx2 = c2i / (cols - 1);
        var ny2 = r2 / (rows - 1);
        var band = 0.5 + 0.5 * Math.sin((nx2 * 1.4 + ny2 * 0.9) * Math.PI * 2.1 + t * 1.15);
        var pinch = Math.exp(-Math.pow((ny2 - 0.52 - Math.sin(t * 0.7) * 0.12) * 3.1, 2));
        var rad2 = Math.max(0.5, (band * 0.65 + pinch * 0.42) * cw * 0.45);
        var px2 = gx + (c2i + 0.5) * cw - Math.cos(0.78) * cw * 0.11;
        var py2 = gy + (r2 + 0.5) * ch + Math.sin(0.78) * ch * 0.11;
        ctx.beginPath();
        ctx.arc(px2, py2, rad2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Diagonal bold vermilion slash bar
    ctx.fillStyle = inkMain;
    ctx.fillRect(m, h * 0.725, w - m * 2, Math.max(2, h * 0.005));

    // Overprint monumental typography
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = c1;
    ctx.font = "400 " + (w * 0.19).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("SIGNAL", m + w * 0.008, h * 0.875);

    ctx.fillStyle = inkMain;
    ctx.font = "400 " + (w * 0.19).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("WAVE", m + w * 0.008, h * 0.96);

    // Small Swiss data block right-bottom
    ctx.textAlign = "right";
    ctx.fillStyle = c2;
    ctx.font = "700 " + (w * 0.032).toFixed(1) + "px Plex, monospace";
    ctx.fillText("RISO / 02", w - m, h * 0.785);
    ctx.fillStyle = inkMain;
    ctx.font = "500 " + (w * 0.025).toFixed(1) + "px Plex, monospace";
    ctx.fillText("15° COBALT", w - m, h * 0.835);
    ctx.fillText("45° VERMILION", w - m, h * 0.875);
    ctx.fillText("OVERPRINT", w - m, h * 0.915);

    // Top margin tag
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = inkMain;
    ctx.font = "600 " + (w * 0.025).toFixed(1) + "px Plex, monospace";
    ctx.fillText("DUOTONE ROSETTE", m + w * 0.02, h * 0.042);
    ctx.textAlign = "right";
    ctx.fillStyle = c1;
    ctx.fillText("280 GSM", w - m - w * 0.02, h * 0.042);

    drawPosterRegMarks(ctx, w, h, opts && opts.reg, inkMain, c2);
  }

  /* Poster 03: SWISS MODULAR — Constructivist 4×6 Emerald/Cream/Vermilion Grid */
  function drawModularPoster(ctx, w, h, t, opts) {
    var inv = opts && opts.invert;
    var bg = inv ? CREAM : INK;
    var fg = inv ? INK : CREAM;
    var spot = EMERALD;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var m = w * 0.055;
    var gw = w - m * 2;
    var cols = 4;
    var rows = 4;
    var cell = gw / cols;
    var topY = h * 0.125;
    var phase = Math.floor(t * 0.45);
    var sub = easeOutCubic(Math.min(1, (t * 0.45 - phase) * 2.2));

    var letters = ["U", "N", "F", "O", "L", "D"];

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var x = m + c * cell;
        var y = topY + r * cell;
        var kind = (idx + phase) % 6;

        // Hairline grid cell
        ctx.strokeStyle = inv ? "rgba(23,22,18,0.14)" : "rgba(245,240,229,0.12)";
        ctx.lineWidth = Math.max(0.8, w * 0.002);
        ctx.strokeRect(x, y, cell, cell);

        ctx.save();
        ctx.translate(x + cell / 2, y + cell / 2);
        var rotQ = (((r + c + phase) % 4) + sub * (idx % 3 === 0 ? 1 : 0)) * (Math.PI / 2);
        ctx.rotate(rotQ);
        var s = cell / 2;

        if (kind === 0) {
          // Solid emerald quarter circle
          ctx.fillStyle = spot;
          ctx.beginPath();
          ctx.moveTo(-s, -s);
          ctx.arc(-s, -s, cell, 0, Math.PI / 2);
          ctx.closePath();
          ctx.fill();
        } else if (kind === 1) {
          // Cream diagonal triangle
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(-s, -s);
          ctx.lineTo(s, -s);
          ctx.lineTo(-s, s);
          ctx.closePath();
          ctx.fill();
        } else if (kind === 2) {
          // Concentric Swiss half-arch
          ctx.fillStyle = spot;
          ctx.beginPath();
          ctx.arc(0, s, s * 0.92, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(0, s, s * 0.44, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
        } else if (kind === 3 && (idx === 3 || idx === 11 || idx === 17)) {
          // Signature vermilion punctuating disc
          ctx.fillStyle = VERMILION;
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.66, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 4) {
          // Diagonal bars
          ctx.fillStyle = fg;
          for (var b = -2; b <= 2; b += 2) {
            ctx.fillRect(-s * 0.78, b * s * 0.25 - s * 0.1, cell * 0.78, s * 0.2);
          }
        } else if (r === 2 || r === 3) {
          // Unrotated modular letterform
          ctx.rotate(-rotQ);
          ctx.fillStyle = idx % 2 === 0 ? fg : spot;
          ctx.font = "400 " + (cell * 0.74).toFixed(1) + "px Anton, Impact, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(letters[idx % letters.length], 0, cell * 0.04);
        } else {
          // Solid corner bar
          ctx.fillStyle = spot;
          ctx.fillRect(-s, -s, s, cell);
        }
        ctx.restore();
      }
    }

    // Header band
    ctx.fillStyle = spot;
    ctx.fillRect(m, m, w * 0.04, w * 0.04);
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 " + (w * 0.03).toFixed(1) + "px Plex, monospace";
    ctx.fillText("GRID 4×4  /  PL.03", m + w * 0.065, m + w * 0.005);
    ctx.textAlign = "right";
    ctx.fillStyle = VERMILION;
    ctx.fillText("MODULAR", w - m, m * 1.05);

    // Bottom massive caption
    var footY = topY + rows * cell + h * 0.035;
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "400 " + (w * 0.135).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("CONSTRUCT / 03", m, footY);
    ctx.fillStyle = spot;
    ctx.font = "500 " + (w * 0.025).toFixed(1) + "px Plex, monospace";
    ctx.fillText("ARMIN HOFMANN HOMAGE · EMERALD + CARBON", m, h - m * 1.15);

    drawPosterRegMarks(ctx, w, h, opts && opts.reg, fg, spot);
  }

  /* Poster 04: TOPOGRAPHIC FOLD — Parametric Pleated Paper Contour Relief */
  function drawTopographicPoster(ctx, w, h, t, opts) {
    var inv = opts && opts.invert;
    var bg = inv ? CREAM : INK;
    var fg = inv ? INK : CREAM;
    var spot = VERMILION;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var m = w * 0.055;
    // Bold vermilion vertical crest spine ribbon
    var spineX = w * 0.5;
    var ribbonW = w * 0.145;
    ctx.fillStyle = spot;
    ctx.fillRect(spineX - ribbonW / 2, h * 0.08, ribbonW, h * 0.71);

    // 34 Parametric pleated contour lines
    var lines = 34;
    var yStart = h * 0.14;
    var yEnd = h * 0.75;
    var steps = 48;

    ctx.lineCap = "round";
    for (var i = 0; i < lines; i++) {
      var v = i / (lines - 1);
      var baseY = yStart + v * (yEnd - yStart);
      var isCrest = Math.abs(v - 0.5) < 0.085;
      var amp = h * (0.048 + 0.032 * Math.sin(v * Math.PI));

      // Fill subtle paper shadow sheet under each line for real depth
      ctx.beginPath();
      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var px = m + u * (w - m * 2);
        var centerBell = Math.exp(-Math.pow((u - 0.5) * 3.1, 2));
        var ridge =
          Math.sin(u * Math.PI * 3.0 + v * 4.2 + t * 0.9) * 0.52 +
          Math.cos(u * Math.PI * 6.0 - v * 2.5 - t * 0.65) * 0.24 +
          (1 - Math.abs(u - 0.5) * 2) * 0.55;
        var py = baseY - ridge * amp * (0.35 + centerBell * 0.85);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = isCrest ? bg : (i % 5 === 0 ? spot : fg);
      ctx.globalAlpha = isCrest ? 0.92 : (i % 5 === 0 ? 0.95 : 0.42 + v * 0.42);
      ctx.lineWidth = isCrest ? Math.max(1.6, w * 0.005) : Math.max(1.0, w * 0.003);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Elevation reticle lines
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.22;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(m, h * 0.445);
    ctx.lineTo(w - m, h * 0.445);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Top small header
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 " + (w * 0.028).toFixed(1) + "px Plex, monospace";
    ctx.fillText("ELEV. 04", m, m * 0.85);
    ctx.textAlign = "right";
    ctx.fillText("FOLD RELIEF", w - m, m * 0.85);

    // Monumental footer typography
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 " + (w * 0.195).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("UNFOLD", m, h * 0.92);

    ctx.fillStyle = spot;
    ctx.textAlign = "right";
    ctx.font = "400 " + (w * 0.195).toFixed(1) + "px Anton, Impact, sans-serif";
    ctx.fillText("04", w - m, h * 0.92);

    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.56;
    ctx.textAlign = "left";
    ctx.font = "500 " + (w * 0.024).toFixed(1) + "px Plex, monospace";
    ctx.fillText("34 CONTOUR SPLINES · PARAMETRIC STOCK", m, h * 0.96);
    ctx.globalAlpha = 1;

    drawPosterRegMarks(ctx, w, h, opts && opts.reg, fg, spot);
  }

  /* Poster 05: CHROMATIC PRISM — Slit-Scan Misregistered Letterpress */
  function drawPrismPoster(ctx, w, h, t, opts) {
    var inv = opts && opts.invert;
    var bg = inv ? INK : CREAM;
    var fg = inv ? CREAM : INK;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    var m = w * 0.055;
    var words = ["PRINT", "SPACE", "ROOM", "05"];
    var strips = 14;
    var fieldX = m;
    var fieldY = h * 0.11;
    var fieldW = w - m * 2;
    var fieldH = h * 0.72;
    var stripW = fieldW / strips;

    var plates = [
      { color: COBALT, dx: -w * 0.022, phaseOff: 0.0 },
      { color: EMERALD, dx: w * 0.0, phaseOff: 1.4 },
      { color: VERMILION, dx: w * 0.022, phaseOff: 2.8 }
    ];

    ctx.save();
    ctx.globalCompositeOperation = inv ? "screen" : "multiply";

    for (var s = 0; s < strips; s++) {
      var sx = fieldX + s * stripW;
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, fieldY, stripW + 0.6, fieldH);
      ctx.clip();

      for (var p = 0; p < plates.length; p++) {
        var pl = plates[p];
        var shearY = Math.sin(t * 1.1 + s * 0.45 + pl.phaseOff) * h * 0.036;
        ctx.fillStyle = pl.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (var wi = 0; wi < words.length; wi++) {
          var wy = fieldY + fieldH * (0.14 + wi * 0.24) + shearY;
          ctx.font = "400 " + (w * (wi === 3 ? 0.24 : 0.265)).toFixed(1) + "px Anton, Impact, sans-serif";
          ctx.fillText(words[wi], w * 0.5 + pl.dx, wy);
        }
      }
      ctx.restore();
    }
    ctx.restore();

    // Vertical optical louver hairlines
    ctx.strokeStyle = bg;
    ctx.lineWidth = Math.max(1.2, w * 0.005);
    ctx.beginPath();
    for (var l = 1; l < strips; l++) {
      var lx = fieldX + l * stripW;
      ctx.moveTo(lx, fieldY);
      ctx.lineTo(lx, fieldY + fieldH);
    }
    ctx.stroke();

    // Outer razor frame
    ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(1.2, w * 0.003);
    ctx.strokeRect(fieldX, fieldY, fieldW, fieldH);

    // Top & bottom colophon strips
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 " + (w * 0.028).toFixed(1) + "px Plex, monospace";
    ctx.fillText("SLIT-SCAN / PL.05", m, m * 0.88);
    ctx.textAlign = "right";
    ctx.fillStyle = VERMILION;
    ctx.fillText("C · G · V", w - m, m * 0.88);

    // Registration color bar bottom
    var barY = h * 0.88;
    var barW = (w - m * 2) / 4;
    var swatches = [COBALT, EMERALD, VERMILION, fg];
    for (var k = 0; k < 4; k++) {
      ctx.fillStyle = swatches[k];
      ctx.fillRect(m + k * barW, barY, barW, h * 0.025);
    }

    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 " + (w * 0.026).toFixed(1) + "px Plex, monospace";
    ctx.fillText("MISREGISTERED 3-PLATE PROOF", m, h * 0.925);
    ctx.textAlign = "right";
    ctx.fillText("2026", w - m, h * 0.925);

    drawPosterRegMarks(ctx, w, h, opts && opts.reg, fg, VERMILION);
  }

  /* Optional overlay crosshair registration marks (shown when user toggles REG MARKS in detail view) */
  function drawPosterRegMarks(ctx, w, h, show, fg, spot) {
    if (!show) return;
    ctx.save();
    ctx.strokeStyle = spot;
    ctx.lineWidth = Math.max(1, w * 0.0028);
    var r = w * 0.021;
    var pts = [
      [w * 0.032, h * 0.026],
      [w * 0.968, h * 0.026],
      [w * 0.032, h * 0.974],
      [w * 0.968, h * 0.974]
    ];
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], y = pts[i][1];
      ctx.beginPath();
      ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
      ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
      ctx.stroke();
    }
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
   *  GALLERY MOUNT & INFINITE HORIZONTAL CONTROLLER
   * ======================================================================== */
  function mountGallery(host) {
    if (!host) throw new Error("mountGallery requires a host element");

    var reducedMotion = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    host.classList.add("print-room");
    host.replaceChildren();

    /* ---------- Build DOM ---------- */
    var gridBg = el("div", "pr-grid-bg");
    gridBg.setAttribute("aria-hidden", "true");
    var axisV = el("div", "pr-axis-v");
    axisV.setAttribute("aria-hidden", "true");

    var stage = el("div", "pr-stage");

    // Header
    var header = el("div", "pr-header");
    var titleGroup = el("div", "pr-title-group");
    var title = el("h2", "pr-title");
    title.append(document.createTextNode("PRINT ROOM"));
    title.append(el("span", "pr-title-accent", "."));
    titleGroup.append(title);
    titleGroup.append(el("span", "pr-subtitle", "ACT III · ARCHIVAL SPECIMENS · 05 PLATES"));

    var headerRight = el("div", "pr-header-right");
    var counter = el("div", "pr-counter");
    var counterNow = el("span", "pr-counter-now", "01");
    counter.append(counterNow);
    counter.append(document.createTextNode(" / 05"));

    var stepBtns = el("div", "pr-step-btns");
    var prevBtn = el("button", "pr-step-btn", "←");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous poster");
    var nextBtn = el("button", "pr-step-btn", "→");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next poster");
    stepBtns.append(prevBtn, nextBtn);

    headerRight.append(counter, stepBtns);
    header.append(titleGroup, headerRight);

    // Scrolling Millimeter Calibration Ruler
    var rulerWrap = el("div", "pr-ruler-wrap");
    rulerWrap.setAttribute("aria-hidden", "true");
    var rulerStrip = el("div", "pr-ruler-strip");
    var RULER_PERIOD = 1000;
    var RULER_W = 4000;
    var rulerSvg = svgEl("svg", {
      viewBox: "0 0 " + RULER_W + " 28",
      width: RULER_W,
      height: 28,
      class: "pr-ruler-svg"
    });
    for (var rx = 0; rx <= RULER_W; rx += 10) {
      var isMajor = rx % 100 === 0;
      var isMid = rx % 50 === 0;
      var tickH = isMajor ? 16 : isMid ? 10 : 5;
      rulerSvg.append(svgEl("line", {
        x1: rx, y1: 0, x2: rx, y2: tickH,
        stroke: isMajor ? VERMILION : CREAM,
        "stroke-opacity": isMajor ? "0.85" : isMid ? "0.45" : "0.22",
        "stroke-width": isMajor ? "1.2" : "0.8"
      }));
      if (isMajor && rx < RULER_W) {
        var label = svgEl("text", {
          x: rx + 4, y: 24,
          fill: CREAM,
          "fill-opacity": "0.52",
          "font-family": "Plex, monospace",
          "font-size": "8",
          "letter-spacing": "0.8"
        });
        label.textContent = String((rx % RULER_PERIOD)).padStart(3, "0") + "MM";
        rulerSvg.append(label);
      }
    }
    rulerStrip.append(rulerSvg);
    var rulerNeedle = el("div", "pr-ruler-needle");
    var rulerReadout = el("div", "pr-ruler-readout", "X: +0000MM");
    rulerWrap.append(rulerStrip, rulerNeedle, rulerReadout);

    // Viewport & Infinite Track (2 cycles = 10 slots for seamless wrapping on ultrawide screens)
    var viewport = el("div", "pr-viewport");
    viewport.setAttribute("role", "region");
    viewport.setAttribute("aria-label", "Print Room infinite poster gallery");
    var track = el("div", "pr-track");
    viewport.append(track);

    var SLOTS = PLATES.length * 2;
    var slotItems = [];
    for (var i = 0; i < SLOTS; i++) {
      var plateIdx = i % PLATES.length;
      var plate = PLATES[plateIdx];

      var btn = el("button", "pr-plate");
      btn.type = "button";
      btn.setAttribute("data-plate-index", String(plateIdx));
      btn.setAttribute("aria-label", "Inspect " + plate.code + " " + plate.title);

      var sheet = el("div", "pr-sheet");
      var canvas = document.createElement("canvas");
      canvas.className = "pr-plate-canvas";
      sheet.append(canvas);

      sheet.append(el("span", "pr-crop tl"));
      sheet.append(el("span", "pr-crop tr"));
      sheet.append(el("span", "pr-crop bl"));
      sheet.append(el("span", "pr-crop br"));
      sheet.append(el("span", "pr-inspect-flag", "INSPECT ↗"));
      sheet.append(el("span", "pr-margin-tag", plate.code + " · " + plate.year));

      var colophon = el("div", "pr-colophon");
      var colLeft = el("div", "pr-colophon-left");
      colLeft.append(el("span", "pr-plate-no", plate.code));
      colLeft.append(el("span", "pr-plate-name", plate.title));
      var swatches = el("div", "pr-swatches");
      for (var sc = 0; sc < plate.colors.length; sc++) {
        var sw = el("span", "pr-swatch");
        sw.style.background = plate.colors[sc];
        swatches.append(sw);
      }
      colophon.append(colLeft, swatches);

      btn.append(sheet, colophon);
      track.append(btn);

      slotItems.push({
        slot: i,
        plateIdx: plateIdx,
        plate: plate,
        el: btn,
        sheet: sheet,
        canvas: canvas,
        ctx: canvas.getContext("2d"),
        visible: true,
        cw: 0,
        ch: 0
      });
    }

    // Footer bar
    var footer = el("div", "pr-footer");
    var hint = el("div", "pr-hint", "DRAG HORIZONTALLY · ← / → KEYS · CLICK PLATE TO INSPECT");
    var activeMeta = el("div", "pr-active-meta");
    var pipsWrap = el("div", "pr-pips");
    var pipBtns = [];
    for (var p = 0; p < PLATES.length; p++) {
      var pip = el("button", "pr-pip", PLATES[p].no);
      pip.type = "button";
      pip.setAttribute("data-pip", String(p));
      pip.setAttribute("aria-label", "Jump to " + PLATES[p].title);
      pipsWrap.append(pip);
      pipBtns.push(pip);
    }
    footer.append(hint, activeMeta, pipsWrap);

    stage.append(header, rulerWrap, viewport, footer);

    // Detail Inspection Overlay
    var overlay = el("div", "pr-overlay");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-hidden", "true");

    var detail = el("div", "pr-detail");
    var detailArt = el("div", "pr-detail-art");
    var detailSheet = el("div", "pr-detail-sheet");
    var detailCanvas = document.createElement("canvas");
    detailCanvas.className = "pr-detail-canvas";
    detailSheet.append(detailCanvas);
    detailArt.append(detailSheet);

    var detailInfo = el("div", "pr-detail-info");
    var detailTop = el("div", "pr-detail-top");
    var detailKicker = el("span", "pr-detail-kicker", "ARCHIVAL SPECIMEN");
    var closeBtn = el("button", "pr-close-btn", "CLOSE [ESC]");
    closeBtn.type = "button";
    detailTop.append(detailKicker, closeBtn);

    var detailBody = el("div", "pr-detail-body");
    var detailTitle = el("h3", "pr-detail-title", "");
    var detailDesc = el("p", "pr-detail-desc", "");
    var detailSpecs = el("div", "pr-specs");

    function addSpec(labelText) {
      var box = el("div", "pr-spec");
      box.append(el("span", "pr-spec-label", labelText));
      var val = el("span", "pr-spec-val", "—");
      box.append(val);
      detailSpecs.append(box);
      return val;
    }
    var specProcess = addSpec("PROCESS");
    var specStock = addSpec("STOCK");
    var specRatio = addSpec("FORMAT");
    var specInks = addSpec("SPOT INKS");
    detailBody.append(detailTitle, detailDesc, detailSpecs);

    var detailControls = el("div", "pr-detail-controls");
    var ctrlLeft = el("div", "pr-ctrl-group");
    var invertBtn = el("button", "pr-ctrl-btn", "INVERT STOCK");
    invertBtn.type = "button";
    invertBtn.setAttribute("aria-pressed", "false");
    var regBtn = el("button", "pr-ctrl-btn", "REG MARKS");
    regBtn.type = "button";
    regBtn.setAttribute("aria-pressed", "true");
    var pauseBtn = el("button", "pr-ctrl-btn", "PAUSE");
    pauseBtn.type = "button";
    pauseBtn.setAttribute("aria-pressed", "false");
    ctrlLeft.append(invertBtn, regBtn, pauseBtn);

    var ctrlRight = el("div", "pr-ctrl-group");
    var detailPrev = el("button", "pr-ctrl-btn", "← PREV");
    detailPrev.type = "button";
    var detailNext = el("button", "pr-ctrl-btn is-primary", "NEXT →");
    detailNext.type = "button";
    ctrlRight.append(detailPrev, detailNext);
    detailControls.append(ctrlLeft, ctrlRight);

    detailInfo.append(detailTop, detailBody, detailControls);
    detail.append(detailArt, detailInfo);
    overlay.append(detail);

    host.append(gridBg, axisV, stage, overlay);

    /* ---------- State ---------- */
    var active = true;
    var destroyed = false;
    var progress = 1;
    var rafId = 0;
    var lastTime = 0;
    var simTime = 0.8;

    var scrollX = 0;
    var targetX = 0;
    var velocity = 0;
    var snapping = true;

    var vpW = 1200;
    var plateW = 300;
    var plateH = 400;
    var spacing = 368;
    var cycleW = spacing * PLATES.length;
    var activePlateIdx = 0;

    var detailOpen = false;
    var detailIdx = 0;
    var detailOpts = { invert: false, reg: true, paused: false };
    var detailCtx = detailCanvas.getContext("2d");
    var lastFocusedEl = null;

    // Drag tracking
    var dragging = false;
    var dragLock = null; // null | "x" | "y"
    var pointerId = null;
    var startX = 0;
    var startY = 0;
    var lastX = 0;
    var totalDragDist = 0;
    var lastMoveTime = 0;
    var wheelSnapTimer = 0;

    function measure() {
      vpW = viewport.clientWidth || host.clientWidth || 1000;
      var sample = slotItems[0].sheet.getBoundingClientRect();
      plateW = sample.width || 280;
      plateH = sample.height || Math.round(plateW * 1.3333);
      var gap = clamp(vpW * 0.055, 28, 76);
      spacing = plateW + gap;
      cycleW = spacing * PLATES.length;

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.max(120, Math.round(plateW * dpr));
      var ch = Math.max(160, Math.round(plateH * dpr));
      for (var i = 0; i < slotItems.length; i++) {
        var item = slotItems[i];
        if (item.cw !== cw || item.ch !== ch) {
          item.cw = cw;
          item.ch = ch;
          item.canvas.width = cw;
          item.canvas.height = ch;
        }
      }
      if (detailOpen) sizeDetailCanvas();
    }

    function sizeDetailCanvas() {
      var rect = detailSheet.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(180, Math.round((rect.width || 340) * dpr));
      var h = Math.max(240, Math.round((rect.height || 453) * dpr));
      if (detailCanvas.width !== w || detailCanvas.height !== h) {
        detailCanvas.width = w;
        detailCanvas.height = h;
      }
    }

    function updateMeta(idx) {
      if (idx === activePlateIdx && activeMeta.childNodes.length) return;
      activePlateIdx = idx;
      var pl = PLATES[idx];
      counterNow.textContent = pl.no;
      activeMeta.replaceChildren();
      var st = el("strong", "", pl.code);
      activeMeta.append(st);
      activeMeta.append(document.createTextNode(" — " + pl.title));
      for (var i = 0; i < pipBtns.length; i++) {
        pipBtns[i].classList.toggle("is-active", i === idx);
      }
    }

    function snapToNearest() {
      var nearest = Math.round(targetX / spacing) * spacing;
      targetX = nearest;
      snapping = true;
    }

    function stepBy(delta) {
      targetX = Math.round(targetX / spacing) * spacing + delta * spacing;
      snapping = true;
      velocity = 0;
      if (!active || reducedMotion) {
        scrollX = targetX;
        renderFrame(simTime);
      }
    }

    function jumpToPlate(idx) {
      var curSlot = Math.round(targetX / spacing);
      var curMod = mod(curSlot, PLATES.length);
      var diff = idx - curMod;
      if (diff > PLATES.length / 2) diff -= PLATES.length;
      if (diff < -PLATES.length / 2) diff += PLATES.length;
      targetX = (curSlot + diff) * spacing;
      snapping = true;
      velocity = 0;
      if (!active || reducedMotion) {
        scrollX = targetX;
        renderFrame(simTime);
      }
    }

    function openDetail(idx, triggerEl) {
      detailIdx = mod(idx, PLATES.length);
      detailOpen = true;
      lastFocusedEl = triggerEl || document.activeElement;
      populateDetail();
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      setTimeout(function () {
        if (!destroyed && detailOpen) {
          sizeDetailCanvas();
          renderDetail(simTime);
          closeBtn.focus({ preventScroll: true });
        }
      }, 40);
      renderDetail(simTime);
    }

    function closeDetail() {
      if (!detailOpen) return;
      detailOpen = false;
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus({ preventScroll: true });
      }
    }

    function populateDetail() {
      var pl = PLATES[detailIdx];
      detailKicker.textContent = pl.code + " · " + pl.edition + " · " + pl.year;
      detailTitle.textContent = pl.title;
      detailDesc.textContent = pl.desc;
      specProcess.textContent = pl.process;
      specStock.textContent = pl.stock;
      specRatio.textContent = pl.ratio;
      specInks.replaceChildren();
      for (var i = 0; i < pl.colors.length; i++) {
        var dot = el("span", "pr-swatch");
        dot.style.background = pl.colors[i];
        specInks.append(dot);
      }
      specInks.append(document.createTextNode(pl.colors.length + " SPOT"));
      sizeDetailCanvas();
    }

    function renderDetail(t) {
      if (!detailOpen || !detailCtx) return;
      var w = detailCanvas.width;
      var h = detailCanvas.height;
      if (w < 10 || h < 10) return;
      PLATES[detailIdx].draw(detailCtx, w, h, t, detailOpts);
    }

    function renderFrame(t) {
      var pEase = easeOutCubic(progress);
      // Entrance animation on header / ruler / footer
      header.style.opacity = String(pEase);
      header.style.transform = "translate3d(0," + ((1 - pEase) * -18).toFixed(1) + "px,0)";
      rulerWrap.style.opacity = String(Math.min(1, pEase * 1.2));
      footer.style.opacity = String(pEase);

      // Update scrolling ruler position
      var rShift = -mod(scrollX * 0.65, RULER_PERIOD) - RULER_PERIOD;
      rulerStrip.style.transform = "translate3d(" + rShift.toFixed(1) + "px,0,0)";
      var mmVal = Math.round(scrollX * 0.65);
      rulerReadout.textContent = "X: " + (mmVal >= 0 ? "+" : "-") + String(Math.abs(mmVal)).padStart(4, "0") + "MM";

      // Total track width across all 10 slots (2 cycles)
      var totalW = spacing * SLOTS;
      var halfTotal = totalW / 2;
      var visLimit = vpW * 0.5 + plateW * 0.95;

      var closestIdx = 0;
      var closestAbs = Infinity;
      var skew = clamp(velocity * -0.0085, -4.5, 4.5);

      for (var i = 0; i < slotItems.length; i++) {
        var item = slotItems[i];
        var rawX = i * spacing - scrollX;
        var relX = mod(rawX + halfTotal, totalW) - halfTotal;
        var absX = Math.abs(relX);

        if (absX < closestAbs) {
          closestAbs = absX;
          closestIdx = item.plateIdx;
        }

        var norm = clamp(absX / Math.max(1, spacing * 1.6), 0, 1);
        var scale = 1 - norm * 0.085;
        var stagger = clamp((progress - Math.min(0.4, norm * 0.28)) / 0.65, 0, 1);
        var eStag = easeOutCubic(stagger);
        var enterY = (1 - eStag) * 46;
        var opacity = eStag * (1 - norm * 0.34);

        var isVis = absX <= visLimit;
        item.visible = isVis;
        item.el.style.visibility = isVis ? "visible" : "hidden";
        item.el.style.opacity = opacity.toFixed(3);
        item.el.style.zIndex = String(100 - Math.round(norm * 50));
        item.el.style.transform =
          "translate3d(calc(-50% + " + relX.toFixed(1) + "px), calc(-50% + " + enterY.toFixed(1) + "px), 0) " +
          "scale(" + scale.toFixed(4) + ") skewX(" + skew.toFixed(2) + "deg)";

        var isFocused = absX < spacing * 0.38;
        item.el.classList.toggle("is-focused", isFocused);

        if (isVis && item.ctx) {
          item.plate.draw(item.ctx, item.cw, item.ch, t + item.plateIdx * 0.7, { invert: false, reg: false });
        }
      }

      updateMeta(closestIdx);
      if (detailOpen) {
        renderDetail(detailOpts.paused ? simTime : t);
      }
    }

    function tick(now) {
      rafId = 0;
      if (destroyed || !active) return;

      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000 || 0.016));
      lastTime = now;

      if (!reducedMotion && !(detailOpen && detailOpts.paused)) {
        simTime += dt;
      }

      if (!dragging) {
        if (snapping) {
          var diff = targetX - scrollX;
          if (Math.abs(diff) < 0.25) {
            scrollX = targetX;
            velocity *= 0.6;
          } else {
            var k = 1 - Math.exp(-dt * 9.5);
            velocity = (diff * k) / dt * 0.14;
            scrollX += diff * k;
          }
        } else {
          scrollX += velocity * dt;
          velocity *= Math.pow(0.05, dt);
          if (Math.abs(velocity) < 12) {
            targetX = scrollX;
            snapToNearest();
          }
        }
      }

      renderFrame(simTime);
      rafId = window.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (destroyed || !active || rafId) return;
      if (reducedMotion) {
        renderFrame(simTime);
        return;
      }
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    /* ---------- Pointer / Horizontal Drag (Never Hijacks Vertical Scroll) ---------- */
    function onPointerDown(e) {
      if (detailOpen || e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true;
      dragLock = null;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      totalDragDist = 0;
      velocity = 0;
      snapping = false;
      lastMoveTime = performance.now();
    }

    function onPointerMove(e) {
      if (!dragging || e.pointerId !== pointerId) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;

      if (!dragLock) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
          // Vertical scroll intent: release immediately so parent page scrolls normally
          dragLock = "y";
          dragging = false;
          viewport.classList.remove("is-dragging");
          snapToNearest();
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
          dragLock = "x";
          viewport.classList.add("is-dragging");
          try { viewport.setPointerCapture(pointerId); } catch (_) {}
        } else {
          return;
        }
      }

      var now = performance.now();
      var stepDx = e.clientX - lastX;
      var dt = Math.max(0.008, (now - lastMoveTime) / 1000);
      totalDragDist += Math.abs(stepDx);
      scrollX -= stepDx;
      targetX = scrollX;
      velocity = (-stepDx / dt) * 0.55;
      lastX = e.clientX;
      lastMoveTime = now;
      if (reducedMotion) renderFrame(simTime);
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      var wasClick = totalDragDist < 8 && dragLock !== "y";
      var clickedPlate = wasClick && e.target && e.target.closest ? e.target.closest(".pr-plate") : null;
      dragging = false;
      dragLock = null;
      pointerId = null;
      viewport.classList.remove("is-dragging");

      if (clickedPlate) {
        var idx = Number(clickedPlate.getAttribute("data-plate-index"));
        if (Number.isFinite(idx)) {
          openDetail(idx, clickedPlate);
          return;
        }
      }

      if (Math.abs(velocity) < 160) {
        targetX = scrollX;
        snapToNearest();
      } else {
        targetX = scrollX + velocity * 0.24;
        snapToNearest();
      }
      if (reducedMotion) {
        scrollX = targetX;
        renderFrame(simTime);
      }
    }

    function onWheel(e) {
      if (!active || detailOpen) return;
      // Only intercept clearly horizontal scroll; vertical scroll passes untouched to parent!
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.25 && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        snapping = false;
        scrollX += e.deltaX * 1.05;
        targetX = scrollX;
        velocity = e.deltaX * 6;
        clearTimeout(wheelSnapTimer);
        wheelSnapTimer = setTimeout(function () {
          if (!destroyed) {
            targetX = scrollX;
            snapToNearest();
            if (reducedMotion) { scrollX = targetX; renderFrame(simTime); }
          }
        }, 160);
        if (reducedMotion) renderFrame(simTime);
      }
    }

    function onKeyDown(e) {
      if (!active) return;
      if (e.key === "Escape" && detailOpen) {
        e.preventDefault();
        closeDetail();
        return;
      }
      if (detailOpen) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          detailIdx = mod(detailIdx + 1, PLATES.length);
          populateDetail();
          renderDetail(simTime);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          detailIdx = mod(detailIdx - 1, PLATES.length);
          populateDetail();
          renderDetail(simTime);
        }
        return;
      }
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBy(-1);
      }
    }

    function onPlateKeyDown(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        var plateEl = e.currentTarget;
        var idx = Number(plateEl.getAttribute("data-plate-index"));
        if (Number.isFinite(idx)) openDetail(idx, plateEl);
      }
    }

    function onPrevClick() { stepBy(-1); }
    function onNextClick() { stepBy(1); }
    function onOverlayClick(e) {
      if (e.target === overlay) closeDetail();
    }
    function onInvertClick() {
      detailOpts.invert = !detailOpts.invert;
      invertBtn.setAttribute("aria-pressed", detailOpts.invert ? "true" : "false");
      renderDetail(simTime);
    }
    function onRegClick() {
      detailOpts.reg = !detailOpts.reg;
      regBtn.setAttribute("aria-pressed", detailOpts.reg ? "true" : "false");
      renderDetail(simTime);
    }
    function onPauseClick() {
      detailOpts.paused = !detailOpts.paused;
      pauseBtn.setAttribute("aria-pressed", detailOpts.paused ? "true" : "false");
      pauseBtn.textContent = detailOpts.paused ? "RESUME" : "PAUSE";
      renderDetail(simTime);
    }
    function onDetailPrev() {
      detailIdx = mod(detailIdx - 1, PLATES.length);
      populateDetail();
      renderDetail(simTime);
    }
    function onDetailNext() {
      detailIdx = mod(detailIdx + 1, PLATES.length);
      populateDetail();
      renderDetail(simTime);
    }

    var pipHandlers = [];
    for (var pi = 0; pi < pipBtns.length; pi++) {
      (function (idx, buttonEl) {
        var fn = function () { jumpToPlate(idx); };
        pipHandlers.push({ el: buttonEl, fn: fn });
        buttonEl.addEventListener("click", fn);
      })(pi, pipBtns[pi]);
    }

    for (var si = 0; si < slotItems.length; si++) {
      slotItems[si].el.addEventListener("keydown", onPlateKeyDown);
    }

    prevBtn.addEventListener("click", onPrevClick);
    nextBtn.addEventListener("click", onNextClick);
    closeBtn.addEventListener("click", closeDetail);
    overlay.addEventListener("click", onOverlayClick);
    invertBtn.addEventListener("click", onInvertClick);
    regBtn.addEventListener("click", onRegClick);
    pauseBtn.addEventListener("click", onPauseClick);
    detailPrev.addEventListener("click", onDetailPrev);
    detailNext.addEventListener("click", onDetailNext);

    viewport.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    var ro = null;
    function onResize() {
      if (destroyed) return;
      measure();
      renderFrame(simTime);
    }
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(onResize);
      ro.observe(host);
    } else {
      window.addEventListener("resize", onResize);
    }

    // Initial measure & paint
    measure();
    renderFrame(simTime);
    startLoop();

    /* ---------- Public API ---------- */
    return {
      setActive: function (flag) {
        var next = Boolean(flag);
        if (next === active) return;
        active = next;
        if (active) {
          measure();
          renderFrame(simTime);
          startLoop();
        } else {
          stopLoop();
        }
      },
      setProgress: function (p) {
        var num = Number(p);
        if (!Number.isFinite(num)) num = 1;
        progress = clamp(num, 0, 1);
        renderFrame(simTime);
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        active = false;
        stopLoop();
        clearTimeout(wheelSnapTimer);
        if (ro) ro.disconnect();
        else window.removeEventListener("resize", onResize);

        prevBtn.removeEventListener("click", onPrevClick);
        nextBtn.removeEventListener("click", onNextClick);
        closeBtn.removeEventListener("click", closeDetail);
        overlay.removeEventListener("click", onOverlayClick);
        invertBtn.removeEventListener("click", onInvertClick);
        regBtn.removeEventListener("click", onRegClick);
        pauseBtn.removeEventListener("click", onPauseClick);
        detailPrev.removeEventListener("click", onDetailPrev);
        detailNext.removeEventListener("click", onDetailNext);

        for (var j = 0; j < pipHandlers.length; j++) {
          pipHandlers[j].el.removeEventListener("click", pipHandlers[j].fn);
        }
        for (var k = 0; k < slotItems.length; k++) {
          slotItems[k].el.removeEventListener("keydown", onPlateKeyDown);
        }
        viewport.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        viewport.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);

        host.replaceChildren();
      }
    };
  }

  window.mountGallery = mountGallery;
})();
