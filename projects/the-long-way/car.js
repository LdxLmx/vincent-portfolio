/* THE LONG WAY — Vintage American Silkscreen Fastback Coupe
 * Classic script exposing window.drawCar(ctx, x, y, width, yaw, spin, brake, night).
 * Pure Canvas 2D vector illustration, zero external assets, zero rAF, zero listeners.
 * x: horizontal projection center (CSS px)
 * y: lowest tire ground-contact edge (CSS px)
 * width: total projected body width (CSS px)
 * yaw: -1 (rear-3/4 nose upper-left) .. 0 (rear chase view) .. +1 (rear-3/4 nose upper-right)
 * spin: wheel rotation in radians
 * brake: boolean brake lights & screenprint glow
 * night: 0 (sunlit canyon) .. 1 (desert night)
 */
(function () {
  "use strict";

  const { sin, cos, atan2, abs, min, max, PI } = Math;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function parseHex(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixColor(a, b, t, alpha) {
    const c1 = parseHex(a);
    const c2 = parseHex(b);
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const bl = Math.round(lerp(c1[2], c2[2], t));
    return alpha === undefined ? `rgb(${r},${g},${bl})` : `rgba(${r},${g},${bl},${alpha})`;
  }
  function mix3(day, dusk, night, t) {
    return t < 0.5 ? mixColor(day, dusk, t * 2) : mixColor(dusk, night, (t - 0.5) * 2);
  }

  function makePalette(n) {
    return {
      ink: mix3("#241214", "#1b0e16", "#0b0710", n),
      body: mix3("#e73723", "#cc2727", "#9a1d28", n),
      bodyBright: mix3("#ff6c42", "#e84a36", "#bc363e", n),
      bodySun: mix3("#ffd49c", "#f59d70", "#7f96bd", n),
      bodyMid: mix3("#b81f1b", "#8a1820", "#5b111d", n),
      bodyDeep: mix3("#5a1318", "#3d0e18", "#230a15", n),
      under: mix3("#2b1616", "#1e0f15", "#110811", n),
      chrome: mix3("#f4e8ce", "#d9b99a", "#8e9bb2", n),
      chromeDark: mix3("#8a6856", "#644b48", "#3c4558", n),
      grille: mix3("#1d1313", "#150e13", "#0b0710", n),
      grilleRib: mix3("#422826", "#2e1c22", "#1c1724", n),
      glass: mix3("#2a2638", "#221d32", "#11182b", n),
      glassReflectA: mix3("#f8be86", "#e08776", "#4f6d99", n),
      glassReflectB: mix3("#fff0d4", "#f0c8a8", "#8ca8cf", n),
      interior: mix3("#1a1014", "#140b12", "#09060d", n),
      tire: mix3("#251a18", "#1d1519", "#14111a", n),
      tireTread: mix3("#3a2824", "#2e2025", "#241e2c", n),
      rimLip: mix3("#f2e5cb", "#d6bea2", "#9aa5b8", n),
      rimDrum: mix3("#32201d", "#24171c", "#161420", n),
      spoke: mix3("#e5d5b6", "#c6aa8d", "#808ba0", n),
      plateBg: mix3("#f4e6c7", "#e8d6b2", "#dfd0ae", n),
      plateInk: mix3("#2a1714", "#231214", "#1c1016", n),
      tailIdle: mix3("#b91e1a", "#c9201c", "#d6221c", n),
      amberIdle: mix3("#e38528", "#dd7e24", "#d97320", n),
      exhaustRim: mix3("#c7b59a", "#9f8778", "#657084", n),
    };
  }

  /* ---------- Exact 3D Coordinate Helper ---------- */
  // Car local space: +X right, +Y up (0 = road), +Z forward nose, -Z rear tail.
  function makeProjector(x, y, width, yaw, motion) {
    const yw = clamp(Number.isFinite(yaw) ? yaw : 0, -1, 1);
    const ay = abs(yw);
    const theta = yw * 0.9; // up to ~51.5 deg for dramatic rear-3/4 poster hero
    const ct = cos(theta);
    const st = sin(theta);
    const camD = 12.0;
    const camY = 2.38 + 0.45 * ay;
    const pitch = atan2(camY - 0.56, camD);
    const cp = cos(pitch);
    const sp = sin(pitch);

    function raw(px, py, pz) {
      const rx = px * ct + pz * st;
      const rz = -px * st + pz * ct;
      const dy = py - camY;
      const dz = rz + camD;
      const cy = dy * cp + dz * sp;
      const cz = -dy * sp + dz * cp;
      return [rx / cz, -cy / cz, cz];
    }

    // Representative body + 4-wheel extreme bounds for exact width & ground-pinning
    let minU = Infinity;
    let maxU = -Infinity;
    let tireMaxV = -Infinity;
    const samplePts = [
      // Body & wide fenders
      [-0.98, 0.36, -1.85],
      [0.98, 0.36, -1.85],
      [-0.99, 0.62, -1.26],
      [0.99, 0.62, -1.26],
      [-0.96, 0.8, -1.7],
      [0.96, 0.8, -1.7],
      [-0.9, 0.94, -2.08],
      [0.9, 0.94, -2.08],
      [-0.86, 0.5, 0.0],
      [0.86, 0.5, 0.0],
      [-0.92, 0.56, 1.3],
      [0.92, 0.56, 1.3],
      [-0.86, 0.42, 2.02],
      [0.86, 0.42, 2.02],
      [0, 0.3, 2.18],
      [0, 0.56, -2.14],
      [-0.6, 1.21, -0.35],
      [0.6, 1.21, -0.35],
    ];
    for (let i = 0; i < samplePts.length; i++) {
      const q = samplePts[i];
      const p = raw(q[0], q[1], q[2]);
      if (p[0] < minU) minU = p[0];
      if (p[0] > maxU) maxU = p[0];
    }

    // Tires (rear wider & taller, front slightly tucked)
    const wheels = [
      { sx: -1, xOut: -0.97, w: 0.31, r: 0.355, z: -1.26, front: false },
      { sx: 1, xOut: 0.97, w: 0.31, r: 0.355, z: -1.26, front: false },
      { sx: -1, xOut: -0.9, w: 0.25, r: 0.335, z: 1.3, front: true },
      { sx: 1, xOut: 0.9, w: 0.25, r: 0.335, z: 1.3, front: true },
    ];
    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      const xIn = w.xOut - w.sx * w.w;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * PI * 2;
        const wy = w.r + sin(a) * w.r;
        const wz = w.z + cos(a) * w.r;
        for (const wx of [w.xOut, xIn]) {
          const p = raw(wx, wy, wz);
          if (p[0] < minU) minU = p[0];
          if (p[0] > maxU) maxU = p[0];
          if (p[1] > tireMaxV) tireMaxV = p[1];
        }
      }
    }

    // While following, keep world scale independent of projected width.
    // The car grows wider in a three-quarter view without losing height.
    const scale = width / lerp(max(0.001, maxU - minU), 0.186, motion?.follow || 0);
    const centerU = (minU + maxU) * 0.5;
    function P(px, py, pz) {
      const q = raw(px, py, pz);
      return [x + (q[0] - centerU) * scale, y + (q[1] - tireMaxV) * scale];
    }
    return { P, raw, scale, yw, ay, theta, wheels, centerU, tireMaxV };
  }

  /* ---------- Path & Drawing Utilities ---------- */
  function poly(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }
  function fillPoly(ctx, pts, fill, stroke, lw) {
    poly(ctx, pts);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }
  function strokeLine(ctx, pts, color, lw) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  function projList(P, pts3) {
    const out = new Array(pts3.length);
    for (let i = 0; i < pts3.length; i++) {
      const q = pts3[i];
      out[i] = P(q[0], q[1], q[2]);
    }
    return out;
  }

  // Draw text warped cleanly onto a 3D projected quad via exact 2D affine matrix
  function drawQuadText(ctx, tl, tr, bl, text, color, fontScale, weight) {
    const vx = tr[0] - tl[0];
    const vy = tr[1] - tl[1];
    const hx = bl[0] - tl[0];
    const hy = bl[1] - tl[1];
    const quadW = Math.hypot(vx, vy);
    const quadH = Math.hypot(hx, hy);
    if (quadW < 10 || quadH < 4) return;
    ctx.save();
    ctx.transform(vx / 100, vy / 100, hx / 50, hy / 50, tl[0], tl[1]);
    ctx.fillStyle = color;
    ctx.font = `${weight || 800} ${fontScale}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 50, 27);
    ctx.restore();
  }

  /* ---------- Detailed 3D-Projected Wheel Renderer ---------- */
  function drawWheel(ctx, proj, w, spin, pal, inkW, isNear) {
    const { P } = proj;
    const xOut = w.xOut;
    const xIn = w.xOut - w.sx * w.w;
    const r = w.r;
    const cz = w.z;
    const segs = 28;
    const outPts = [];
    const inPts = [];
    let minOX = Infinity,
      maxOX = -Infinity;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2;
      const py = r + sin(a) * r;
      const pz = cz + cos(a) * r;
      const po = P(xOut, py, pz);
      outPts.push(po);
      inPts.push(P(xIn, py, pz));
      if (po[0] < minOX) minOX = po[0];
      if (po[0] > maxOX) maxOX = po[0];
    }

    // Tire outer/inner cylindrical hull (gives wide chunky meaty tire tread from yaw=0!)
    const hull = [];
    for (let i = 0; i < segs; i++) hull.push(outPts[i]);
    // Convex-ish connecting silhouette using min/max vertical span
    const sidePts = [];
    const cOut = P(xOut, r, cz);
    const cIn = P(xIn, r, cz);
    const dxC = cOut[0] - cIn[0];
    const dyC = cOut[1] - cIn[1];
    const lenC = Math.hypot(dxC, dyC);

    // Draw dark tire body cylinder
    ctx.beginPath();
    ctx.moveTo(inPts[0][0], inPts[0][1]);
    for (let i = 1; i < segs; i++) ctx.lineTo(inPts[i][0], inPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = pal.tire;
    ctx.fill();

    // Connect outer & inner circle rings with thick quadrilateral strips for seamless rounded tire wall
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      sidePts.length = 0;
      sidePts.push(inPts[i], inPts[j], outPts[j], outPts[i]);
      poly(ctx, sidePts);
      ctx.fillStyle = pal.tire;
      ctx.fill();
    }

    // Crisp subtle tread ribs across tire cylinder rotating with spin (especially handsome at yaw=0)
    if (lenC > 3) {
      const treadN = 14;
      ctx.strokeStyle = pal.tireTread;
      ctx.lineWidth = max(0.8, inkW * 0.9);
      for (let i = 0; i < treadN; i++) {
        const a = spin + (i / treadN) * PI * 2;
        if (cos(a) > 0.25 && abs(proj.yw) < 0.15) continue; // far forward hidden tread
        const py = r + sin(a) * r;
        const pz = cz + cos(a) * r;
        if (py > r * 1.15) continue;
        // Two subtle racing rain-groove dashes
        for (const f of [0.28, 0.72]) {
          const xA = lerp(xIn, xOut, f - 0.12);
          const xB = lerp(xIn, xOut, f + 0.12);
          const pA = P(xA, py, pz);
          const pB = P(xB, py, pz);
          ctx.beginPath();
          ctx.moveTo(pA[0], pA[1]);
          ctx.lineTo(pB[0], pB[1]);
          ctx.stroke();
        }
      }
      // Two longitudinal center grooves visible from rear chase camera
      if (abs(proj.yw) < 0.65) {
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = max(0.8, inkW * 0.8);
        for (const f of [0.35, 0.65]) {
          const gx = lerp(xIn, xOut, f);
          const groovePts = [];
          for (let i = 0; i <= 14; i++) {
            const a = PI * 0.55 + (i / 14) * PI * 0.95; // rear-lower visible arc
            groovePts.push(P(gx, r + sin(a) * r, cz + cos(a) * r));
          }
          strokeLine(ctx, groovePts, pal.ink, max(0.8, inkW * 0.85));
        }
      }
    }

    // Outer sidewall ring
    fillPoly(ctx, outPts, pal.tire, pal.ink, inkW);

    // Subtle face visibility check: draw deep-dish rim & rotating 5 spokes when wheel face faces camera
    const faceWidth = maxOX - minOX;
    if (isNear && faceWidth > 3.5) {
      // Subtle tire sidewall highlight crescent
      const sideArc = [];
      for (let i = 0; i <= 8; i++) {
        const a = PI * 0.15 + (i / 8) * PI * 0.7;
        sideArc.push(P(xOut, r + sin(a) * (r * 0.88), cz + cos(a) * (r * 0.88)));
      }
      strokeLine(ctx, sideArc, pal.tireTread, max(1.0, inkW * 1.15));

      // Deep-dish bright alloy outer lip
      const rimR = r * 0.67;
      const lipPts = [];
      const dishPts = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * PI * 2;
        lipPts.push(P(xOut + w.sx * 0.008, r + sin(a) * rimR, cz + cos(a) * rimR));
        dishPts.push(P(xOut - w.sx * 0.06, r + sin(a) * (rimR * 0.84), cz + cos(a) * (rimR * 0.84)));
      }
      fillPoly(ctx, lipPts, pal.rimLip, pal.ink, inkW * 0.9);
      fillPoly(ctx, dishPts, pal.rimDrum, pal.ink, inkW * 0.7);

      // Crescent hard-edge specular highlight on alloy dish
      const specPts = [];
      for (let i = 0; i <= 8; i++) {
        const a = PI * 0.25 + (i / 8) * PI * 0.52;
        specPts.push(P(xOut + w.sx * 0.009, r + sin(a) * (rimR * 0.94), cz + cos(a) * (rimR * 0.94)));
      }
      strokeLine(ctx, specPts, pal.bodySun, max(1.1, inkW * 1.3));

      // 5 Sculpted Tapered Racing Spokes rotating strictly with `spin`
      const spokeX = xOut - w.sx * 0.032;
      const spokeR = rimR * 0.85;
      for (let s = 0; s < 5; s++) {
        const a = spin + (s / 5) * PI * 2;
        const a0 = a - 0.14;
        const a1 = a + 0.14;
        const a2 = a + 0.24;
        const a3 = a - 0.24;
        const spPts = [
          P(spokeX, r + sin(a0) * spokeR, cz + cos(a0) * spokeR),
          P(spokeX, r + sin(a1) * spokeR, cz + cos(a1) * spokeR),
          P(spokeX, r + sin(a2) * (r * 0.2), cz + cos(a2) * (r * 0.2)),
          P(spokeX, r + sin(a3) * (r * 0.2), cz + cos(a3) * (r * 0.2)),
        ];
        fillPoly(ctx, spPts, s % 2 === 0 ? pal.spoke : pal.rimLip, pal.ink, inkW * 0.55);
      }

      // Center racing hub & 5 lug nuts
      const hubPts = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        hubPts.push(P(xOut - w.sx * 0.015, r + sin(a) * (r * 0.17), cz + cos(a) * (r * 0.17)));
      }
      fillPoly(ctx, hubPts, pal.ink, pal.rimLip, inkW * 0.6);
      const lugPts = [];
      for (let i = 0; i < 5; i++) {
        const a = spin + ((i + 0.5) / 5) * PI * 2;
        lugPts.push(P(xOut - w.sx * 0.01, r + sin(a) * (r * 0.115), cz + cos(a) * (r * 0.115)));
      }
      ctx.fillStyle = pal.chrome;
      for (let i = 0; i < lugPts.length; i++) {
        ctx.beginPath();
        ctx.arc(lugPts[i][0], lugPts[i][1], max(0.8, inkW * 0.9), 0, PI * 2);
        ctx.fill();
      }
    }
  }

  /* ---------- Main Export: window.drawCar ---------- */
  window.drawCar = function (ctx, x, y, width, yaw, spin, brake, night, motion) {
    if (!ctx || !(width > 0)) return;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    const yw = clamp(Number.isFinite(yaw) ? yaw : 0, -1, 1);
    const ay = abs(yw);
    const nt = clamp(Number.isFinite(night) ? night : 0, 0, 1);
    const spn = Number.isFinite(spin) ? spin : 0;
    const isBrake = Boolean(brake);
    const pal = makePalette(nt);
    const proj = makeProjector(x, y, width, yw, motion);
    let P = proj.P;
    const inkW = clamp(width * 0.0033, 0.7, 2.1);

    const nearSide = yw <= 0 ? -1 : 1; // -1 = left side faces camera when nose points upper-left
    const farSide = -nearSide;

    /* 1. Tight Ground Contact Shadow & Night Beams */
    const shadowPts = projList(P, [
      [-1.08, 0.0, -2.2],
      [1.08, 0.0, -2.2],
      [1.03, 0.0, 2.18],
      [-1.03, 0.0, 2.18],
    ]);
    // Crisp sunlit ground cast shifted slightly rightward opposite apricot canyon light
    const castShift = [
      [-0.86, 0.0, -2.24],
      [1.22, 0.0, -2.14],
      [1.14, 0.0, 2.18],
      [-0.88, 0.0, 2.14],
    ];
    fillPoly(ctx, projList(P, castShift), mixColor("#1e0e0b", "#08050b", nt, lerp(0.32, 0.5, nt)));
    fillPoly(ctx, shadowPts, mixColor("#160a08", "#050308", nt, lerp(0.58, 0.72, nt)));

    // Forward headlight road cones at dusk/night
    if (nt > 0.08) {
      const beamAlpha = clamp((nt - 0.08) * 0.42, 0, 0.36);
      for (const sx of [-0.62, 0.62]) {
        const cone = projList(P, [
          [sx - 0.16, 0.01, 2.14],
          [sx + 0.16, 0.01, 2.14],
          [sx + 0.85, 0.01, 4.4],
          [sx - 0.85, 0.01, 4.4],
        ]);
        const bA = P(sx, 0.01, 2.14);
        const bB = P(sx, 0.01, 4.4);
        const bg = ctx.createLinearGradient(bA[0], bA[1], bB[0], bB[1]);
        bg.addColorStop(0, `rgba(255,226,154,${beamAlpha})`);
        bg.addColorStop(1, "rgba(255,212,132,0)");
        fillPoly(ctx, cone, bg);
      }
    }

    // Soft smooth road crimson taillight bounce glow behind rear bumper (zero hard edge!)
    if (isBrake || nt > 0.18) {
      const glowA = isBrake ? lerp(0.32, 0.56, nt) : (nt - 0.18) * 0.26;
      const p0 = P(0, 0.01, -2.14);
      const p1 = P(0, 0.01, -2.92);
      const rw = abs(P(0.95, 0.01, -2.14)[0] - P(-0.95, 0.01, -2.14)[0]);
      ctx.save();
      const rg = ctx.createRadialGradient(
        p0[0],
        p0[1],
        rw * 0.06,
        lerp(p0[0], p1[0], 0.32),
        lerp(p0[1], p1[1], 0.32),
        rw * 0.56,
      );
      rg.addColorStop(0, `rgba(255,54,32,${glowA})`);
      rg.addColorStop(0.45, `rgba(255,36,20,${glowA * 0.42})`);
      rg.addColorStop(1, "rgba(255,24,14,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(lerp(p0[0], p1[0], 0.32), lerp(p0[1], p1[1], 0.32), rw * 0.56, rw * 0.19, yw * -0.18, 0, PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* 2. Far-Side Wheels (behind lower body) */
    for (let i = 0; i < proj.wheels.length; i++) {
      const w = proj.wheels[i];
      drawWheel(ctx, proj, w, spn, pal, inkW, false);
    }

    fillPoly(
      ctx,
      projList(P, [
        [-0.84, 0.25, -2.09],
        [0.84, 0.25, -2.09],
        [0.9, 0.69, -1.85],
        [0.81, 0.74, 1.78],
        [0.6, 0.53, 2.14],
        [-0.6, 0.53, 2.14],
        [-0.81, 0.74, 1.78],
        [-0.9, 0.69, -1.85],
      ]),
      pal.bodyDeep,
    );
    // Only the sprung body leans. Tyres and the shadow stay planted.
    if (motion) P = (px, py, pz) => proj.P(px, py + motion.roll * px + motion.pitch * pz + motion.bounce, pz);
    /* 3. Undercarriage Valance & Twin Brushed-Steel Exhaust Pipes */
    const underPts = projList(P, [
      [-0.86, 0.21, -2.02],
      [0.86, 0.21, -2.02],
      [0.84, 0.39, -2.1],
      [-0.84, 0.39, -2.1],
    ]);
    fillPoly(ctx, underPts, pal.under, pal.ink, inkW);

    // Lower diffuser fins
    for (const dx of [-0.28, 0, 0.28]) {
      strokeLine(
        ctx,
        projList(P, [
          [dx, 0.22, -2.04],
          [dx, 0.36, -2.09],
        ]),
        pal.grilleRib,
        inkW * 0.9,
      );
    }

    // Twin angled exhaust pipes
    for (const ex of [-0.47, 0.47]) {
      const tip = P(ex, 0.255, -2.15);
      const rTip = max(2.2, width * 0.019);
      ctx.beginPath();
      ctx.ellipse(tip[0], tip[1], rTip * 1.15, rTip * 0.85, yw * 0.14, 0, PI * 2);
      ctx.fillStyle = pal.exhaustRim;
      ctx.fill();
      ctx.lineWidth = max(0.7, inkW * 0.8);
      ctx.strokeStyle = pal.ink;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(tip[0], tip[1] + 0.5, rTip * 0.78, rTip * 0.56, yw * 0.14, 0, PI * 2);
      ctx.fillStyle = pal.ink;
      ctx.fill();
    }

    /* 4. Sculpted Front Hood, Chin Lip & Nose (smoothly revealed on yaw) */
    if (ay > 0.04) {
      // Far front bumper / chin spoiler corner
      const nosePts = projList(P, [
        [nearSide * 0.86, 0.24, 2.02],
        [nearSide * 0.65, 0.21, 2.18],
        [farSide * 0.65, 0.21, 2.18],
        [farSide * 0.86, 0.24, 2.02],
        [farSide * 0.89, 0.54, 1.88],
        [farSide * 0.66, 0.54, 2.14],
        [nearSide * 0.66, 0.54, 2.14],
        [nearSide * 0.89, 0.54, 1.88],
      ]);
      fillPoly(ctx, nosePts, pal.bodyDeep, pal.ink, inkW);

      // Sloping low hood panel
      const hoodPts = projList(P, [
        [nearSide * 0.72, 0.78, 0.74],
        [farSide * 0.72, 0.78, 0.74],
        [farSide * 0.82, 0.62, 1.54],
        [farSide * 0.68, 0.52, 2.12],
        [nearSide * 0.68, 0.52, 2.12],
        [nearSide * 0.82, 0.62, 1.54],
      ]);
      fillPoly(ctx, hoodPts, pal.bodyBright, pal.ink, inkW);

      // Crisp screenprint sunlit hood stripe
      const hoodSpec = projList(P, [
        [nearSide * 0.52, 0.78, 0.76],
        [nearSide * 0.14, 0.78, 0.76],
        [nearSide * 0.08, 0.53, 2.08],
        [nearSide * 0.44, 0.55, 2.0],
      ]);
      fillPoly(ctx, hoodSpec, pal.bodySun);

      // Recessed retro front fender headlight glow hint
      if (nt > 0.12) {
        const hl = P(nearSide * 0.64, 0.58, 1.98);
        const hr = max(2.2, width * 0.017);
        ctx.beginPath();
        ctx.ellipse(hl[0], hl[1], hr, hr * 0.7, yw * -0.25, 0, PI * 2);
        ctx.fillStyle = `rgba(255,244,204,${clamp(nt * 1.1, 0, 1)})`;
        ctx.fill();
      }
    }

    /* 5. Main Widebody Side Panel & Coke-Bottle Muscular Haunches (Near Side) */
    const s = nearSide;
    const sideUpper = projList(P, [
      [s * 0.89, 0.52, 2.02],
      [s * 0.92, 0.68, 1.58],
      [s * 0.91, 0.73, 1.15],
      [s * 0.86, 0.76, 0.55],
      [s * 0.86, 0.78, -0.35],
      [s * 0.96, 0.81, -0.92],
      [s * 0.98, 0.81, -1.52],
      [s * 0.94, 0.76, -1.96],
      [s * 0.91, 0.66, -2.1],
      [s * 0.89, 0.36, -2.08],
      [s * 0.93, 0.25, -1.66],
      [s * 0.86, 0.25, -0.78],
      [s * 0.86, 0.24, 0.86],
      [s * 0.89, 0.25, 1.72],
      [s * 0.88, 0.31, 2.08],
    ]);
    fillPoly(ctx, sideUpper, pal.body, pal.ink, inkW);

    // Hard-edge silkscreen LOWER body shadow band (defines muscular wedge without muddy gradients)
    const sideShadow = projList(P, [
      [s * 0.88, 0.44, 1.98],
      [s * 0.87, 0.46, 0.78],
      [s * 0.88, 0.47, -0.76],
      [s * 0.95, 0.46, -1.75],
      [s * 0.9, 0.44, -2.09],
      [s * 0.89, 0.35, -2.08],
      [s * 0.93, 0.25, -1.66],
      [s * 0.86, 0.25, -0.78],
      [s * 0.86, 0.24, 0.86],
      [s * 0.89, 0.25, 1.72],
      [s * 0.88, 0.31, 2.08],
    ]);
    fillPoly(ctx, sideShadow, pal.bodyMid);

    // Rocker sill deep shadow strip
    const rocker = projList(P, [
      [s * 0.86, 0.31, 0.88],
      [s * 0.86, 0.31, -0.78],
      [s * 0.86, 0.24, -0.78],
      [s * 0.86, 0.24, 0.88],
    ]);
    fillPoly(ctx, rocker, pal.bodyDeep);

    // Sunlit vermilion/apricot SHOULDER crease ribbon flowing over rear haunch
    const shoulder = projList(P, [
      [s * 0.9, 0.67, 1.56],
      [s * 0.86, 0.74, 0.56],
      [s * 0.86, 0.76, -0.32],
      [s * 0.96, 0.79, -0.92],
      [s * 0.97, 0.78, -1.55],
      [s * 0.93, 0.72, -1.96],
      [s * 0.93, 0.65, -1.94],
      [s * 0.96, 0.7, -1.42],
      [s * 0.94, 0.69, -0.84],
      [s * 0.86, 0.67, -0.28],
      [s * 0.86, 0.65, 0.56],
      [s * 0.9, 0.59, 1.56],
    ]);
    fillPoly(ctx, shoulder, pal.bodyBright);

    // Crisp hot apricot rim highlight right along upper haunch crest
    strokeLine(
      ctx,
      projList(P, [
        [s * 0.91, 0.69, 1.48],
        [s * 0.86, 0.75, 0.54],
        [s * 0.86, 0.77, -0.32],
        [s * 0.96, 0.8, -0.92],
        [s * 0.97, 0.8, -1.52],
        [s * 0.93, 0.74, -1.92],
      ]),
      pal.bodySun,
      max(1.2, inkW * 1.4),
    );

    // Side cooling scoop ahead of rear wheel (classic 70s widebody turbo motif)
    if (ay > 0.14) {
      const scoop = projList(P, [
        [s * 0.91, 0.62, -0.78],
        [s * 0.96, 0.63, -0.92],
        [s * 0.96, 0.42, -0.94],
        [s * 0.9, 0.43, -0.76],
      ]);
      fillPoly(ctx, scoop, pal.grille, pal.ink, inkW * 0.8);
      // Door seam lines & flush chrome handle
      strokeLine(
        ctx,
        projList(P, [
          [s * 0.87, 0.76, 0.72],
          [s * 0.86, 0.55, 0.74],
          [s * 0.86, 0.25, 0.7],
        ]),
        pal.ink,
        inkW * 0.95,
      );
      strokeLine(
        ctx,
        projList(P, [
          [s * 0.87, 0.76, -0.46],
          [s * 0.87, 0.54, -0.44],
          [s * 0.86, 0.25, -0.48],
        ]),
        pal.ink,
        inkW * 0.95,
      );
      const handle = projList(P, [
        [s * 0.87, 0.68, -0.18],
        [s * 0.87, 0.68, -0.36],
        [s * 0.87, 0.65, -0.36],
        [s * 0.87, 0.65, -0.18],
      ]);
      fillPoly(ctx, handle, pal.chrome, pal.ink, inkW * 0.6);
      // Side marker lamp amber dot on rear quarter
      const mk = projList(P, [
        [s * 0.93, 0.48, -1.82],
        [s * 0.92, 0.48, -1.94],
        [s * 0.92, 0.44, -1.94],
        [s * 0.93, 0.44, -1.82],
      ]);
      fillPoly(ctx, mk, isBrake || nt > 0.2 ? "#ff6830" : pal.amberIdle, pal.ink, inkW * 0.55);
    }

    /* 6. Fastback Greenhouse, Interior Silhouettes & Screenprint Glass */
    // Far rear fender crest peeking cleanly at yaw=0
    if (ay < 0.85) {
      const f = farSide;
      const farHaunch = projList(P, [
        [f * 0.91, 0.75, -1.96],
        [f * 0.97, 0.81, -1.52],
        [f * 0.95, 0.8, -0.92],
        [f * 0.85, 0.77, -0.32],
        [f * 0.85, 0.74, 0.65],
        [f * 0.89, 0.64, -1.96],
      ]);
      fillPoly(ctx, farHaunch, pal.bodyBright, pal.ink, inkW * 0.9);
    }

    // Cabin base shell & crimson C-pillars framing fastback glass
    const roofPts = projList(P, [
      [-0.6, 1.2, 0.28],
      [0.6, 1.2, 0.28],
      [0.57, 1.21, -0.46],
      [-0.57, 1.21, -0.46],
    ]);
    // Far-side C-pillar / fastback sail panel
    const fSail = projList(P, [
      [farSide * 0.57, 1.21, -0.46],
      [farSide * 0.81, 0.82, -1.52],
      [farSide * 0.88, 0.81, -1.62],
      [farSide * 0.61, 1.19, -0.36],
    ]);
    fillPoly(ctx, fSail, pal.bodyMid, pal.ink, inkW * 0.9);

    // Near-side C-pillar / fastback sail panel (extended flush into haunch to seal triangle gap)
    const nSail = projList(P, [
      [s * 0.57, 1.21, -0.46],
      [s * 0.81, 0.82, -1.52],
      [s * 0.96, 0.78, -1.66],
      [s * 0.93, 0.75, -0.82],
      [s * 0.61, 1.19, -0.36],
    ]);
    fillPoly(ctx, nSail, pal.body, pal.ink, inkW * 0.95);

    // Rear fastback glass panel (visible heavily at yaw=0 and partially on 3/4)
    const rearGlass = projList(P, [
      [-0.52, 1.17, -0.46],
      [0.52, 1.17, -0.46],
      [0.72, 0.86, -1.46],
      [-0.72, 0.86, -1.46],
    ]);
    ctx.save();
    poly(ctx, rearGlass);
    ctx.fillStyle = pal.glass;
    ctx.fill();
    ctx.clip();

    // Interior silhouettes seen through rear glass (headrests, steering rim, mirror)
    for (const hx of [-0.3, 0.3]) {
      const hr = projList(P, [
        [hx - 0.13, 0.98, -0.58],
        [hx + 0.13, 0.98, -0.58],
        [hx + 0.12, 0.84, -0.62],
        [hx - 0.12, 0.84, -0.62],
      ]);
      fillPoly(ctx, hr, pal.interior);
    }
    // Rear-view mirror silhouette at top center
    fillPoly(
      ctx,
      projList(P, [
        [-0.09, 1.11, -0.48],
        [0.09, 1.11, -0.48],
        [0.08, 1.07, -0.48],
        [-0.08, 1.07, -0.48],
      ]),
      pal.interior,
    );
    // Crisp angled silkscreen diagonal glass reflections
    fillPoly(
      ctx,
      projList(P, [
        [-0.56, 1.18, -0.44],
        [-0.24, 1.18, -0.44],
        [-0.56, 0.84, -1.48],
        [-0.78, 0.84, -1.48],
      ]),
      pal.glassReflectA,
    );
    fillPoly(
      ctx,
      projList(P, [
        [-0.12, 1.18, -0.44],
        [-0.02, 1.18, -0.44],
        [-0.26, 0.84, -1.48],
        [-0.38, 0.84, -1.48],
      ]),
      pal.glassReflectB,
    );
    // Subtle retro rear defroster lines
    ctx.strokeStyle = mixColor("#f6d2a4", "#6b88b0", nt, 0.25);
    ctx.lineWidth = max(0.6, inkW * 0.5);
    for (let li = 1; li <= 4; li++) {
      const f = li / 5;
      const ly = lerp(1.16, 0.86, f);
      const lz = lerp(-0.48, -1.44, f);
      const lx = lerp(0.52, 0.72, f);
      strokeLine(
        ctx,
        projList(P, [
          [-lx, ly, lz],
          [lx, ly, lz],
        ]),
        ctx.strokeStyle,
        ctx.lineWidth,
      );
    }
    ctx.restore();
    poly(ctx, rearGlass);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = inkW;
    ctx.stroke();

    // Near-side window glass (door + rear quarter window + sleek B-pillar)
    if (ay > 0.06) {
      const sideGlass = projList(P, [
        [s * 0.61, 1.17, 0.26],
        [s * 0.59, 1.18, -0.4],
        [s * 0.74, 0.9, -1.24],
        [s * 0.82, 0.8, -0.96],
        [s * 0.82, 0.78, 0.66],
      ]);
      ctx.save();
      poly(ctx, sideGlass);
      ctx.fillStyle = pal.glass;
      ctx.fill();
      ctx.clip();

      // Driver headrest & steering wheel silhouette inside cabin
      fillPoly(
        ctx,
        projList(P, [
          [s * 0.64, 0.97, -0.22],
          [s * 0.64, 0.98, -0.42],
          [s * 0.68, 0.78, -0.46],
          [s * 0.68, 0.78, -0.2],
        ]),
        pal.interior,
      );
      if (s === -1) {
        const stWheel = P(-0.56, 0.86, 0.36);
        ctx.strokeStyle = pal.interior;
        ctx.lineWidth = max(1.6, inkW * 2.1);
        ctx.beginPath();
        ctx.ellipse(stWheel[0], stWheel[1], width * 0.015, width * 0.022, -0.35, 0, PI * 2);
        ctx.stroke();
      }
      // Crisp hard-edge diagonal glass reflection slash
      fillPoly(
        ctx,
        projList(P, [
          [s * 0.62, 1.18, 0.02],
          [s * 0.6, 1.18, -0.2],
          [s * 0.82, 0.77, 0.08],
          [s * 0.82, 0.77, 0.34],
        ]),
        pal.glassReflectA,
      );
      fillPoly(
        ctx,
        projList(P, [
          [s * 0.6, 1.18, -0.32],
          [s * 0.6, 1.18, -0.4],
          [s * 0.81, 0.77, -0.18],
          [s * 0.82, 0.77, -0.06],
        ]),
        pal.glassReflectB,
      );
      ctx.restore();

      // Crimson window frame & B-pillar
      poly(ctx, sideGlass);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = inkW;
      ctx.stroke();
      strokeLine(
        ctx,
        projList(P, [
          [s * 0.6, 1.18, -0.22],
          [s * 0.82, 0.78, -0.28],
        ]),
        pal.ink,
        max(1.5, inkW * 1.8),
      );
      // Slim crimson A-pillar
      strokeLine(
        ctx,
        projList(P, [
          [s * 0.61, 1.19, 0.28],
          [s * 0.82, 0.78, 0.7],
        ]),
        pal.body,
        max(2.0, inkW * 2.2),
      );
    }

    // Sculpted Roof Crown + Hot Sunlit Highlight Band
    fillPoly(ctx, roofPts, pal.bodyBright, pal.ink, inkW);
    const roofSpec = projList(P, [
      [s * 0.44, 1.21, 0.22],
      [s * 0.14, 1.21, 0.22],
      [s * 0.12, 1.22, -0.42],
      [s * 0.4, 1.22, -0.42],
    ]);
    fillPoly(ctx, roofSpec, pal.bodySun);

    // Vintage bullet racing side mirror on near door
    if (ay > 0.08) {
      const mBase = P(s * 0.87, 0.76, 0.56);
      const mHead = P(s * 0.99, 0.86, 0.54);
      strokeLine(ctx, [mBase, mHead], pal.ink, max(1.4, inkW * 1.6));
      ctx.beginPath();
      ctx.ellipse(mHead[0], mHead[1], max(3, width * 0.022), max(2, width * 0.013), s * -0.18, 0, PI * 2);
      ctx.fillStyle = pal.bodyBright;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = max(0.8, inkW * 0.85);
      ctx.stroke();
    }

    /* 7. Classic Rear Fascia: Louvers, Integrated Ducktail, Black Grille, Brake Lights & V-04 Plate */
    // Rear engine deck between glass and ducktail
    const deckPts = projList(P, [
      [-0.78, 0.85, -1.46],
      [0.78, 0.85, -1.46],
      [0.88, 0.82, -1.86],
      [-0.88, 0.82, -1.86],
    ]);
    fillPoly(ctx, deckPts, pal.body, pal.ink, inkW * 0.9);
    // 6 crisp rear deck louver slats
    for (let lv = 0; lv < 6; lv++) {
      const f = (lv + 0.5) / 6;
      const ly = lerp(0.845, 0.825, f);
      const lz = lerp(-1.51, -1.79, f);
      strokeLine(
        ctx,
        projList(P, [
          [-0.5, ly, lz],
          [0.5, ly, lz],
        ]),
        pal.ink,
        max(0.9, inkW * 1.05),
      );
    }

    // Iconic Upturned Widebody Ducktail Spoiler
    const duckFace = projList(P, [
      [-0.88, 0.72, -2.09],
      [0.88, 0.72, -2.09],
      [0.91, 0.92, -2.12],
      [-0.91, 0.92, -2.12],
    ]);
    const duckTop = projList(P, [
      [-0.88, 0.82, -1.82],
      [0.88, 0.82, -1.82],
      [0.91, 0.92, -2.12],
      [-0.91, 0.92, -2.12],
    ]);
    fillPoly(ctx, duckFace, pal.bodyMid, pal.ink, inkW);
    fillPoly(ctx, duckTop, pal.bodyBright, pal.ink, inkW);
    // Razor-sharp apricot lip highlight across top crest of ducktail
    strokeLine(
      ctx,
      projList(P, [
        [-0.89, 0.925, -2.12],
        [0.89, 0.925, -2.12],
      ]),
      pal.bodySun,
      max(1.4, inkW * 1.7),
    );

    // Rear quarter outer frames flanking black slatted taillight fascia
    const rearMain = projList(P, [
      [-0.94, 0.74, -2.08],
      [0.94, 0.74, -2.08],
      [0.92, 0.36, -2.09],
      [-0.92, 0.36, -2.09],
    ]);
    fillPoly(ctx, rearMain, pal.bodyDeep, pal.ink, inkW);

    // Full-width recessed black slatted taillight grille
    const grillePts = projList(P, [
      [-0.86, 0.67, -2.11],
      [0.86, 0.67, -2.11],
      [0.86, 0.48, -2.11],
      [-0.86, 0.48, -2.11],
    ]);
    fillPoly(ctx, grillePts, pal.grille, pal.ink, inkW * 0.9);
    for (let gi = 1; gi <= 3; gi++) {
      const gy = lerp(0.67, 0.48, gi / 4);
      strokeLine(
        ctx,
        projList(P, [
          [-0.84, gy, -2.115],
          [0.84, gy, -2.115],
        ]),
        pal.grilleRib,
        max(0.7, inkW * 0.7),
      );
    }

    // Twin left/right segmented 70s taillights + amber outer signals
    const tailOn = isBrake || nt > 0.1;
    const redLens = isBrake ? "#ff3824" : tailOn ? "#e02820" : pal.tailIdle;
    const coreLens = isBrake ? "#fff0be" : tailOn ? "#ff6846" : "#d83c2c";
    const amberLens = isBrake ? "#ffae36" : pal.amberIdle;

    for (const side of [-1, 1]) {
      // Inner brake/tail segment
      const tIn = projList(P, [
        [side * 0.38, 0.645, -2.12],
        [side * 0.66, 0.645, -2.12],
        [side * 0.66, 0.51, -2.12],
        [side * 0.38, 0.51, -2.12],
      ]);
      fillPoly(ctx, tIn, redLens, pal.ink, inkW * 0.8);
      const tCore = projList(P, [
        [side * 0.42, 0.615, -2.125],
        [side * 0.62, 0.615, -2.125],
        [side * 0.62, 0.54, -2.125],
        [side * 0.42, 0.54, -2.125],
      ]);
      fillPoly(ctx, tCore, coreLens);

      // Outer amber turn signal segment
      const tOut = projList(P, [
        [side * 0.68, 0.645, -2.12],
        [side * 0.83, 0.645, -2.12],
        [side * 0.83, 0.51, -2.12],
        [side * 0.68, 0.51, -2.12],
      ]);
      fillPoly(ctx, tOut, amberLens, pal.ink, inkW * 0.8);

      // Graphic silkscreen layered glow halos on brake / night
      if (isBrake || nt > 0.22) {
        const lc = P(side * 0.54, 0.578, -2.13);
        const gr = width * (isBrake ? 0.115 : 0.068);
        const ga = isBrake ? 0.58 : (nt - 0.22) * 0.35;
        const g = ctx.createRadialGradient(lc[0], lc[1], gr * 0.12, lc[0], lc[1], gr);
        g.addColorStop(0, `rgba(255,212,130,${ga})`);
        g.addColorStop(0.35, `rgba(255,48,30,${ga * 0.82})`);
        g.addColorStop(1, "rgba(255,28,18,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lc[0], lc[1], gr, 0, PI * 2);
        ctx.fill();
      }
    }

    // Center garnish bar + miniature beige V-04 license plate (exact perspective warp!)
    const plateBg = projList(P, [
      [-0.22, 0.645, -2.122],
      [0.22, 0.645, -2.122],
      [0.22, 0.495, -2.122],
      [-0.22, 0.495, -2.122],
    ]);
    // Tiny warm license-plate glow at night
    if (nt > 0.25) {
      const pc = P(0, 0.57, -2.13);
      const pr = width * 0.075;
      const pg = ctx.createRadialGradient(pc[0], pc[1], 1, pc[0], pc[1], pr);
      pg.addColorStop(0, `rgba(255,236,184,${(nt - 0.25) * 0.45})`);
      pg.addColorStop(1, "rgba(255,220,150,0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(pc[0], pc[1], pr, 0, PI * 2);
      ctx.fill();
    }
    fillPoly(ctx, plateBg, pal.plateBg, pal.ink, inkW * 0.9);
    // Perspective-skewed crisp V-04 text
    drawQuadText(ctx, plateBg[0], plateBg[1], plateBg[3], "V-04", pal.plateInk, 34, 800);

    // Classic dark rubber & chrome rear bumper bar + twin bumperettes
    const bumpPts = projList(P, [
      [-0.92, 0.46, -2.14],
      [0.92, 0.46, -2.14],
      [0.9, 0.39, -2.14],
      [-0.9, 0.39, -2.14],
    ]);
    fillPoly(ctx, bumpPts, pal.grille, pal.ink, inkW * 0.95);
    strokeLine(
      ctx,
      projList(P, [
        [-0.9, 0.465, -2.145],
        [0.9, 0.465, -2.145],
      ]),
      pal.chrome,
      max(1.1, inkW * 1.4),
    );
    for (const bx of [-0.3, 0.3]) {
      const pad = projList(P, [
        [bx - 0.045, 0.475, -2.155],
        [bx + 0.045, 0.475, -2.155],
        [bx + 0.045, 0.375, -2.155],
        [bx - 0.045, 0.375, -2.155],
      ]);
      fillPoly(ctx, pad, pal.grilleRib, pal.ink, inkW * 0.8);
    }

    // Crisp subtle crimson brake-light bounce strip along underside of ducktail lip
    if (isBrake) {
      strokeLine(
        ctx,
        projList(P, [
          [-0.86, 0.72, -2.1],
          [0.86, 0.72, -2.1],
        ]),
        "rgba(255,108,74,0.85)",
        max(1.2, inkW * 1.6),
      );
    }

    /* 8. Near-Side Wheel-Well Arch Cutouts + Deep-Dish Rotating 5-Spoke Racing Wheels */
    for (let i = 0; i < proj.wheels.length; i++) {
      const w = proj.wheels[i];
      if (w.sx !== nearSide || ay < 0.105) continue;
      // Repaint only the part outside the body, never the inboard tyre wall.
      ctx.save();
      const show = clamp((ay - 0.105) / 0.13, 0, 1);
      ctx.globalAlpha *= show;
      const sidePlane = w.xOut - w.sx * 0.035;
      const cut = projList(P, [
        [sidePlane, -0.16, w.z - 0.46],
        [sidePlane, 0.79, w.z - 0.46],
        [sidePlane, 0.79, w.z + 0.46],
        [sidePlane, -0.16, w.z + 0.46],
      ]);
      poly(ctx, cut);
      ctx.clip();
      if (ay > 0.08) {
        // Dark sculpted fender arch cutout & bright vermilion flared lip
        const archPts = [];
        const lipPts = [];
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * PI;
          const ar = w.r * 1.13;
          archPts.push(P(w.xOut - w.sx * 0.015, w.r * 0.84 + sin(a) * ar, w.z + cos(a) * ar));
          lipPts.push(P(w.xOut + w.sx * 0.015, w.r * 0.86 + sin(a) * (ar * 1.07), w.z + cos(a) * (ar * 1.07)));
        }
        fillPoly(ctx, archPts, pal.ink);
        strokeLine(ctx, lipPts, pal.bodySun, max(1.1, inkW * 1.35));
      }
      drawWheel(ctx, proj, w, spn, pal, inkW, true);
      ctx.restore();
    }

    ctx.restore();
  };
})();
