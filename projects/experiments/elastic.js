/* EXPERIMENTS / 02 ELASTIC — Pure Vanilla Verlet Silkscreen Tapestry
 * Classic offline script exposing window.makeElastic(canvas).
 * External rAF & external pointer contract: ZERO internal rAF or event listeners.
 */
(function () {
  "use strict";

  var BG_ORANGE = "#ff582d";
  var INK = "#141413";
  var CREAM = "#f5f0e5";

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makeElastic(canvas) {
    if (!canvas) throw new Error("makeElastic requires a canvas element");
    var ctx = canvas.getContext("2d");

    var destroyed = false;
    var W = 1280;
    var H = 720;
    var DPR = 1;

    var cols = 20;
    var rows = 14;
    var spacingX = 40;
    var spacingY = 40;
    var originX = 0;
    var originY = 0;
    var clothW = 0;
    var clothH = 0;

    var points = [];
    var links = [];
    var quads = [];

    // Offscreen Swiss poster texture canvas
    var texCanvas = null;
    var texW = 0;
    var texH = 0;

    // External pointer state (CSS px)
    var ptr = {
      active: false,
      down: false,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      grabbed: []
    };

    // Burst wind-blast state
    var burstEnergy = 0;
    var burstPhase = 0;
    var burstDir = 1;
    var tearFlash = 0;
    var simTime = 0;

    function buildPosterTexture(pw, ph) {
      var scale = Math.min(2, Math.max(1, DPR));
      var tw = Math.max(320, Math.round(pw * scale));
      var th = Math.max(240, Math.round(ph * scale));
      if (!texCanvas) {
        texCanvas = document.createElement("canvas");
      }
      texCanvas.width = tw;
      texCanvas.height = th;
      texW = tw;
      texH = th;

      var tctx = texCanvas.getContext("2d");
      tctx.fillStyle = CREAM;
      tctx.fillRect(0, 0, tw, th);

      // Bold Swiss checkerboard grid (always even/balanced proportions)
      var tileCols = pw >= ph ? 10 : 8;
      var tileRows = Math.max(6, Math.round(tileCols * (ph / pw)));
      if (tileRows % 2 !== 0) tileRows += 1;
      var cw = tw / tileCols;
      var ch = th / tileRows;

      for (var r = 0; r < tileRows; r++) {
        for (var c = 0; c < tileCols; c++) {
          tctx.fillStyle = (r + c) % 2 === 0 ? INK : CREAM;
          tctx.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.ceil(cw) + 1, Math.ceil(ch) + 1);
        }
      }

      // Crisp inner matte border frame
      var frameW = Math.max(6, Math.round(Math.min(tw, th) * 0.022));
      tctx.strokeStyle = INK;
      tctx.lineWidth = frameW * 1.4;
      tctx.strokeRect(frameW * 0.7, frameW * 0.7, tw - frameW * 1.4, th - frameW * 1.4);

      // Central monumental Swiss poster band with ELASTIC display mark
      var bandH = th * (pw >= ph ? 0.34 : 0.25);
      var bandY = (th - bandH) * 0.5;
      tctx.fillStyle = INK;
      tctx.fillRect(0, bandY, tw, bandH);

      // Thin crisp cream rules framing the band
      var ruleH = Math.max(3, Math.round(th * 0.008));
      tctx.fillStyle = CREAM;
      tctx.fillRect(0, bandY + ruleH * 1.6, tw, ruleH);
      tctx.fillRect(0, bandY + bandH - ruleH * 2.6, tw, ruleH);

      // Monumental geometric orange-red registration dot + cross mark left/right
      var discR = bandH * 0.13;
      if (pw >= ph) {
        tctx.fillStyle = BG_ORANGE;
        tctx.beginPath();
        tctx.arc(tw * 0.085, bandY + bandH * 0.5, discR, 0, Math.PI * 2);
        tctx.fill();
        tctx.beginPath();
        tctx.arc(tw * 0.915, bandY + bandH * 0.5, discR, 0, Math.PI * 2);
        tctx.fill();

        tctx.strokeStyle = INK;
        tctx.lineWidth = Math.max(2, discR * 0.2);
        tctx.beginPath();
        tctx.moveTo(tw * 0.085 - discR * 0.6, bandY + bandH * 0.5);
        tctx.lineTo(tw * 0.085 + discR * 0.6, bandY + bandH * 0.5);
        tctx.moveTo(tw * 0.085, bandY + bandH * 0.5 - discR * 0.6);
        tctx.lineTo(tw * 0.085, bandY + bandH * 0.5 + discR * 0.6);
        tctx.stroke();

        tctx.beginPath();
        tctx.moveTo(tw * 0.915 - discR * 0.6, bandY + bandH * 0.5);
        tctx.lineTo(tw * 0.915 + discR * 0.6, bandY + bandH * 0.5);
        tctx.moveTo(tw * 0.915, bandY + bandH * 0.5 - discR * 0.6);
        tctx.lineTo(tw * 0.915, bandY + bandH * 0.5 + discR * 0.6);
        tctx.stroke();
      }

      // Giant ELASTIC graphic wordmark printed across the cloth
      var fontSize = Math.round(Math.min(bandH * 0.72, tw * (pw >= ph ? 0.195 : 0.24)));
      tctx.fillStyle = CREAM;
      tctx.font = "900 " + fontSize + "px Anton, Impact, 'Arial Black', sans-serif";
      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.fillText("ELASTIC", tw * 0.5, bandY + bandH * 0.53);

      // Bold orange-red corner accent triangles (Swiss experimental graphic toy cue)
      var cornerS = Math.min(tw, th) * 0.105;
      tctx.fillStyle = BG_ORANGE;
      tctx.beginPath();
      tctx.moveTo(0, th);
      tctx.lineTo(cornerS, th);
      tctx.lineTo(0, th - cornerS);
      tctx.closePath();
      tctx.fill();

      tctx.beginPath();
      tctx.moveTo(tw, th);
      tctx.lineTo(tw - cornerS, th);
      tctx.lineTo(tw, th - cornerS);
      tctx.closePath();
      tctx.fill();

      // Bold circular stencil emblem in bottom checkerboard zone
      var symR = Math.min(tw, th) * 0.068;
      var symY = bandY + bandH + (th - (bandY + bandH)) * 0.5;
      tctx.fillStyle = BG_ORANGE;
      tctx.beginPath();
      tctx.arc(tw * 0.5, symY, symR, 0, Math.PI * 2);
      tctx.fill();
      tctx.fillStyle = INK;
      tctx.beginPath();
      tctx.arc(tw * 0.5, symY, symR * 0.42, 0, Math.PI * 2);
      tctx.fill();

      // Subtle top geometric bar stripes matching hanging grommets
      var topY = bandY * 0.5;
      tctx.strokeStyle = BG_ORANGE;
      tctx.lineWidth = Math.max(4, th * 0.018);
      tctx.beginPath();
      tctx.moveTo(tw * 0.28, topY);
      tctx.lineTo(tw * 0.72, topY);
      tctx.stroke();

      // Subtle archival silkscreen ink grain specks
      tctx.fillStyle = "rgba(245, 240, 229, 0.045)";
      var seed = 1337;
      for (var i = 0; i < 420; i++) {
        seed = (seed * 16807) % 2147483647;
        var gx = (seed / 2147483647) * tw;
        seed = (seed * 16807) % 2147483647;
        var gy = (seed / 2147483647) * th;
        tctx.fillRect(gx, gy, 2, 2);
      }
    }

    function initCloth() {
      var portrait = H > W * 1.05;
      var safeTop = H * 0.115;
      var safeBottom = Math.max(H * 0.155, portrait && W <= 740 ? 149 : H <= 540 ? 89 : 112);
      if (H <= 540) safeTop = 53;
      var availW = W * (portrait ? 0.84 : 0.74);
      var availH = (H - safeTop - safeBottom) * (portrait ? 0.82 : 0.86);

      // Balanced tapestry proportions
      if (portrait) {
        clothW = Math.min(availW, availH * 0.82);
        clothH = Math.min(availH, clothW * 1.24);
        cols = 14;
        rows = 16;
      } else {
        clothW = Math.min(availW, availH * 1.56);
        clothH = Math.min(availH, clothW * 0.68);
        cols = 20;
        rows = 13;
      }

      originX = (W - clothW) * 0.5;
      originY = safeTop + ((H - safeTop - safeBottom) - clothH) * 0.44;
      spacingX = clothW / (cols - 1);
      spacingY = clothH / (rows - 1);

      points = [];
      links = [];
      quads = [];

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var u = c / (cols - 1);
          var v = r / (rows - 1);
          var x = originX + c * spacingX;
          var y = originY + r * spacingY;
          // Pin the top edge with natural evenly-spaced gallery hangers (avoid double grommet near right edge)
          var pinStep = portrait ? 3 : 3;
          var pinned = r === 0 && (c === 0 || c === cols - 1 || (c % pinStep === 0 && c < cols - 2));
          // Give initial sculptural drape wave so Frame 0 already looks like an award-winning poster!
          var drapeX = Math.sin(v * Math.PI * 1.05) * (u - 0.5) * -clothW * 0.045 +
                       Math.sin(v * 3.1 + u * 2.2) * spacingX * 0.22 * v;
          var drapeY = Math.sin(u * Math.PI) * v * spacingY * 0.34;
          points.push({
            x: x + drapeX,
            y: y + drapeY,
            ox: x + drapeX - Math.sin(u * Math.PI) * v * 0.35,
            oy: y + drapeY,
            u: u,
            v: v,
            pinned: pinned,
            pinX: x,
            pinY: y
          });
        }
      }

      function idx(c, r) { return r * cols + c; }

      // Structural horizontal & vertical links
      for (var r2 = 0; r2 < rows; r2++) {
        for (var c2 = 0; c2 < cols; c2++) {
          if (c2 < cols - 1) {
            links.push({
              a: idx(c2, r2),
              b: idx(c2 + 1, r2),
              rest: spacingX,
              stiff: 0.96,
              structural: true,
              torn: false
            });
          }
          if (r2 < rows - 1) {
            links.push({
              a: idx(c2, r2),
              b: idx(c2, r2 + 1),
              rest: spacingY,
              stiff: 0.96,
              structural: true,
              torn: false
            });
          }
        }
      }

      // Soft shear links (keep fabric supple & prevent square collapse)
      var diag = Math.hypot(spacingX, spacingY);
      for (var r3 = 0; r3 < rows - 1; r3++) {
        for (var c3 = 0; c3 < cols - 1; c3++) {
          links.push({
            a: idx(c3, r3),
            b: idx(c3 + 1, r3 + 1),
            rest: diag,
            stiff: 0.36,
            structural: false,
            torn: false
          });
          links.push({
            a: idx(c3 + 1, r3),
            b: idx(c3, r3 + 1),
            rest: diag,
            stiff: 0.36,
            structural: false,
            torn: false
          });
        }
      }

      // Build quad lookup referencing the exact structural links around each cell
      // Fast map via edge keys
      var linkMap = {};
      for (var li = 0; li < links.length; li++) {
        var lk = links[li];
        if (!lk.structural) continue;
        var k = lk.a < lk.b ? lk.a + "_" + lk.b : lk.b + "_" + lk.a;
        linkMap[k] = lk;
      }
      function getStruct(i1, i2) {
        return linkMap[i1 < i2 ? i1 + "_" + i2 : i2 + "_" + i1];
      }

      for (var qr = 0; qr < rows - 1; qr++) {
        for (var qc = 0; qc < cols - 1; qc++) {
          var i00 = idx(qc, qr);
          var i10 = idx(qc + 1, qr);
          var i01 = idx(qc, qr + 1);
          var i11 = idx(qc + 1, qr + 1);
          quads.push({
            i00: i00, i10: i10, i01: i01, i11: i11,
            top: getStruct(i00, i10),
            bot: getStruct(i01, i11),
            left: getStruct(i00, i01),
            right: getStruct(i10, i11)
          });
        }
      }

      buildPosterTexture(clothW, clothH);

      // Gentle pre-settle so Frame 0 drapes naturally without stiff grid look
      for (var s = 0; s < 10; s++) {
        stepPhysics(0.016, s * 0.016);
      }
      burstEnergy = 0;
      tearFlash = 0;
    }

    function segDist(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var len2 = dx * dx + dy * dy;
      if (len2 < 0.001) return Math.hypot(px - x1, py - y1);
      var t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function stepPhysics(dt, t) {
      var gravity = 760;
      var damping = 0.986;
      var dt2 = dt * dt;

      if (burstEnergy > 0.001) {
        burstPhase += dt * 11.5;
        burstEnergy *= Math.pow(0.24, dt);
      } else {
        burstEnergy = 0;
      }
      if (tearFlash > 0) tearFlash = Math.max(0, tearFlash - dt * 2.8);

      // Verlet integration + sculptural ambient breeze + burst whip wave
      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        if (p.pinned) {
          p.x = p.pinX;
          p.y = p.pinY;
          p.ox = p.pinX;
          p.oy = p.pinY;
          continue;
        }
        var vx = (p.x - p.ox) * damping;
        var vy = (p.y - p.oy) * damping;
        p.ox = p.x;
        p.oy = p.y;

        // Ambient gallery breeze (gentle sinusoidal billow)
        var windX = Math.sin(t * 1.45 + p.v * 3.8 + p.u * 2.4) * (105 + 125 * p.v);
        var windY = Math.cos(t * 1.15 + p.u * 4.2) * 32 * p.v;

        // Dramatic burst billow & traveling wave across fabric
        if (burstEnergy > 0.01) {
          var wave = Math.sin(p.u * Math.PI * 2.6 - burstPhase) * 0.5 + 0.5;
          windX += burstDir * burstEnergy * (980 + 1100 * wave) * (0.35 + p.v * 0.85);
          windY -= burstEnergy * (1550 + 950 * Math.cos(p.u * Math.PI * 2.1 + burstPhase)) * (0.25 + p.v);
        }

        // Unpressed hover wake ripples fabric gracefully
        if (ptr.active && !ptr.down) {
          var dx = p.x - ptr.x;
          var dy = p.y - ptr.y;
          var d = Math.hypot(dx, dy);
          var rWake = 88;
          if (d < rWake && d > 0.5) {
            var k = (1 - d / rWake) * 0.9;
            vx += ptr.vx * k * dt * 22 + (dx / d) * k * 1.1;
            vy += ptr.vy * k * dt * 22 + (dy / d) * k * 1.1;
          }
        }

        p.x += vx + windX * dt2;
        p.y += vy + (gravity + windY) * dt2;
      }

      // Direct grab & stretch
      if (ptr.down && ptr.grabbed.length) {
        for (var g = 0; g < ptr.grabbed.length; g++) {
          var gp = ptr.grabbed[g];
          var pt = points[gp.i];
          if (!pt || pt.pinned) continue;
          var tx = ptr.x + gp.dx;
          var ty = ptr.y + gp.dy;
          pt.x += (tx - pt.x) * gp.w;
          pt.y += (ty - pt.y) * gp.w;
        }
      }

      // Constraint solver (5 iterations for crisp woven elasticity)
      var tearRatio = 3.1;
      var fastSlash = ptr.down && Math.hypot(ptr.vx, ptr.vy) > 980;
      for (var iter = 0; iter < 5; iter++) {
        for (var li = 0; li < links.length; li++) {
          var lk = links[li];
          if (lk.torn) continue;
          var a = points[lk.a];
          var b = points[lk.b];
          var dx2 = b.x - a.x;
          var dy2 = b.y - a.y;
          var dist = Math.hypot(dx2, dy2) || 0.0001;

          // Tear structural link on fast slash or extreme overstretch
          if (iter === 0 && lk.structural && !(a.pinned && b.pinned)) {
            if (dist > lk.rest * tearRatio) {
              lk.torn = true;
              tearFlash = 1;
              continue;
            }
            if (fastSlash) {
              var sd = segDist(ptr.x, ptr.y, a.x, a.y, b.x, b.y);
              if (sd < Math.min(spacingX, spacingY) * 0.48) {
                lk.torn = true;
                tearFlash = 1;
                continue;
              }
            }
          }

          var diff = ((dist - lk.rest) / dist) * lk.stiff;
          if (a.pinned && b.pinned) continue;
          if (a.pinned) {
            b.x -= dx2 * diff;
            b.y -= dy2 * diff;
          } else if (b.pinned) {
            a.x += dx2 * diff;
            a.y += dy2 * diff;
          } else {
            var half = diff * 0.5;
            a.x += dx2 * half;
            a.y += dy2 * half;
            b.x -= dx2 * half;
            b.y -= dy2 * half;
          }
        }
      }

      // Soft viewport clamp so extreme bursts keep fabric visible
      for (var ci = 0; ci < points.length; ci++) {
        var cp = points[ci];
        if (cp.pinned) continue;
        cp.x = clamp(cp.x, -W * 0.08, W * 1.08);
        cp.y = clamp(cp.y, H * 0.03, H * 0.96);
      }

      // Decay pointer velocity smoothly
      ptr.vx *= Math.pow(0.02, dt);
      ptr.vy *= Math.pow(0.02, dt);
    }

    function drawTexturedTriangle(p0, p1, p2, u0, v0, u1, v1, u2, v2) {
      // Slightly expand triangle clip outward (~0.65px) to eliminate Canvas 2D subpixel hairline seams
      var cx = (p0.x + p1.x + p2.x) / 3;
      var cy = (p0.y + p1.y + p2.y) / 3;
      function pad(pt) {
        var dx = pt.x - cx;
        var dy = pt.y - cy;
        var l = Math.hypot(dx, dy) || 1;
        return { x: pt.x + (dx / l) * 0.65, y: pt.y + (dy / l) * 0.65 };
      }
      var q0 = pad(p0), q1 = pad(p1), q2 = pad(p2);

      var sx0 = u0 * texW, sy0 = v0 * texH;
      var sx1 = u1 * texW, sy1 = v1 * texH;
      var sx2 = u2 * texW, sy2 = v2 * texH;

      var dsx1 = sx1 - sx0, dsy1 = sy1 - sy0;
      var dsx2 = sx2 - sx0, dsy2 = sy2 - sy0;
      var denom = dsx1 * dsy2 - dsx2 * dsy1;
      if (Math.abs(denom) < 0.001) return;

      var ddx1 = p1.x - p0.x, ddy1 = p1.y - p0.y;
      var ddx2 = p2.x - p0.x, ddy2 = p2.y - p0.y;

      var m11 = (ddx1 * dsy2 - ddx2 * dsy1) / denom;
      var m12 = (ddy1 * dsy2 - ddy2 * dsy1) / denom;
      var m21 = (dsx1 * ddx2 - dsx2 * ddx1) / denom;
      var m22 = (dsx1 * ddy2 - dsx2 * ddy1) / denom;
      var dx = p0.x - m11 * sx0 - m21 * sy0;
      var dy = p0.y - m12 * sx0 - m22 * sy0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(q0.x, q0.y);
      ctx.lineTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.closePath();
      ctx.clip();
      ctx.transform(m11, m12, m21, m22, dx, dy);
      ctx.drawImage(texCanvas, 0, 0);
      ctx.restore();
    }

    function render() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      // Solid Swiss signal orange-red ground (no gradients, no sci-fi glow)
      ctx.fillStyle = BG_ORANGE;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural wall crosshairs (Swiss exhibition print cue, zero text)
      var markS = 14;
      var mx1 = Math.max(20, originX - 34);
      var mx2 = Math.min(W - 20, originX + clothW + 34);
      var my1 = Math.max(H * 0.11, originY - 8);
      var my2 = Math.min(H * 0.85, originY + clothH + 22);
      ctx.strokeStyle = "rgba(20, 20, 19, 0.22)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      [[mx1, my1], [mx2, my1], [mx1, my2], [mx2, my2]].forEach(function (pt) {
        ctx.moveTo(pt[0] - markS * 0.5, pt[1]);
        ctx.lineTo(pt[0] + markS * 0.5, pt[1]);
        ctx.moveTo(pt[0], pt[1] - markS * 0.5);
        ctx.lineTo(pt[0], pt[1] + markS * 0.5);
      });
      ctx.stroke();

      // Physical cast shadow on the orange wall behind the cloth
      var shadowOx = 16;
      var shadowOy = 22;
      ctx.fillStyle = "rgba(20, 20, 19, 0.23)";
      ctx.beginPath();
      for (var si = 0; si < quads.length; si++) {
        var sq = quads[si];
        if (sq.top.torn && sq.bot.torn && sq.left.torn && sq.right.torn) continue;
        if (sq.top.torn || sq.left.torn || sq.right.torn || sq.bot.torn) continue;
        var a = points[sq.i00], b = points[sq.i10], c = points[sq.i11], d = points[sq.i01];
        ctx.moveTo(a.x + shadowOx, a.y + shadowOy);
        ctx.lineTo(b.x + shadowOx, b.y + shadowOy);
        ctx.lineTo(c.x + shadowOx, c.y + shadowOy);
        ctx.lineTo(d.x + shadowOx, d.y + shadowOy);
        ctx.closePath();
      }
      ctx.fill();

      // Render seamless affine-mapped printed cloth quads
      var restArea = spacingX * spacingY;
      for (var qi = 0; qi < quads.length; qi++) {
        var q = quads[qi];
        // Hide quad cleanly when any surrounding structural seam is torn
        if (q.top.torn || q.bot.torn || q.left.torn || q.right.torn) continue;

        var p00 = points[q.i00];
        var p10 = points[q.i10];
        var p01 = points[q.i01];
        var p11 = points[q.i11];

        drawTexturedTriangle(p00, p10, p11, p00.u, p00.v, p10.u, p10.v, p11.u, p11.v);
        drawTexturedTriangle(p00, p11, p01, p00.u, p00.v, p11.u, p11.v, p01.u, p01.v);

        // Real fold-compression shading (sum absolute areas of both triangles so they never cancel!)
        var a1 = Math.abs((p10.x - p00.x) * (p11.y - p00.y) - (p11.x - p00.x) * (p10.y - p00.y)) * 0.5;
        var a2 = Math.abs((p11.x - p00.x) * (p01.y - p00.y) - (p01.x - p00.x) * (p11.y - p00.y)) * 0.5;
        var area = a1 + a2;
        var ratio = area / restArea;
        if (ratio < 0.94) {
          var shade = clamp((0.94 - ratio) * 0.9, 0, 0.32);
          ctx.fillStyle = "rgba(10, 9, 8, " + shade.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y);
          ctx.lineTo(p10.x, p10.y);
          ctx.lineTo(p11.x, p11.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.closePath();
          ctx.fill();
        } else if (ratio > 1.07) {
          var sheen = clamp((ratio - 1.07) * 0.32, 0, 0.14);
          ctx.fillStyle = "rgba(245, 240, 229, " + sheen.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y);
          ctx.lineTo(p10.x, p10.y);
          ctx.lineTo(p11.x, p11.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Draw crisp black hanging gallery rod along top pinned edge
      var rodPad = Math.max(16, W * 0.025);
      var rodY = originY - 5;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(5, Math.min(8, H * 0.009));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(originX - rodPad, rodY);
      ctx.lineTo(originX + clothW + rodPad, rodY);
      ctx.stroke();

      // End-caps on rod
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(originX - rodPad, rodY, 3.2, 0, Math.PI * 2);
      ctx.arc(originX + clothW + rodPad, rodY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Industrial grommet rings at every pinned hanger node
      for (var pi = 0; pi < cols; pi++) {
        var hp = points[pi];
        if (!hp.pinned) continue;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(hp.pinX, rodY);
        ctx.lineTo(hp.pinX, hp.pinY + 3);
        ctx.stroke();

        ctx.fillStyle = CREAM;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hp.pinX, hp.pinY + 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Crisp black thread ticks along any torn edges for tactile realism
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var ti = 0; ti < links.length; ti++) {
        var tl = links[ti];
        if (!tl.structural || !tl.torn) continue;
        var pa = points[tl.a];
        var pb = points[tl.b];
        var dx = pb.x - pa.x;
        var dy = pb.y - pa.y;
        var dl = Math.hypot(dx, dy) || 1;
        var ux = dx / dl, uy = dy / dl;
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pa.x + ux * 7, pa.y + uy * 7);
        ctx.moveTo(pb.x, pb.y);
        ctx.lineTo(pb.x - ux * 7, pb.y - uy * 7);
      }
      ctx.stroke();

      // Subtle tactile grab ring when actively pulling cloth
      if (ptr.down && ptr.grabbed.length) {
        ctx.strokeStyle = tearFlash > 0.2 ? CREAM : INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 12, 0, Math.PI * 2);
        ctx.stroke();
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
        initCloth();
        render();
      },
      frame: function (dt, t) {
        if (destroyed) return;
        var step = clamp(Number(dt) || 0, 0, 0.04);
        if (Number.isFinite(t)) simTime = t;
        else simTime += step;

        if (step > 0) {
          stepPhysics(step, simTime);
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
          ptr.x = ptr.px = nx;
          ptr.y = ptr.py = ny;
          ptr.vx = 0;
          ptr.vy = 0;
          ptr.grabbed = [];
          var grabR = Math.max(58, Math.min(spacingX, spacingY) * 1.85);
          for (var i = 0; i < points.length; i++) {
            var p = points[i];
            if (p.pinned) continue;
            var d = Math.hypot(p.x - nx, p.y - ny);
            if (d < grabR) {
              ptr.grabbed.push({
                i: i,
                dx: p.x - nx,
                dy: p.y - ny,
                w: 0.42 + (1 - d / grabR) * 0.48
              });
            }
          }
        } else if (kind === "move") {
          if (ptr.active) {
            ptr.vx = clamp((nx - ptr.x) * 60, -2600, 2600);
            ptr.vy = clamp((ny - ptr.y) * 60, -2600, 2600);
          }
          ptr.px = ptr.x;
          ptr.py = ptr.y;
          ptr.x = nx;
          ptr.y = ny;
          ptr.active = true;
        } else if (kind === "up") {
          ptr.down = false;
          ptr.grabbed = [];
        } else if (kind === "leave") {
          ptr.active = false;
          ptr.down = false;
          ptr.grabbed = [];
          ptr.vx = 0;
          ptr.vy = 0;
        }
      },
      burst: function () {
        if (destroyed) return;
        burstEnergy = 0.98;
        burstDir = -burstDir;
        burstPhase = 0;
        // Immediate tactile whip impulse across lower tapestry
        for (var i = 0; i < points.length; i++) {
          var p = points[i];
          if (p.pinned) continue;
          var whip = Math.sin(p.u * Math.PI * 2.2) * burstDir;
          p.ox -= whip * p.v * 10;
          p.oy += (0.45 + Math.abs(Math.cos(p.u * Math.PI))) * p.v * 11;
        }
      },
      reset: function () {
        if (destroyed) return;
        ptr.down = false;
        ptr.grabbed = [];
        initCloth();
        render();
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        points = [];
        links = [];
        quads = [];
        texCanvas = null;
      }
    };
  }

  window.makeElastic = makeElastic;
})();
