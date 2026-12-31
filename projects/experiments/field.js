/* EXPERIMENTS / 03 FIELD — Sculptural Magnetic Vortex & Filament Field
 * Classic offline script exposing window.makeField(canvas).
 * External rAF & external pointer contract: ZERO internal rAF or event listeners.
 */
(function () {
  "use strict";

  var BG_INK = "#141413";
  var CREAM = "#f5f0e5";
  var LIME = "#d5fa45";
  var ORANGE = "#ff582d";

  var TRAIL_LEN = 18;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makeField(canvas) {
    if (!canvas) throw new Error("makeField requires a canvas element");
    var ctx = canvas.getContext("2d");

    var destroyed = false;
    var W = 1280;
    var H = 720;
    var DPR = 1;
    var simTime = 0;

    // Two sculptural magnetic vortex poles
    var poleA = { x: 0, y: 0, homeX: 0, homeY: 0, strength: 1 };
    var poleB = { x: 0, y: 0, homeX: 0, homeY: 0, strength: -0.92 };
    var polarity = 1;
    var shock = 0;          // radial burst shockwave 0..1
    var shockRadius = 0;
    var fieldScale = 1;

    // External pointer state
    var ptr = {
      active: false,
      down: false,
      x: 0,
      y: 0
    };

    // Particles stored in flat typed arrays for fast smooth rendering
    var count = 1600;
    var px = null;
    var py = null;
    var pvx = null;
    var pvy = null;
    var page = null;
    var plife = null;
    var pkind = null; // 0 = cream, 1 = lime, 2 = orange
    var phead = null;
    var trX = null;   // count * TRAIL_LEN
    var trY = null;

    var seed = 42079;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    function placePoles() {
      var safeTop = H * 0.10;
      var safeBottom = H * 0.14;
      var cy = safeTop + (H - safeTop - safeBottom) * 0.5;
      var portrait = H > W * 1.05;

      if (portrait) {
        poleA.homeX = W * 0.5;
        poleA.homeY = cy - (H - safeTop - safeBottom) * 0.18;
        poleB.homeX = W * 0.5;
        poleB.homeY = cy + (H - safeTop - safeBottom) * 0.18;
      } else {
        poleA.homeX = W * 0.37;
        poleA.homeY = cy - Math.min(W, H) * 0.05;
        poleB.homeX = W * 0.63;
        poleB.homeY = cy + Math.min(W, H) * 0.05;
      }
      poleA.x = poleA.homeX;
      poleA.y = poleA.homeY;
      poleB.x = poleB.homeX;
      poleB.y = poleB.homeY;
      fieldScale = Math.min(W, H) * 0.00145;
    }

    function respawnParticle(i, scatterAll) {
      var cx = W * 0.5;
      var safeTop = H * 0.10;
      var safeBottom = H * 0.14;
      var cy = safeTop + (H - safeTop - safeBottom) * 0.5;
      var span = Math.max(W, H) * 0.56;

      var x, y;
      if (scatterAll || rand() < 0.72) {
        // Biased ring distribution around the dipole sculpture for strong poster composition
        var angle = rand() * Math.PI * 2;
        var rad = (0.14 + Math.pow(rand(), 0.72) * 0.86) * span * 0.78;
        var anchor = rand() < 0.5 ? poleA : poleB;
        if (rand() < 0.35) anchor = { x: cx, y: cy };
        x = anchor.x + Math.cos(angle) * rad * (W >= H ? 1.08 : 0.85);
        y = anchor.y + Math.sin(angle) * rad * (W >= H ? 0.72 : 1.02);
      } else {
        x = rand() * W;
        y = rand() * H;
      }

      px[i] = x;
      py[i] = y;
      pvx[i] = 0;
      pvy[i] = 0;
      page[i] = scatterAll ? rand() * 3.0 : 0;
      plife[i] = 2.6 + rand() * 3.8;
      phead[i] = 0;

      var base = i * TRAIL_LEN;
      for (var k = 0; k < TRAIL_LEN; k++) {
        trX[base + k] = x;
        trY[base + k] = y;
      }
    }

    function initParticles() {
      var isSmall = W * H < 420000;
      count = isSmall ? 1050 : 1700;
      px = new Float32Array(count);
      py = new Float32Array(count);
      pvx = new Float32Array(count);
      pvy = new Float32Array(count);
      page = new Float32Array(count);
      plife = new Float32Array(count);
      pkind = new Uint8Array(count);
      phead = new Uint8Array(count);
      trX = new Float32Array(count * TRAIL_LEN);
      trY = new Float32Array(count * TRAIL_LEN);

      seed = 42079;
      for (var i = 0; i < count; i++) {
        var roll = rand();
        // ~62% archival cream, ~30% acid chartreuse, ~8% surgical orange accent
        pkind[i] = roll < 0.62 ? 0 : (roll < 0.92 ? 1 : 2);
        respawnParticle(i, true);
      }
    }

    // Analytical magnetic dipole + swirl vortex + gentle harmonic flow
    function sampleField(x, y, t, out) {
      var soft = Math.pow(Math.max(46, Math.min(W, H) * 0.085), 2);
      var fx = 0;
      var fy = 0;

      // Pole A: swirling attractor/repulsor
      var ax = x - poleA.x;
      var ay = y - poleA.y;
      var ar2 = ax * ax + ay * ay + soft;
      var ar = Math.sqrt(ar2);
      var aMag = (38000 * polarity * poleA.strength) / ar2;
      // Tangential swirl + slight inward pull creates dramatic magnetic spirals
      fx += (-ay / ar) * aMag * 1.15 - (ax / ar) * Math.abs(aMag) * 0.16;
      fy += (ax / ar) * aMag * 1.15 - (ay / ar) * Math.abs(aMag) * 0.16;

      // Pole B: counter-rotating twin pole
      var bx = x - poleB.x;
      var by = y - poleB.y;
      var br2 = bx * bx + by * by + soft;
      var br = Math.sqrt(br2);
      var bMag = (34000 * polarity * poleB.strength) / br2;
      fx += (-by / br) * bMag * 1.18 + (bx / br) * Math.abs(bMag) * 0.11;
      fy += (bx / br) * bMag * 1.18 + (by / br) * Math.abs(bMag) * 0.11;

      // Gentle large-scale curl field so edges keep sweeping sculptural ribbons
      var nx = (x - W * 0.5) / Math.max(1, W * 0.5);
      var ny = (y - H * 0.5) / Math.max(1, H * 0.5);
      fx += Math.sin(ny * 2.4 + t * 0.35) * 32;
      fy += Math.cos(nx * 2.2 - t * 0.28) * 28;

      // Subtle hover magnet bend when pointer moves unpressed
      if (ptr.active && !ptr.down) {
        var mx = x - ptr.x;
        var my = y - ptr.y;
        var mr2 = mx * mx + my * my + soft * 0.55;
        var mr = Math.sqrt(mr2);
        var mForce = 22000 * polarity / mr2;
        fx += (-my / mr) * mForce * 0.9 - (mx / mr) * mForce * 0.28;
        fy += (mx / mr) * mForce * 0.9 - (my / mr) * mForce * 0.28;
      }

      // Active radial shockwave burst
      if (shock > 0.02) {
        var sx = x - W * 0.5;
        var sy = y - (H * 0.48);
        var sr = Math.hypot(sx, sy) || 1;
        var band = Math.exp(-Math.pow((sr - shockRadius) / (Math.min(W, H) * 0.18), 2));
        var push = shock * (220 + 680 * band);
        fx += (sx / sr) * push;
        fy += (sy / sr) * push;
      }

      out.x = fx;
      out.y = fy;
    }

    var tmpF = { x: 0, y: 0 };

    function stepSim(dt, t) {
      // Ease poles smoothly toward pointer (when dragging) or home positions
      var lerpRate = 1 - Math.exp(-dt * 8.5);
      if (ptr.down) {
        poleA.x += (ptr.x - poleA.x) * lerpRate;
        poleA.y += (ptr.y - poleA.y) * lerpRate;
        poleA.strength = 1.45;
      } else {
        var driftX = Math.sin(t * 0.42) * Math.min(W, H) * 0.032;
        var driftY = Math.cos(t * 0.34) * Math.min(W, H) * 0.024;
        poleA.x += (poleA.homeX + driftX - poleA.x) * lerpRate * 0.5;
        poleA.y += (poleA.homeY + driftY - poleA.y) * lerpRate * 0.5;
        poleA.strength += (1.0 - poleA.strength) * lerpRate * 0.4;
      }

      var bDriftX = Math.cos(t * 0.38) * Math.min(W, H) * 0.03;
      var bDriftY = Math.sin(t * 0.46) * Math.min(W, H) * 0.022;
      poleB.x += (poleB.homeX + bDriftX - poleB.x) * lerpRate * 0.45;
      poleB.y += (poleB.homeY + bDriftY - poleB.y) * lerpRate * 0.45;

      if (shock > 0.001) {
        shockRadius += dt * Math.max(W, H) * 1.15;
        shock *= Math.pow(0.14, dt);
      } else {
        shock = 0;
      }

      var maxSpeed = (shock > 0.15 ? 460 : 210) * Math.max(0.75, fieldScale);
      var pad = 42;

      for (var i = 0; i < count; i++) {
        sampleField(px[i], py[i], t, tmpF);
        var flen = Math.hypot(tmpF.x, tmpF.y) || 1;
        var sp = Math.min(maxSpeed, Math.max(42, flen * 1.45));
        var tx = (tmpF.x / flen) * sp;
        var ty = (tmpF.y / flen) * sp;

        var blend = shock > 0.2 ? 0.36 : 0.22;
        pvx[i] += (tx - pvx[i]) * blend;
        pvy[i] += (ty - pvy[i]) * blend;

        px[i] += pvx[i] * dt;
        py[i] += pvy[i] * dt;
        page[i] += dt;

        var h = (phead[i] + 1) % TRAIL_LEN;
        phead[i] = h;
        var base = i * TRAIL_LEN;
        trX[base + h] = px[i];
        trY[base + h] = py[i];

        if (
          page[i] > plife[i] ||
          px[i] < -pad || px[i] > W + pad ||
          py[i] < -pad || py[i] > H + pad
        ) {
          respawnParticle(i, false);
        }
      }
    }

    function render() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      // Pure deep matte #141413 background (NO blurry sci-fi glow / HUD chrome)
      ctx.fillStyle = BG_INK;
      ctx.fillRect(0, 0, W, H);

      // Layer 1: Precision Swiss Magnetic Needle Lattice
      var cell = W >= H ? Math.max(42, Math.round(W / 26)) : Math.max(36, Math.round(W / 11));
      var cols = Math.floor(W / cell);
      var rows = Math.floor(H / cell);
      var ox = (W - (cols - 1) * cell) * 0.5;
      var oy = (H - (rows - 1) * cell) * 0.5;
      var tickHalf = cell * 0.24;

      ctx.lineCap = "round";
      for (var r = 0; r < rows; r++) {
        var gy = oy + r * cell;
        for (var c = 0; c < cols; c++) {
          var gx = ox + c * cell;
          sampleField(gx, gy, simTime, tmpF);
          var mag = Math.hypot(tmpF.x, tmpF.y) || 1;
          var ux = tmpF.x / mag;
          var uy = tmpF.y / mag;
          var norm = clamp(mag / 210, 0, 1);

          if (norm > 0.68 || shock > 0.35) {
            ctx.strokeStyle = shock > 0.4 && norm > 0.55 ? ORANGE : LIME;
            ctx.globalAlpha = 0.26 + norm * 0.36;
            ctx.lineWidth = 1.25;
          } else {
            ctx.strokeStyle = CREAM;
            ctx.globalAlpha = 0.08 + norm * 0.20;
            ctx.lineWidth = 0.85;
          }

          var len = tickHalf * (0.65 + norm * 0.55);
          ctx.beginPath();
          ctx.moveTo(gx - ux * len, gy - uy * len);
          ctx.lineTo(gx + ux * len, gy + uy * len);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Layer 1B: Continuous Sculpted Magnetic Stream-Ribbons (bold Swiss vortex curves!)
      var numSeeds = W >= H ? 68 : 48;
      var streamSteps = 44;
      var stepLen = Math.max(8, Math.min(W, H) * 0.0145);
      var rings = [
        { pole: poleA, r: Math.min(W, H) * 0.095, n: Math.round(numSeeds * 0.42), color: LIME, alpha: 0.42, lw: 1.35 },
        { pole: poleB, r: Math.min(W, H) * 0.115, n: Math.round(numSeeds * 0.38), color: CREAM, alpha: 0.24, lw: 1.05 },
        { pole: poleA, r: Math.min(W, H) * 0.24, n: Math.round(numSeeds * 0.20), color: ORANGE, alpha: 0.34, lw: 1.15 }
      ];
      ctx.lineJoin = "round";
      for (var rg = 0; rg < rings.length; rg++) {
        var rDef = rings[rg];
        ctx.strokeStyle = rDef.color;
        ctx.globalAlpha = shock > 0.25 ? Math.min(0.85, rDef.alpha * 1.65) : rDef.alpha;
        ctx.lineWidth = rDef.lw;
        ctx.beginPath();
        for (var si = 0; si < rDef.n; si++) {
          var ang = (si / rDef.n) * Math.PI * 2 + simTime * 0.08 * (rg % 2 ? -1 : 1);
          var sx = rDef.pole.x + Math.cos(ang) * rDef.r;
          var sy = rDef.pole.y + Math.sin(ang) * rDef.r;
          ctx.moveTo(sx, sy);
          for (var st = 0; st < streamSteps; st++) {
            sampleField(sx, sy, simTime, tmpF);
            var sm = Math.hypot(tmpF.x, tmpF.y) || 1;
            sx += (tmpF.x / sm) * stepLen;
            sy += (tmpF.y / sm) * stepLen;
            ctx.lineTo(sx, sy);
            if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) break;
          }
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Layer 2: Dense Sculpted Flow Filaments (3 passes by color for razor speed & crispness)
      var colors = [CREAM, LIME, ORANGE];
      var widths = [1.1, 1.45, 1.65];
      var alphas = [0.68, 0.92, 0.95];

      for (var kind = 0; kind < 3; kind++) {
        ctx.strokeStyle = colors[kind];
        ctx.lineWidth = widths[kind];
        ctx.globalAlpha = alphas[kind];
        ctx.beginPath();

        for (var i = 0; i < count; i++) {
          if (pkind[i] !== kind) continue;
          var lifeNorm = page[i] / plife[i];
          if (lifeNorm < 0.04 || lifeNorm > 0.96) continue;

          var base = i * TRAIL_LEN;
          var head = phead[i];
          var tailIdx = (head + 1) % TRAIL_LEN;
          ctx.moveTo(trX[base + tailIdx], trY[base + tailIdx]);
          for (var s = 2; s <= TRAIL_LEN; s++) {
            var idx = (head + s) % TRAIL_LEN;
            ctx.lineTo(trX[base + idx], trY[base + idx]);
          }
        }
        ctx.stroke();
      }

      // Bright crisp spark tips on lime & orange filaments for tactile poster depth
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = CREAM;
      for (var j = 0; j < count; j += 3) {
        if (pkind[j] === 0) continue;
        ctx.fillRect(px[j] - 0.9, py[j] - 0.9, 1.8, 1.8);
      }

      // Layer 3: Expanding graphic shockwave ring on burst() (sharp flat Swiss line, no neon blur)
      if (shock > 0.04) {
        ctx.strokeStyle = LIME;
        ctx.globalAlpha = clamp(shock * 0.75, 0, 0.75);
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.48, shockRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Layer 4: Minimal Solid Geometric Pole Anchors (zero HUD sci-fi reticles)
      ctx.globalAlpha = 1;
      function drawPole(p, color) {
        ctx.strokeStyle = CREAM;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = BG_INK;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      drawPole(poleA, polarity > 0 ? LIME : ORANGE);
      drawPole(poleB, polarity > 0 ? ORANGE : LIME);
    }

    function warmUp() {
      // Pre-integrate 36 steps so Frame 0 is immediately a sweeping, full-trailed magnetic vortex sculpture
      for (var w = 0; w < 36; w++) {
        stepSim(0.025, w * 0.025);
      }
    }

    /* ---------- Public API ---------- */
    return {
      resize: function (w, h, dpr) {
        if (destroyed) return;
        W = Math.max(1, Number(w) || 800);
        H = Math.max(1, Number(h) || 600);
        DPR = clamp(Number(dpr) || 1, 1, 2);
        canvas.width = Math.max(1, Math.round(W * DPR));
        canvas.height = Math.max(1, Math.round(H * DPR));
        placePoles();
        initParticles();
        warmUp();
        render();
      },
      frame: function (dt, t) {
        if (destroyed) return;
        var step = clamp(Number(dt) || 0, 0, 0.04);
        if (Number.isFinite(t)) simTime = t;
        else simTime += step;

        if (step > 0) {
          stepSim(step, simTime);
        }
        render();
      },
      pointer: function (kind, x, y) {
        if (destroyed) return;
        var nx = Number(x) || 0;
        var ny = Number(y) || 0;

        if (kind === "down") {
          ptr.active = true;
          ptr.down = true;
          ptr.x = nx;
          ptr.y = ny;
        } else if (kind === "move") {
          ptr.active = true;
          ptr.x = nx;
          ptr.y = ny;
        } else if (kind === "up") {
          ptr.down = false;
        } else if (kind === "leave") {
          ptr.active = false;
          ptr.down = false;
        }
      },
      burst: function () {
        if (destroyed) return;
        // Bold polarity flip + radial electromagnetic shockwave
        polarity *= -1;
        shock = 1.0;
        shockRadius = 18;
        // Kick filaments tangentially & radially for an instant visible burst
        var cx = W * 0.5;
        var cy = H * 0.48;
        for (var i = 0; i < count; i++) {
          var dx = px[i] - cx;
          var dy = py[i] - cy;
          var d = Math.hypot(dx, dy) || 1;
          pvx[i] += (dx / d) * 260 + (-dy / d) * polarity * 160;
          pvy[i] += (dy / d) * 260 + (dx / d) * polarity * 160;
        }
      },
      reset: function () {
        if (destroyed) return;
        polarity = 1;
        shock = 0;
        shockRadius = 0;
        ptr.down = false;
        placePoles();
        initParticles();
        warmUp();
        render();
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        px = py = pvx = pvy = page = plife = pkind = phead = trX = trY = null;
      }
    };
  }

  window.makeField = makeField;
})();
