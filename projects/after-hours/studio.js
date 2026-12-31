/* AFTER HOURS — Miniature Late-Night Creative Studio (Hero Furniture & Props)
 * Classic script exposing window.buildStudio(THREE) -> { group, screen, lamp, vinyl, tick(t, state) }.
 * Pure procedural Three.js r160 + RoundedBoxGeometry.
 * ZERO lights, ZERO event listeners, ZERO independent rAF. Only local emissive & AO fake shadows.
 */
(function () {
  "use strict";

  function buildStudio(THREE) {
    if (!THREE) throw new Error("buildStudio requires THREE");
    var RoundedBox = THREE.RoundedBoxGeometry || THREE.BoxGeometry;

    var group = new THREE.Group();
    group.name = "after-hours-studio";

    /* ---------------- Helpers ---------------- */
    function makeRBox(w, h, d, segs, rad) {
      if (THREE.RoundedBoxGeometry) {
        return new RoundedBox(w, h, d, segs || 4, Math.min(rad || 0.03, Math.min(w, h, d) * 0.45));
      }
      return new THREE.BoxGeometry(w, h, d);
    }

    function addMesh(parent, geo, mat, x, y, z, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }

    /* ---------------- Procedural Canvas Textures ---------------- */
    function createWoodTexture(baseHex, streakHex, darkHex, seedStart) {
      var c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      var g = c.getContext("2d");
      g.fillStyle = baseHex;
      g.fillRect(0, 0, 512, 512);

      var s = seedStart || 77;
      function rnd() {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      }

      for (var y = 0; y < 512; y += 2) {
        var wave = Math.sin(y * 0.035) * 0.5 + 0.5;
        g.fillStyle = rnd() > 0.35 ? streakHex : darkHex;
        g.globalAlpha = 0.08 + wave * 0.14 + rnd() * 0.08;
        g.fillRect(0, y, 512, 1 + Math.floor(rnd() * 2.5));
      }
      // Subtle organic cathedrals
      g.globalAlpha = 0.1;
      g.strokeStyle = darkHex;
      for (var k = 0; k < 24; k++) {
        g.lineWidth = 1 + rnd() * 2.2;
        g.beginPath();
        var by = rnd() * 512;
        for (var x = 0; x <= 512; x += 16) {
          var yy = by + Math.sin(x * 0.015 + k) * (8 + rnd() * 6);
          if (x === 0) g.moveTo(x, yy);
          else g.lineTo(x, yy);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function createAOTexture(strength) {
      var c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      var g = c.getContext("2d");
      var grd = g.createRadialGradient(128, 128, 12, 128, 128, 124);
      grd.addColorStop(0, "rgba(10, 8, 6, " + (strength || 0.42) + ")");
      grd.addColorStop(0.55, "rgba(10, 8, 6, " + ((strength || 0.42) * 0.48) + ")");
      grd.addColorStop(1, "rgba(10, 8, 6, 0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }

    function createGlowPoolTexture() {
      var c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      var g = c.getContext("2d");
      var grd = g.createRadialGradient(128, 128, 6, 128, 128, 124);
      grd.addColorStop(0, "rgba(255, 198, 120, 0.72)");
      grd.addColorStop(0.4, "rgba(248, 122, 54, 0.34)");
      grd.addColorStop(0.75, "rgba(240, 82, 32, 0.08)");
      grd.addColorStop(1, "rgba(240, 82, 32, 0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createVinylTexture() {
      var c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      var g = c.getContext("2d");
      var cx = 256, cy = 256;
      g.fillStyle = "#0e0e10";
      g.fillRect(0, 0, 512, 512);

      // Anisotropic sheen wedges (read unmistakably as spinning vinyl!)
      g.save();
      g.translate(cx, cy);
      for (var w = 0; w < 2; w++) {
        g.rotate(Math.PI);
        var grd = g.createLinearGradient(-220, -40, 220, 40);
        grd.addColorStop(0, "rgba(255,255,255,0)");
        grd.addColorStop(0.45, "rgba(255,244,225,0.16)");
        grd.addColorStop(0.55, "rgba(255,244,225,0.03)");
        grd.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, 248, -0.32, 0.32);
        g.closePath();
        g.fill();
      }
      g.restore();

      // Fine micro-grooves + track separation bands
      for (var r = 88; r < 248; r += 2.2) {
        var gap = (r > 130 && r < 134) || (r > 176 && r < 180) || (r > 214 && r < 218);
        g.strokeStyle = gap ? "#2c2b2f" : (r % 4 < 2 ? "#19191d" : "#111114");
        g.lineWidth = gap ? 2.4 : 1.0;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.stroke();
      }

      // Vivid asymmetric 70s Swiss center label (rotation is obvious even at wide distance!)
      g.fillStyle = "#f2ead9";
      g.beginPath();
      g.arc(cx, cy, 82, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "#c92b2a";
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, 82, -Math.PI * 0.5, Math.PI * 0.5);
      g.closePath();
      g.fill();

      g.fillStyle = "#143025";
      g.fillRect(cx - 82, cy - 10, 164, 20);
      g.fillStyle = "#fbf3e2";
      g.font = "bold 13px monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("SNOWLIGHT · 33", cx, cy);

      // Tiny warm gold side dot
      g.fillStyle = "#f2c563";
      g.beginPath();
      g.arc(cx - 34, cy - 34, 11, 0, Math.PI * 2);
      g.fill();

      // Center hole ring
      g.fillStyle = "#0b0a0a";
      g.beginPath();
      g.arc(cx, cy, 9, 0, Math.PI * 2);
      g.fill();

      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createAlbumCoverTexture(palette) {
      var c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      var g = c.getContext("2d");
      g.fillStyle = palette.bg;
      g.fillRect(0, 0, 256, 256);

      // Mid-century graphic sun + stripe waves
      g.fillStyle = palette.accent;
      g.beginPath();
      g.arc(128, 116, 62, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = palette.band;
      for (var y = 118; y < 192; y += 16) {
        g.fillRect(36, y, 184, 7);
      }

      g.fillStyle = palette.ink;
      g.font = "bold 22px sans-serif";
      g.textAlign = "left";
      g.fillText(palette.title, 22, 222);
      g.font = "11px monospace";
      g.fillText(palette.sub, 22, 238);

      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createVUTexture() {
      var c = document.createElement("canvas");
      c.width = 160;
      c.height = 96;
      var g = c.getContext("2d");
      g.fillStyle = "#f4c97d";
      g.fillRect(0, 0, 160, 96);
      // Warm backlit falloff
      var grd = g.createRadialGradient(80, 96, 8, 80, 62, 92);
      grd.addColorStop(0, "rgba(255, 246, 210, 0.8)");
      grd.addColorStop(1, "rgba(180, 108, 28, 0.35)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 160, 96);

      // Scale arc
      g.strokeStyle = "#1c1610";
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(80, 88, 62, Math.PI * 1.18, Math.PI * 1.82);
      g.stroke();

      g.strokeStyle = "#e03d1f";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(80, 88, 62, Math.PI * 1.66, Math.PI * 1.82);
      g.stroke();

      g.fillStyle = "#1c1610";
      g.font = "bold 16px monospace";
      g.textAlign = "center";
      g.fillText("VU", 80, 56);

      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    /* ---------------- Dynamic CRT Screen Canvas (Modes 0 / 1 / 2) ---------------- */
    var crtCanvas = document.createElement("canvas");
    crtCanvas.width = 512;
    crtCanvas.height = 352;
    var crtCtx = crtCanvas.getContext("2d");
    var crtTex = new THREE.CanvasTexture(crtCanvas);
    crtTex.colorSpace = THREE.SRGBColorSpace;
    crtTex.minFilter = THREE.LinearFilter;
    crtTex.magFilter = THREE.LinearFilter;

    function drawCRT(mode, t, st) {
      var g = crtCtx;
      var W = 512, H = 352;
      var opts = st || {};
      var tr = Array.isArray(opts.tracks) && opts.tracks.length === 5 ? opts.tracks : [true, false, false, false, false];
      var pianoOn = Boolean(opts.piano !== undefined ? opts.piano : tr[0]);
      var playing = Boolean(opts.playing);
      var beat = Number.isFinite(opts.beat) ? ((opts.beat % 1) + 1) % 1 : 0;
      var hit = !opts.still && playing ? Math.pow(1 - beat, 2.4) : 0;

      if (mode === 0) {
        // 0: Snowy Christmas twilight ridge + animated mini Piano keyboard (Track 0)
        var px = 8;
        var skyColors = [
          "#0d2028", "#16333c", "#1e4444", "#2c5448",
          "#604338", "#a8442f", "#d97732", "#f2b85c"
        ];
        var bandH = Math.ceil((H * 0.62) / skyColors.length);
        for (var bi = 0; bi < skyColors.length; bi++) {
          g.fillStyle = skyColors[bi];
          g.fillRect(0, bi * bandH, W, bandH + 1);
        }
        // Soft pixel falling snowflakes
        g.fillStyle = "#fff5e0";
        for (var sf = 0; sf < 26; sf++) {
          var sfx = (((sf * 73 + 19) + Math.floor(t * (sf % 3 + 1) * 6)) % W);
          var sfy = (((sf * 41 + 7) + Math.floor(t * (sf % 2 + 1) * 14)) % Math.floor(H * 0.62));
          g.fillRect(Math.floor(sfx / px) * px, Math.floor(sfy / px) * px, px * 0.55, px * 0.55);
        }
        // Warm golden winter moon
        var sunCx = Math.floor(W * 0.5 / px) * px;
        var sunCy = Math.floor(H * 0.34 / px) * px;
        var sunR = 54;
        for (var y = -sunR; y <= sunR; y += px) {
          for (var x = -sunR; x <= sunR; x += px) {
            if (x * x + y * y <= sunR * sunR) {
              g.fillStyle = y < -10 ? "#fff6d2" : "#f5c55d";
              g.fillRect(sunCx + x, sunCy + y, px, px);
            }
          }
        }
        // Snowy pine ridge
        g.fillStyle = "#16342a";
        for (var mx = 0; mx < W; mx += px) {
          var hVal = Math.abs(Math.sin(mx * 0.011 + 0.6)) * 52 + Math.abs(Math.cos(mx * 0.025)) * 28;
          var my = Math.floor((H * 0.64 - hVal) / px) * px;
          g.fillRect(mx, my, px, H - my);
          g.fillStyle = "#f4ebd7";
          g.fillRect(mx, my, px, px * 0.7);
          g.fillStyle = "#16342a";
        }
        // Retro Piano Keyboard Dock across lower third
        var kbY = H - 102;
        g.fillStyle = "#111b17";
        g.fillRect(0, kbY - 26, W, 128);
        g.fillStyle = pianoOn ? "#f2c563" : "#6f8078";
        g.font = "bold 14px monospace";
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillText("SNOWLIGHT // PIANO", 22, kbY - 12);
        g.textAlign = "right";
        g.fillText(pianoOn ? (playing ? "PLAYING ●" : "ARMED") : "TAP TO PLAY", W - 22, kbY - 12);
        var whiteN = 14;
        var kw = (W - 36) / whiteN;
        var activeKey = pianoOn ? Math.floor((t * 3.1 + (playing ? 1 : 0)) % whiteN) : -1;
        var activeKey2 = pianoOn ? (activeKey + 4) % whiteN : -1;
        for (var wk = 0; wk < whiteN; wk++) {
          var lit = wk === activeKey || wk === activeKey2;
          g.fillStyle = lit ? (hit > 0.3 ? "#ffe89e" : "#f2c563") : "#f5ecda";
          g.fillRect(18 + wk * kw + 2, kbY + 2, kw - 4, 88);
          g.fillStyle = lit ? "#c92b2a" : "#c8baa2";
          g.fillRect(18 + wk * kw + 2, kbY + 80, kw - 4, 10);
        }
        for (var bk = 0; bk < whiteN - 1; bk++) {
          var mod = bk % 7;
          if (mod === 2 || mod === 6) continue;
          g.fillStyle = "#17201c";
          g.fillRect(18 + (bk + 1) * kw - kw * 0.28, kbY + 2, kw * 0.56, 52);
        }
      } else if (mode === 1) {
        // 1: Holiday 5-Voice Console Terminal
        g.fillStyle = "#0e1d18";
        g.fillRect(0, 0, W, H);
        g.fillStyle = "#df3b32";
        g.fillRect(16, 16, W - 32, 32);
        g.fillStyle = "#fbf4e6";
        g.font = "bold 16px monospace";
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillText("SNOWLIGHT // 5-VOICE CONSOLE", 28, 32);
        g.textAlign = "right";
        g.fillText("100 BPM", W - 28, 32);
        var names = ["01 PIANO    [MONITOR]", "02 CELESTA  [LAMP]   ", "03 BASS     [VINYL]  ", "04 BELLS    [WINDOW] ", "05 STRINGS  [PRINT]  "];
        g.textAlign = "left";
        g.font = "16px monospace";
        for (var li = 0; li < 5; li++) {
          var on = Boolean(tr[li]);
          g.fillStyle = on ? "#f2c563" : "#6f8d82";
          g.fillText((on ? "● " : "○ ") + names[li] + (on ? " ON" : " --"), 32, 82 + li * 36);
        }
        var actCount = tr.filter(Boolean).length;
        g.fillStyle = "#fbf4e6";
        g.fillText("ENSEMBLE: " + actCount + " / 5   " + (playing ? "LIVE" : "PAUSED"), 32, 282);
        if (Math.floor(t * 2.4) % 2 === 0) {
          g.fillStyle = "#f2c563";
          g.fillRect(32, 310, 14, 18);
        }
      } else {
        // 2: Festive Gold/Crimson/Mint Oscilloscope
        g.fillStyle = "#101e1a";
        g.fillRect(0, 0, W, H);
        g.strokeStyle = "rgba(245, 232, 204, 0.14)";
        g.lineWidth = 1;
        for (var gx = 32; gx < W; gx += 48) {
          g.beginPath(); g.moveTo(gx, 20); g.lineTo(gx, H - 20); g.stroke();
        }
        for (var gy = 28; gy < H; gy += 48) {
          g.beginPath(); g.moveTo(20, gy); g.lineTo(W - 20, gy); g.stroke();
        }
        var bars = 24;
        var bw = (W - 64) / bars;
        for (var b = 0; b < bars; b++) {
          var v = 0.22 + 0.72 * Math.abs(Math.sin(t * 3.1 + b * 0.42)) * (0.65 + 0.35 * hit);
          var bh = v * (pianoOn ? 94 : 44);
          g.fillStyle = b % 3 === 0 ? "#df3b32" : (b % 3 === 1 ? "#f2c563" : "#44b380");
          g.fillRect(32 + b * bw + 2, H - 26 - bh, bw - 5, bh);
        }
        g.save();
        g.translate(W * 0.5, H * 0.41);
        g.strokeStyle = "#f2c563";
        g.lineWidth = 5;
        g.beginPath();
        for (var k = 0; k <= 180; k++) {
          var ang = (k / 180) * Math.PI * 2;
          var lx = Math.sin(ang * 3 + t * 1.4) * (145 + hit * 24);
          var ly = Math.sin(ang * 2 - t * 0.9) * (76 + hit * 14);
          if (k === 0) g.moveTo(lx, ly); else g.lineTo(lx, ly);
        }
        g.stroke();
        g.strokeStyle = "#fbf4e6";
        g.lineWidth = 2.4;
        g.beginPath();
        for (var k2 = 0; k2 <= 180; k2++) {
          var ang2 = (k2 / 180) * Math.PI * 2;
          var lx2 = Math.sin(ang2 * 4 - t * 1.1) * 124;
          var ly2 = Math.sin(ang2 * 3 + t * 1.6) * 64;
          if (k2 === 0) g.moveTo(lx2, ly2); else g.lineTo(lx2, ly2);
        }
        g.stroke();
        g.restore();
        g.fillStyle = "#f2c563";
        g.font = "bold 14px monospace";
        g.textAlign = "left";
        g.fillText("SNOWLIGHT / WAVE", 28, 34);
        g.textAlign = "right";
        g.fillText(playing ? "ON AIR" : "STANDBY", W - 28, 34);
      }

      // Subtle CRT scanlines + soft vignette
      g.fillStyle = "rgba(0, 0, 0, 0.14)";
      for (var sy2 = 0; sy2 < H; sy2 += 4) {
        g.fillRect(0, sy2, W, 1);
      }
      var vig = g.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, W * 0.62);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      g.fillStyle = vig;
      g.fillRect(0, 0, W, H);

      crtTex.needsUpdate = true;
    }

    /* ---------------- Shared Tactile Materials ---------------- */
    var walnutTex = createWoodTexture("#6b4428", "#8d5d38", "#3e2412", 101);
    var walnutDarkTex = createWoodTexture("#4c2e19", "#694125", "#2c180c", 307);
    var aoTex = createAOTexture(0.46);
    var aoSoftTex = createAOTexture(0.28);
    var glowPoolTex = createGlowPoolTexture();
    var vinylTex = createVinylTexture();
    var vuTex = createVUTexture();

    var matWalnut = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.46, metalness: 0.05 });
    var matWalnutDark = new THREE.MeshStandardMaterial({ map: walnutDarkTex, roughness: 0.56, metalness: 0.04 });
    var matIvory = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.34, metalness: 0.04 });
    var matCreamTrim = new THREE.MeshStandardMaterial({ color: 0xe9dfd0, roughness: 0.42, metalness: 0.04 });
    var matInk = new THREE.MeshStandardMaterial({ color: 0x1a1917, roughness: 0.52, metalness: 0.14 });
    var matFelt = new THREE.MeshStandardMaterial({ color: 0x262522, roughness: 0.92, metalness: 0.0 });
    var matChrome = new THREE.MeshStandardMaterial({ color: 0xd9d7d2, roughness: 0.2, metalness: 0.88 });
    var matAlum = new THREE.MeshStandardMaterial({ color: 0xc2beb6, roughness: 0.32, metalness: 0.78 });
    var matBrass = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.84 });
    var matOrangeLamp = new THREE.MeshStandardMaterial({
      color: 0xf24722,
      roughness: 0.22,
      metalness: 0.24,
      emissive: 0x5c1404,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide
    });
    var matLampDiffuser = new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      roughness: 0.35,
      metalness: 0.0,
      emissive: 0xffb347,
      emissiveIntensity: 1.35
    });
    var matAmberChair = new THREE.MeshStandardMaterial({ color: 0xe67924, roughness: 0.68, metalness: 0.02 });
    var matAmberDark = new THREE.MeshStandardMaterial({ color: 0xc45e16, roughness: 0.74, metalness: 0.02 });
    var matVinylDisc = new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.18, metalness: 0.25 });
    var matCRT = new THREE.MeshStandardMaterial({
      map: crtTex,
      emissive: 0xffffff,
      emissiveMap: crtTex,
      emissiveIntensity: 1.1,
      roughness: 0.16,
      metalness: 0.08
    });
    var matVU = new THREE.MeshStandardMaterial({
      map: vuTex,
      emissive: 0xffb347,
      emissiveMap: vuTex,
      emissiveIntensity: 0.65,
      roughness: 0.2
    });
    var matAO = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
    var matAOSoft = new THREE.MeshBasicMaterial({ map: aoSoftTex, transparent: true, depthWrite: false });
    var matGlowPool = new THREE.MeshBasicMaterial({
      map: glowPoolTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85
    });
    var matGreenLED = new THREE.MeshStandardMaterial({
      color: 0x4ef095, emissive: 0x3ee082, emissiveIntensity: 1.2, roughness: 0.25
    });
    var matStrobeLED = new THREE.MeshStandardMaterial({
      color: 0xff5a26, emissive: 0xff4514, emissiveIntensity: 1.4, roughness: 0.2
    });
    var matCork = new THREE.MeshStandardMaterial({ color: 0xb68652, roughness: 0.9 });
    var matRedAccent = new THREE.MeshStandardMaterial({ color: 0xf24722, roughness: 0.35, metalness: 0.1 });

    /* ========================================================================
     *  ① WORKSTATION: x ∈ [-3.65, 0.9], z ∈ [-2.94, -1.5], desktop y = 1.15
     * ======================================================================== */
    var deskGroup = new THREE.Group();
    deskGroup.name = "workstation";
    var deskMinX = -3.65, deskMaxX = 0.9;
    var deskW = deskMaxX - deskMinX;         // 4.55
    var deskCx = (deskMinX + deskMaxX) * 0.5; // -1.375
    var deskMinZ = -2.94, deskMaxZ = -1.5;
    var deskD = deskMaxZ - deskMinZ;         // 1.44
    var deskCz = (deskMinZ + deskMaxZ) * 0.5; // -2.22
    var deskTopY = 1.15;
    var topThick = 0.11;

    // Tabletop flush at y = 1.15
    addMesh(deskGroup, makeRBox(deskW, topThick, deskD, 4, 0.03), matWalnut,
      deskCx, deskTopY - topThick * 0.5, deskCz);

    // Subtle dark apron rail under desktop
    addMesh(deskGroup, makeRBox(deskW - 0.55, 0.08, deskD - 0.32, 2, 0.015), matWalnutDark,
      deskCx, deskTopY - topThick - 0.035, deskCz - 0.05);

    // Left pedestal drawer cabinet (ivory outer body + walnut recessed handles)
    var pedW = 0.96, pedH = 0.80, pedD = 1.16;
    var pedX = deskMinX + 0.56;
    var pedBaseY = 0.24;
    addMesh(deskGroup, makeRBox(pedW, pedH, pedD, 4, 0.03), matIvory,
      pedX, pedBaseY + pedH * 0.5, deskCz - 0.02);
    // Two drawer faces & walnut recessed pulls
    for (var dr = 0; dr < 2; dr++) {
      var dy = pedBaseY + 0.21 + dr * 0.38;
      addMesh(deskGroup, makeRBox(pedW - 0.10, 0.32, 0.05, 3, 0.015), matCreamTrim,
        pedX, dy, deskCz - 0.02 + pedD * 0.5 + 0.012);
      addMesh(deskGroup, makeRBox(0.28, 0.045, 0.04, 2, 0.01), matWalnutDark,
        pedX, dy + 0.06, deskCz - 0.02 + pedD * 0.5 + 0.045);
    }
    // Short walnut pedestal legs resting cleanly at y = 0
    var legGeoShort = new THREE.CylinderGeometry(0.038, 0.026, pedBaseY, 12);
    var capGeoShort = new THREE.CylinderGeometry(0.029, 0.026, 0.045, 12);
    [[-0.36, -0.44], [0.36, -0.44], [-0.36, 0.44], [0.36, 0.44]].forEach(function (off) {
      addMesh(deskGroup, legGeoShort, matWalnutDark, pedX + off[0], pedBaseY * 0.5, deskCz - 0.02 + off[1]);
      addMesh(deskGroup, capGeoShort, matBrass, pedX + off[0], 0.0225, deskCz - 0.02 + off[1]);
    });

    // Right-side sculptural splayed walnut trestle legs (prominent from (+7,+6,+10))
    var tLegX = deskMaxX - 0.30;
    var tLegH = deskTopY - topThick;
    var tLegGeo = new THREE.CylinderGeometry(0.046, 0.028, tLegH + 0.02, 12);
    [-0.50, 0.46].forEach(function (lz) {
      var tiltZ = lz < 0 ? 0.05 : -0.05;
      addMesh(deskGroup, tLegGeo, matWalnut, tLegX, tLegH * 0.5, deskCz + lz, tiltZ, 0, -0.04);
      addMesh(deskGroup, new THREE.CylinderGeometry(0.031, 0.027, 0.055, 12), matBrass,
        tLegX + 0.02, 0.0275, deskCz + lz);
    });
    // Stretcher bar between right trestle legs
    addMesh(deskGroup, makeRBox(0.06, 0.06, 0.98, 2, 0.015), matWalnutDark, tLegX, 0.34, deskCz - 0.02);

    // Desk floor AO shadow
    var deskAO = new THREE.Mesh(new THREE.PlaneGeometry(deskW + 0.5, deskD + 0.55), matAO);
    deskAO.rotation.x = -Math.PI / 2;
    deskAO.position.set(deskCx, 0.004, deskCz + 0.08);
    deskGroup.add(deskAO);

    // Charcoal felt desk pad (sits flush on y = 1.15)
    addMesh(deskGroup, makeRBox(1.88, 0.012, 0.78, 2, 0.006), matFelt,
      -1.26, deskTopY + 0.006, -1.86);

    /* ---- ①A: 70s Retro-Futuristic Ivory CRT Monitor (CLICKABLE `screen`) ---- */
    // Exact center target: (-1.35, 1.97, -2.16), facing +Z
    var screenGroup = new THREE.Group();
    screenGroup.name = "crt-screen";
    var crtCx = -1.35, crtCy = 1.97, crtCz = -2.16;

    // Flared swivel pedestal resting cleanly on desktop y = 1.15
    var pedPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.38, 0),
      new THREE.Vector2(0.34, 0.055),
      new THREE.Vector2(0.18, 0.14),
      new THREE.Vector2(0.21, 0.28),
      new THREE.Vector2(0.28, 0.32),
      new THREE.Vector2(0.001, 0.32)
    ];
    addMesh(screenGroup, new THREE.LatheGeometry(pedPts, 28), matCreamTrim, crtCx, deskTopY, crtCz);

    // CRT base AO shadow on walnut top
    var crtAO = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.85), matAOSoft);
    crtAO.rotation.x = -Math.PI / 2;
    crtAO.position.set(crtCx, deskTopY + 0.003, crtCz);
    screenGroup.add(crtAO);

    // Plump rounded ivory 70s front shell (centered at exact crtCx, crtCy, crtCz)
    addMesh(screenGroup, makeRBox(1.38, 1.06, 0.62, 6, 0.14), matIvory,
      crtCx, crtCy, crtCz + 0.04);

    // Tapered rear CRT housing box (gives authentic deep silhouette from (+7,+6,+10))
    addMesh(screenGroup, makeRBox(0.96, 0.78, 0.44, 5, 0.09), matCreamTrim,
      crtCx, crtCy + 0.02, crtCz - 0.36);

    // Top & right-side ventilation louvers (crisp dark recessed bars)
    var louverGeo = new THREE.BoxGeometry(0.018, 0.035, 0.32);
    for (var lv = 0; lv < 6; lv++) {
      addMesh(screenGroup, louverGeo, matInk, crtCx - 0.28 + lv * 0.11, crtCy + 0.42, crtCz - 0.36);
    }
    var sideLouverGeo = new THREE.BoxGeometry(0.02, 0.026, 0.26);
    for (var sl = 0; sl < 5; sl++) {
      addMesh(screenGroup, sideLouverGeo, matInk, crtCx + 0.485, crtCy + 0.18 - sl * 0.075, crtCz - 0.36);
    }

    // Recessed dark bezel around glass tube
    addMesh(screenGroup, makeRBox(1.18, 0.82, 0.08, 4, 0.07), matInk,
      crtCx, crtCy + 0.03, crtCz + 0.33);

    // HUGE bright glowing curved-feel CRT screen facing +Z
    var scrMesh = addMesh(screenGroup, new THREE.PlaneGeometry(1.06, 0.71), matCRT,
      crtCx, crtCy + 0.03, crtCz + 0.375);
    scrMesh.castShadow = false;

    // Chin controls: orange power button, two tiny rotary contrast dials, green LED
    addMesh(screenGroup, makeRBox(0.11, 0.055, 0.04, 2, 0.012), matRedAccent,
      crtCx + 0.44, crtCy - 0.42, crtCz + 0.345);
    addMesh(screenGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.035, 16), matAlum,
      crtCx + 0.27, crtCy - 0.42, crtCz + 0.345, Math.PI / 2, 0, 0);
    addMesh(screenGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.035, 16), matAlum,
      crtCx + 0.18, crtCy - 0.42, crtCz + 0.345, Math.PI / 2, 0, 0);
    addMesh(screenGroup, new THREE.SphereGeometry(0.016, 10, 10), matGreenLED,
      crtCx - 0.46, crtCy - 0.42, crtCz + 0.355);

    deskGroup.add(screenGroup);

    /* ---- ①B: Mechanical Keyboard (InstancedMesh keycaps = 1 draw call!) ---- */
    var kbX = -1.35, kbZ = -1.68;
    addMesh(deskGroup, makeRBox(1.06, 0.065, 0.38, 3, 0.022), matIvory, kbX, deskTopY + 0.04, kbZ, 0.09, 0, 0);

    var keyRows = [
      { n: 12, z: -0.115 },
      { n: 12, z: -0.042 },
      { n: 11, z: 0.032 },
      { custom: [
        { x: -0.425, w: 1.4, role: "dark" },
        { x: -0.315, w: 1.1, role: "dark" },
        { x:  0.000, w: 4.5, role: "cream" }, // clean non-overlapping spacebar
        { x:  0.295, w: 1.1, role: "dark" },
        { x:  0.395, w: 1.2, role: "dark" }
      ], z: 0.106 }
    ];
    var totalKeys = 12 + 12 + 11 + 5;
    var keyGeo = makeRBox(0.062, 0.034, 0.058, 2, 0.009);
    var keyMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.03 });
    var keyInst = new THREE.InstancedMesh(keyGeo, keyMat, totalKeys);
    var dummy = new THREE.Object3D();
    var cCream = new THREE.Color(0xf6f0e6);
    var cDark = new THREE.Color(0x3a3733);
    var cOrange = new THREE.Color(0xf24a24);
    var kIdx = 0;
    for (var kr = 0; kr < keyRows.length; kr++) {
      var rInfo = keyRows[kr];
      if (rInfo.custom) {
        for (var ci = 0; ci < rInfo.custom.length; ci++) {
          var ck = rInfo.custom[ci];
          var cky = deskTopY + 0.086 - rInfo.z * 0.09;
          dummy.position.set(kbX + ck.x, cky, kbZ + rInfo.z);
          dummy.rotation.set(0.09, 0, 0);
          dummy.scale.set(ck.w, 1, 1);
          dummy.updateMatrix();
          keyInst.setMatrixAt(kIdx, dummy.matrix);
          keyInst.setColorAt(kIdx, ck.role === "dark" ? cDark : cCream);
          kIdx++;
        }
        continue;
      }
      var span = (rInfo.n - 1) * 0.079;
      for (var kc = 0; kc < rInfo.n; kc++) {
        var kx = kbX - span * 0.5 + kc * 0.079;
        var kz = kbZ + rInfo.z;
        var ky = deskTopY + 0.086 - rInfo.z * 0.09;
        dummy.position.set(kx, ky, kz);
        dummy.rotation.set(0.09, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        keyInst.setMatrixAt(kIdx, dummy.matrix);
        if ((kr === 0 && kc === 0) || (kr === 2 && kc === 10)) {
          keyInst.setColorAt(kIdx, cOrange);
        } else if (kc === 0 || kc === rInfo.n - 1) {
          keyInst.setColorAt(kIdx, cDark);
        } else {
          keyInst.setColorAt(kIdx, cCream);
        }
        kIdx++;
      }
    }
    keyInst.instanceMatrix.needsUpdate = true;
    if (keyInst.instanceColor) keyInst.instanceColor.needsUpdate = true;
    keyInst.castShadow = true;
    keyInst.receiveShadow = true;
    deskGroup.add(keyInst);

    /* ---- ①C: Retro Mouse, Studio Monitor Speakers, Audio Interface, Mug, Notebook ---- */
    // Rounded ivory mouse
    addMesh(deskGroup, makeRBox(0.16, 0.068, 0.25, 4, 0.032), matIvory, -0.58, deskTopY + 0.04, -1.68);
    addMesh(deskGroup, makeRBox(0.055, 0.015, 0.065, 2, 0.005), matRedAccent, -0.58, deskTopY + 0.073, -1.75);

    // Pair of warm walnut studio monitor speakers (angled inward)
    function makeSpeaker(x, z, rotY) {
      var sp = new THREE.Group();
      sp.position.set(x, deskTopY, z);
      sp.rotation.y = rotY;
      addMesh(sp, makeRBox(0.46, 0.68, 0.44, 4, 0.03), matWalnut, 0, 0.34, 0);
      addMesh(sp, makeRBox(0.39, 0.60, 0.04, 2, 0.015), matInk, 0, 0.34, 0.215);
      // Cream woofer cone + black dust cap
      addMesh(sp, new THREE.CylinderGeometry(0.135, 0.11, 0.035, 24), matCreamTrim, 0, 0.25, 0.23, Math.PI / 2, 0, 0);
      addMesh(sp, new THREE.SphereGeometry(0.045, 14, 12), matInk, 0, 0.25, 0.236);
      // Brass tweeter ring
      addMesh(sp, new THREE.CylinderGeometry(0.062, 0.056, 0.03, 20), matBrass, 0, 0.50, 0.23, Math.PI / 2, 0, 0);
      addMesh(sp, new THREE.SphereGeometry(0.025, 12, 10), matInk, 0, 0.50, 0.242);
      // Tiny green power LED
      addMesh(sp, new THREE.SphereGeometry(0.012, 8, 8), matGreenLED, 0.14, 0.58, 0.238);
      // Isolation pads
      var padAO = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), matAOSoft);
      padAO.rotation.x = -Math.PI / 2;
      padAO.position.set(0, 0.003, 0);
      sp.add(padAO);
      return sp;
    }
    deskGroup.add(makeSpeaker(-2.46, -2.32, 0.22));
    deskGroup.add(makeSpeaker(-0.24, -2.34, -0.22));

    // Compact dark audio interface on far left
    var aiGroup = new THREE.Group();
    aiGroup.position.set(-3.16, deskTopY, -2.18);
    aiGroup.rotation.y = 0.08;
    addMesh(aiGroup, makeRBox(0.62, 0.17, 0.42, 3, 0.02), matInk, 0, 0.085, 0);
    addMesh(aiGroup, makeRBox(0.56, 0.12, 0.025, 2, 0.01), matAlum, 0, 0.085, 0.21);
    for (var ak = 0; ak < 3; ak++) {
      addMesh(aiGroup, new THREE.CylinderGeometry(0.026, 0.026, 0.035, 14),
        ak === 2 ? matRedAccent : matInk, -0.17 + ak * 0.14, 0.085, 0.235, Math.PI / 2, 0, 0);
    }
    addMesh(aiGroup, new THREE.BoxGeometry(0.09, 0.016, 0.01), matGreenLED, 0.20, 0.115, 0.225);
    deskGroup.add(aiGroup);

    // Ceramic coffee mug on cork coaster (left foreground)
    addMesh(deskGroup, new THREE.CylinderGeometry(0.115, 0.115, 0.016, 20), matCork, -2.42, deskTopY + 0.008, -1.72);
    addMesh(deskGroup, new THREE.CylinderGeometry(0.088, 0.078, 0.18, 20), matIvory, -2.42, deskTopY + 0.106, -1.72);
    addMesh(deskGroup, new THREE.TorusGeometry(0.048, 0.014, 10, 16, Math.PI * 1.1), matIvory,
      -2.50, deskTopY + 0.11, -1.72, 0, 0, Math.PI * 0.5);
    addMesh(deskGroup, new THREE.CylinderGeometry(0.076, 0.076, 0.01, 18), matWalnutDark, -2.42, deskTopY + 0.182, -1.72);

    // Amber notebook & drafting pen (right foreground)
    addMesh(deskGroup, makeRBox(0.38, 0.035, 0.50, 2, 0.008), matAmberChair, -0.02, deskTopY + 0.018, -1.74, 0, -0.14, 0);
    addMesh(deskGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8), matBrass, 0.08, deskTopY + 0.046, -1.72, 0, 0.35, Math.PI / 2);

    /* ---- ①D: Designer Red-Orange Metal Mushroom Lamp (CLICKABLE `lamp`) ---- */
    // Exact shade center target: (0.36, 1.92, -2.04)
    var lampGroup = new THREE.Group();
    lampGroup.name = "mushroom-lamp";
    var lX = 0.36, lShadeY = 1.92, lZ = -2.04;
    var stemH = lShadeY - deskTopY; // 0.77

    var lampPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.22, 0.04),
      new THREE.Vector2(0.11, 0.16),
      new THREE.Vector2(0.075, 0.42),
      new THREE.Vector2(0.088, stemH - 0.12),
      new THREE.Vector2(0.14, stemH - 0.05),
      new THREE.Vector2(0.001, stemH - 0.05)
    ];
    addMesh(lampGroup, new THREE.LatheGeometry(lampPts, 32), matOrangeLamp, lX, deskTopY, lZ);

    // Plump spun-metal dome mushroom shade centered at (0.36, 1.92, -2.04)
    var shadePts = [
      new THREE.Vector2(0.001, 0.25),
      new THREE.Vector2(0.14, 0.235),
      new THREE.Vector2(0.26, 0.175),
      new THREE.Vector2(0.35, 0.075),
      new THREE.Vector2(0.375, -0.025),
      new THREE.Vector2(0.365, -0.085),
      new THREE.Vector2(0.325, -0.095)
    ];
    addMesh(lampGroup, new THREE.LatheGeometry(shadePts, 36), matOrangeLamp, lX, lShadeY, lZ);

    // Solid seamless frosted warm diffuser lens nested flush inside the dome rim (zero gap!)
    var diffMesh = addMesh(lampGroup, new THREE.SphereGeometry(0.34, 32, 18), matLampDiffuser,
      lX, lShadeY - 0.08, lZ);
    diffMesh.scale.set(1, 0.36, 1);
    diffMesh.castShadow = false;

    // Brass top finial & dainty pull-chain switch
    addMesh(lampGroup, new THREE.CylinderGeometry(0.042, 0.048, 0.032, 18), matBrass, lX, lShadeY + 0.245, lZ);
    addMesh(lampGroup, new THREE.CylinderGeometry(0.005, 0.005, 0.18, 6), matBrass, lX + 0.12, lShadeY - 0.20, lZ + 0.04);
    addMesh(lampGroup, new THREE.SphereGeometry(0.018, 10, 10), matBrass, lX + 0.12, lShadeY - 0.295, lZ + 0.04);

    // Local fake warm light pool on desk top (NO Three.js PointLight!)
    var lampGlowPool = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), matGlowPool);
    lampGlowPool.rotation.x = -Math.PI / 2;
    lampGlowPool.position.set(lX, deskTopY + 0.006, lZ);
    lampGroup.add(lampGlowPool);

    var lampAO = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), matAOSoft);
    lampAO.rotation.x = -Math.PI / 2;
    lampAO.position.set(lX, deskTopY + 0.002, lZ);
    lampGroup.add(lampAO);

    deskGroup.add(lampGroup);

    /* ---- ①E: Swivel Cushioned Amber-Orange Office Chair (x=-1.5, z=-0.65) ---- */
    var chairGroup = new THREE.Group();
    chairGroup.name = "office-chair";
    chairGroup.position.set(-1.5, 0, -0.65);
    // Angled away toward right-front so it never occludes the CRT monitor from (+7,+6,+10)
    chairGroup.rotation.y = 0.68;

    // 5-star matte black caster base touching y = 0
    for (var sp = 0; sp < 5; sp++) {
      var a = (sp / 5) * Math.PI * 2;
      var arm = new THREE.Group();
      arm.rotation.y = a;
      addMesh(arm, makeRBox(0.055, 0.045, 0.44, 2, 0.016), matInk, 0, 0.095, 0.22);
      addMesh(arm, new THREE.CylinderGeometry(0.036, 0.036, 0.042, 12), matInk, 0, 0.036, 0.41, 0, 0, Math.PI / 2);
      chairGroup.add(arm);
    }
    // Central pneumatic column
    addMesh(chairGroup, new THREE.CylinderGeometry(0.048, 0.058, 0.42, 16), matChrome, 0, 0.30, 0);
    addMesh(chairGroup, new THREE.CylinderGeometry(0.11, 0.08, 0.08, 16), matInk, 0, 0.50, 0);

    // Molded bright ivory outer seat shell + plump amber-orange cushion
    addMesh(chairGroup, makeRBox(0.76, 0.10, 0.72, 5, 0.048), matIvory, 0, 0.56, 0);
    addMesh(chairGroup, makeRBox(0.68, 0.13, 0.64, 6, 0.06), matAmberChair, 0, 0.65, 0.02);

    // Curved sculpted backrest (height top ~1.30, stays clear of CRT screen center y=1.97!)
    addMesh(chairGroup, makeRBox(0.72, 0.54, 0.11, 6, 0.052), matIvory, 0, 0.99, -0.32, -0.14, 0, 0);
    addMesh(chairGroup, makeRBox(0.64, 0.46, 0.12, 6, 0.055), matAmberChair, 0, 0.99, -0.26, -0.14, 0, 0);
    // Subtle ribbed stitching line
    addMesh(chairGroup, makeRBox(0.58, 0.02, 0.02, 2, 0.008), matAmberDark, 0, 0.99, -0.195, -0.14, 0, 0);

    // Sleek ivory/chrome armrests
    [-0.40, 0.40].forEach(function (ax) {
      addMesh(chairGroup, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10), matChrome, ax, 0.71, -0.02);
      addMesh(chairGroup, makeRBox(0.085, 0.045, 0.42, 3, 0.02), matIvory, ax, 0.84, -0.02);
    });

    // Chair floor AO shadow
    var chairAO = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), matAO);
    chairAO.rotation.x = -Math.PI / 2;
    chairAO.position.set(0, 0.004, 0);
    chairGroup.add(chairAO);

    group.add(deskGroup);
    group.add(chairGroup);

    /* ========================================================================
     *  ② FRONT-RIGHT VINTAGE VINYL CREDENZA: x ∈ [1.3, 3.8], z ∈ [0.45, 1.92]
     * ======================================================================== */
    var credGroup = new THREE.Group();
    credGroup.name = "vinyl-credenza";
    var cMinX = 1.3, cMaxX = 3.8;
    var cW = cMaxX - cMinX;             // 2.50
    var cCx = (cMinX + cMaxX) * 0.5;    // 2.55
    var cMinZ = 0.45, cMaxZ = 1.92;
    var cD = cMaxZ - cMinZ;             // 1.47
    var cCz = (cMinZ + cMaxZ) * 0.5;    // 1.185
    var credBaseY = 0.26;
    var credTopY = 1.06;
    var credBodyH = credTopY - credBaseY; // 0.80

    // Credenza floor AO shadow
    var credAO = new THREE.Mesh(new THREE.PlaneGeometry(cW + 0.55, cD + 0.55), matAO);
    credAO.rotation.x = -Math.PI / 2;
    credAO.position.set(cCx, 0.004, cCz + 0.04);
    credGroup.add(credAO);

    // 4 splayed tapered walnut legs with brass foot caps touching y = 0
    var cLegGeo = new THREE.CylinderGeometry(0.044, 0.028, credBaseY + 0.03, 12);
    [
      [-cW * 0.5 + 0.18, -cD * 0.5 + 0.18,  0.07, -0.07],
      [ cW * 0.5 - 0.18, -cD * 0.5 + 0.18, -0.07, -0.07],
      [-cW * 0.5 + 0.18,  cD * 0.5 - 0.18,  0.07,  0.07],
      [ cW * 0.5 - 0.18,  cD * 0.5 - 0.18, -0.07,  0.07]
    ].forEach(function (lg) {
      addMesh(credGroup, cLegGeo, matWalnutDark, cCx + lg[0], credBaseY * 0.5, cCz + lg[1], lg[3], 0, lg[2]);
      addMesh(credGroup, new THREE.CylinderGeometry(0.032, 0.028, 0.055, 12), matBrass,
        cCx + lg[0] - lg[2] * 0.2, 0.0275, cCz + lg[1] + lg[3] * 0.2);
    });

    // Outer walnut cabinet shell (top, bottom, back, left, right, 2 inner dividers)
    var panelT = 0.065;
    // Top & bottom
    addMesh(credGroup, makeRBox(cW, panelT, cD, 4, 0.022), matWalnut, cCx, credTopY - panelT * 0.5, cCz);
    addMesh(credGroup, makeRBox(cW, panelT, cD, 4, 0.02), matWalnut, cCx, credBaseY + panelT * 0.5, cCz);
    // Side walls (right +X wall visible to camera with recessed ivory trim inlay!)
    var sideH = credBodyH - panelT * 2;
    addMesh(credGroup, makeRBox(panelT, sideH, cD - 0.02, 3, 0.015), matWalnut, cMinX + panelT * 0.5, credBaseY + credBodyH * 0.5, cCz);
    addMesh(credGroup, makeRBox(panelT, sideH, cD - 0.02, 3, 0.015), matWalnut, cMaxX - panelT * 0.5, credBaseY + credBodyH * 0.5, cCz);
    addMesh(credGroup, makeRBox(0.018, sideH - 0.18, cD - 0.34, 2, 0.01), matCreamTrim,
      cMaxX + 0.002, credBaseY + credBodyH * 0.5, cCz);
    // Back panel
    addMesh(credGroup, new THREE.BoxGeometry(cW - panelT * 2, sideH, 0.045), matWalnutDark,
      cCx, credBaseY + credBodyH * 0.5, cMinZ + 0.04);

    // Inner dividers: 3 balanced bays across width
    var innerW = cW - panelT * 2; // 2.37
    var bayW = innerW / 3;        // 0.79
    var div1X = cMinX + panelT + bayW;
    var div2X = cMinX + panelT + bayW * 2;
    addMesh(credGroup, new THREE.BoxGeometry(0.042, sideH, cD - 0.10), matWalnutDark, div1X, credBaseY + credBodyH * 0.5, cCz + 0.01);
    addMesh(credGroup, new THREE.BoxGeometry(0.042, sideH, cD - 0.10), matWalnutDark, div2X, credBaseY + credBodyH * 0.5, cCz + 0.01);

    // Colorful Vinyl Record Sleeves in Left & Center Bays (1 InstancedMesh = 1 draw call!)
    var sleevePalette = [
      0xe84a27, 0xf4ece0, 0x2648b8, 0xf5a623, 0x168f5c,
      0x242220, 0xd85c87, 0xe8d5b2, 0x3b7ca5, 0xf26430
    ];
    var sleeveCount = 46;
    var slvGeo = new THREE.BoxGeometry(0.022, 0.58, 0.62);
    var slvMat = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.02 });
    var slvInst = new THREE.InstancedMesh(slvGeo, slvMat, sleeveCount);
    var sDummy = new THREE.Object3D();
    var sCol = new THREE.Color();
    var sIdx = 0;
    var rSeed = 919;
    function sRnd() { rSeed = (rSeed * 16807) % 2147483647; return (rSeed - 1) / 2147483646; }

    for (var bay = 0; bay < 2; bay++) {
      var bx0 = bay === 0 ? cMinX + panelT + 0.05 : div1X + 0.05;
      var num = bay === 0 ? 23 : 23;
      for (var si = 0; si < num; si++) {
        var sx = bx0 + si * 0.029;
        var tilt = (sRnd() - 0.5) * 0.06;
        if (si > num - 4) tilt = -0.09 - (si - (num - 4)) * 0.025;
        sDummy.position.set(sx, credBaseY + panelT + 0.295, cMaxZ - 0.42 + (sRnd() - 0.5) * 0.05);
        sDummy.rotation.set(0, (sRnd() - 0.5) * 0.04, tilt);
        sDummy.scale.set(0.82 + sRnd() * 0.35, 0.96 + sRnd() * 0.07, 1);
        sDummy.updateMatrix();
        slvInst.setMatrixAt(sIdx, sDummy.matrix);
        sCol.setHex(sleevePalette[(sIdx * 3 + Math.floor(sRnd() * 4)) % sleevePalette.length]);
        slvInst.setColorAt(sIdx, sCol);
        sIdx++;
      }
    }
    slvInst.instanceMatrix.needsUpdate = true;
    if (slvInst.instanceColor) slvInst.instanceColor.needsUpdate = true;
    slvInst.castShadow = true;
    slvInst.receiveShadow = true;
    credGroup.add(slvInst);

    // Right Bay: Bright Ivory Upper Drawer + Vintage Silver-Face Hi-Fi Amp with Twin VU Meters
    var rBayCx = (div2X + cMaxX - panelT) * 0.5;
    var rShelfY = credBaseY + panelT + 0.34;
    addMesh(credGroup, new THREE.BoxGeometry(bayW - 0.02, 0.036, cD - 0.10), matWalnutDark, rBayCx, rShelfY, cCz + 0.01);
    // Upper ivory drawer
    addMesh(credGroup, makeRBox(bayW - 0.08, 0.24, 0.05, 3, 0.015), matIvory, rBayCx, rShelfY + 0.16, cMaxZ - 0.06);
    addMesh(credGroup, makeRBox(0.24, 0.04, 0.04, 2, 0.01), matBrass, rBayCx, rShelfY + 0.16, cMaxZ - 0.015);
    // Lower vintage amp
    var ampY = credBaseY + panelT + 0.145;
    addMesh(credGroup, makeRBox(bayW - 0.11, 0.24, 0.62, 3, 0.016), matInk, rBayCx, ampY, cMaxZ - 0.40);
    addMesh(credGroup, makeRBox(bayW - 0.11, 0.20, 0.03, 2, 0.008), matAlum, rBayCx, ampY, cMaxZ - 0.085);
    // Twin warm-amber analog VU meters
    addMesh(credGroup, new THREE.PlaneGeometry(0.14, 0.084), matVU, rBayCx - 0.19, ampY + 0.03, cMaxZ - 0.068);
    addMesh(credGroup, new THREE.PlaneGeometry(0.14, 0.084), matVU, rBayCx - 0.02, ampY + 0.03, cMaxZ - 0.068);
    // VU indicator needles (subtle live jitter in tick!)
    var needleGeo = new THREE.BoxGeometry(0.008, 0.058, 0.006);
    needleGeo.translate(0, 0.029, 0);
    var vuNeedleL = addMesh(credGroup, needleGeo, matRedAccent, rBayCx - 0.19, ampY - 0.005, cMaxZ - 0.062);
    var vuNeedleR = addMesh(credGroup, needleGeo, matRedAccent, rBayCx - 0.02, ampY - 0.005, cMaxZ - 0.062);
    // Knurled aluminum tuning dials
    for (var ak2 = 0; ak2 < 3; ak2++) {
      addMesh(credGroup, new THREE.CylinderGeometry(0.034, 0.034, 0.038, 16), matChrome,
        rBayCx + 0.11 + ak2 * 0.085, ampY - 0.01, cMaxZ - 0.055, Math.PI / 2, 0, 0);
    }

    // Top-left accessory: "Now Playing" walnut stand + illustrated 12" album jacket
    var npTex = createAlbumCoverTexture({
      bg: "#f5eddc", accent: "#c92b2a", band: "#16372b", ink: "#14201c",
      title: "SNOWLIGHT", sub: "WINTER LP · 03"
    });
    var matNowPlaying = new THREE.MeshStandardMaterial({ map: npTex, roughness: 0.45 });
    addMesh(credGroup, makeRBox(0.36, 0.035, 0.18, 2, 0.01), matWalnutDark, 1.59, credTopY + 0.018, 0.86);
    addMesh(credGroup, makeRBox(0.54, 0.54, 0.025, 2, 0.008), matNowPlaying, 1.59, credTopY + 0.28, 0.82, -0.22, 0.22, 0);
    // Tiny carbon record brush next to stand
    addMesh(credGroup, makeRBox(0.22, 0.04, 0.05, 2, 0.01), matAlum, 1.58, credTopY + 0.02, 1.56, 0, 0.3, 0);

    // Top-right accessory: neat stack of 7" sleeves + brushed-aluminum stabilizer puck
    addMesh(credGroup, makeRBox(0.34, 0.032, 0.34, 2, 0.006), matAmberChair, 3.52, credTopY + 0.016, 1.52, 0, 0.12, 0);
    addMesh(credGroup, makeRBox(0.34, 0.026, 0.34, 2, 0.006), matIvory, 3.52, credTopY + 0.044, 1.52, 0, -0.06, 0);
    addMesh(credGroup, new THREE.CylinderGeometry(0.065, 0.072, 0.055, 20), matAlum, 3.52, credTopY + 0.085, 0.84);

    /* ---- ②A: Large Close-Up-Grade Turntable (CLICKABLE `vinyl`) ---- */
    // Exact center target: (2.55, 1.22, 1.14), resting cleanly on credTopY = 1.06
    var vinylGroup = new THREE.Group();
    vinylGroup.name = "turntable-vinyl";
    var vX = 2.55, vY = 1.22, vZ = 1.14;

    // 4 rubber/brass isolation feet (y = 1.06 -> 1.11)
    [[-0.54, -0.40], [0.54, -0.40], [-0.54, 0.40], [0.54, 0.40]].forEach(function (ft) {
      addMesh(vinylGroup, new THREE.CylinderGeometry(0.055, 0.048, 0.05, 16), matBrass,
        vX + ft[0], credTopY + 0.025, vZ + ft[1]);
    });

    // Plinth AO shadow on credenza top
    var ttAO = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.26), matAOSoft);
    ttAO.rotation.x = -Math.PI / 2;
    ttAO.position.set(vX, credTopY + 0.003, vZ);
    vinylGroup.add(ttAO);

    // Bright ivory rounded plinth + walnut lower trim skirt (centered cleanly around vY = 1.22)
    addMesh(vinylGroup, makeRBox(1.36, 0.055, 1.04, 4, 0.02), matWalnutDark, vX, credTopY + 0.075, vZ);
    addMesh(vinylGroup, makeRBox(1.34, 0.115, 1.02, 5, 0.032), matIvory, vX, credTopY + 0.155, vZ);

    // Rotating brushed-aluminum strobe platter + 12" vinyl LP
    var platterPivot = new THREE.Group();
    platterPivot.position.set(vX - 0.12, credTopY + 0.228, vZ + 0.01);

    // Heavy stepped aluminum platter
    addMesh(platterPivot, new THREE.CylinderGeometry(0.455, 0.468, 0.048, 48), matAlum, 0, 0, 0);
    // Thin black rubber slipmat lip
    addMesh(platterPivot, new THREE.CylinderGeometry(0.432, 0.432, 0.016, 48), matInk, 0, 0.028, 0);
    // 12" glossy jet-black vinyl LP with micro-grooves & vivid asymmetric Swiss label
    addMesh(platterPivot, new THREE.CylinderGeometry(0.422, 0.422, 0.014, 48), matVinylDisc, 0, 0.042, 0);
    // Brass center spindle pin
    addMesh(platterPivot, new THREE.CylinderGeometry(0.015, 0.015, 0.065, 14), matBrass, 0, 0.062, 0);

    vinylGroup.add(platterPivot);

    // S-curved Chrome Tonearm Pivot Assembly (right rear of platter)
    var armPivot = new THREE.Group();
    armPivot.position.set(vX + 0.46, credTopY + 0.25, vZ - 0.26);

    // Gimbal pedestal & ring housing
    addMesh(armPivot, new THREE.CylinderGeometry(0.095, 0.11, 0.06, 24), matAlum, 0, 0.0, 0);
    addMesh(armPivot, new THREE.CylinderGeometry(0.042, 0.042, 0.095, 16), matInk, 0, 0.065, 0);
    addMesh(armPivot, new THREE.TorusGeometry(0.056, 0.012, 10, 20), matChrome, 0, 0.095, 0, 0, Math.PI / 2, 0);

    // Counterweight cylinder behind pivot
    addMesh(armPivot, new THREE.CylinderGeometry(0.045, 0.045, 0.09, 20), matChrome, 0, 0.095, -0.14, Math.PI / 2, 0, 0);
    addMesh(armPivot, new THREE.CylinderGeometry(0.047, 0.047, 0.016, 20), matRedAccent, 0, 0.095, -0.10, Math.PI / 2, 0, 0);

    // Real S-curved chrome TubeGeometry tonearm
    var armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.095, -0.10),
      new THREE.Vector3(0, 0.095, 0.06),
      new THREE.Vector3(-0.04, 0.095, 0.24),
      new THREE.Vector3(0.02, 0.092, 0.42),
      new THREE.Vector3(-0.04, 0.088, 0.54)
    ]);
    addMesh(armPivot, new THREE.TubeGeometry(armCurve, 24, 0.011, 10, false), matChrome);

    // Headshell + finger lift + bright red-orange cartridge
    var hs = new THREE.Group();
    hs.position.set(-0.04, 0.086, 0.56);
    hs.rotation.y = -0.34;
    addMesh(hs, makeRBox(0.055, 0.024, 0.11, 2, 0.006), matInk, 0, 0, 0);
    addMesh(hs, makeRBox(0.036, 0.026, 0.055, 2, 0.005), matRedAccent, 0, -0.022, 0.015);
    addMesh(hs, new THREE.BoxGeometry(0.038, 0.008, 0.01), matChrome, 0.036, 0.005, 0.02, 0, 0, 0.35);
    armPivot.add(hs);

    vinylGroup.add(armPivot);

    // Turntable plinth front/side details: tonearm rest, pitch slider, Start/Stop button, strobe LED
    addMesh(vinylGroup, new THREE.CylinderGeometry(0.014, 0.018, 0.08, 10), matInk, vX + 0.50, credTopY + 0.245, vZ + 0.14);
    addMesh(vinylGroup, makeRBox(0.11, 0.022, 0.09, 2, 0.006), matAlum, vX - 0.54, credTopY + 0.222, vZ + 0.38);
    addMesh(vinylGroup, new THREE.CylinderGeometry(0.032, 0.032, 0.024, 16), matRedAccent, vX + 0.51, credTopY + 0.225, vZ + 0.38);
    // Pitch fader groove + silver knob
    addMesh(vinylGroup, makeRBox(0.032, 0.012, 0.24, 2, 0.004), matInk, vX + 0.54, credTopY + 0.214, vZ + 0.05);
    addMesh(vinylGroup, makeRBox(0.05, 0.028, 0.04, 2, 0.006), matChrome, vX + 0.54, credTopY + 0.226, vZ + 0.08);
    // Strobe glowing orange beacon
    var strobeLED = addMesh(vinylGroup, new THREE.SphereGeometry(0.022, 12, 12), matStrobeLED,
      vX - 0.50, credTopY + 0.228, vZ + 0.22);
    strobeLED.castShadow = false;

    credGroup.add(vinylGroup);
    group.add(credGroup);

    /* ---------------- Live State & Smooth Tick Loop ---------------- */
    var lastScreenMode = -1;
    var lastCRTDraw = -99;
    var spinAngle = 0;
    var spinSpeed = 1.65;
    var armProgress = 1; // 1 = playing on record, 0 = parked on rest
    var lastTickT = 0;

    // Initial crisp CRT draw
    drawCRT(0, 0, { tracks: [false, false, false, false, false], piano: false, playing: false });
    lastScreenMode = 0;
    lastCRTDraw = 0;
    armPivot.rotation.y = -0.34;
    armPivot.rotation.x = 0.0;

    function tick(t, state) {
      var time = Number.isFinite(t) ? t : 0;
      var dt = clamp(time - lastTickT, 0, 0.08);
      if (time < lastTickT) dt = 0.016;
      lastTickT = time;

      var st = state || {};
      var tracks = Array.isArray(st.tracks) && st.tracks.length === 5 ? st.tracks : null;
      var pianoOn = st.piano !== undefined ? Boolean(st.piano) : (tracks ? Boolean(tracks[0]) : true);
      var lampOn = st.lamp !== false;
      var vinylOn = st.vinyl !== false;
      var playing = Boolean(st.playing);
      var beat = Number.isFinite(st.beat) ? ((st.beat % 1) + 1) % 1 : 0;
      var beatHit = !st.still && playing ? Math.pow(1 - beat, 2.4) : 0;
      var scrMode = (typeof st.screen === "number") ? ((Math.round(st.screen) % 3) + 3) % 3 : 0;

      // Update CRT dynamic texture (~16fps or immediately when mode switches)
      if (scrMode !== lastScreenMode || Math.abs(time - lastCRTDraw) >= 0.06) {
        drawCRT(scrMode, time, { tracks: tracks, piano: pianoOn, playing: playing, beat: beat, still: st.still });
        lastScreenMode = scrMode;
        lastCRTDraw = time;
      }
      // Subtle monitor glow cue tied to Piano Track 0
      var targetScreenEm = pianoOn ? 1.15 + beatHit * 0.16 : 0.62;
      matCRT.emissiveIntensity += (targetScreenEm - matCRT.emissiveIntensity) * (st.still ? 1 : 0.25);

      // Mushroom lamp local emissive + tabletop light pool (warm low ember even when Celesta OFF)
      var targetGlow = lampOn ? 0.92 : 0.24;
      var lightMix = st.still ? 1 : 0.22;
      matLampDiffuser.emissiveIntensity += ((lampOn ? 1.65 + beatHit * 0.32 : 0.36) - matLampDiffuser.emissiveIntensity) * lightMix;
      matOrangeLamp.emissiveIntensity += ((lampOn ? 0.62 + beatHit * 0.14 : 0.14) - matOrangeLamp.emissiveIntensity) * lightMix;
      matGlowPool.opacity += (targetGlow - matGlowPool.opacity) * lightMix;
      lampGlowPool.visible = matGlowPool.opacity > 0.015;

      // Turntable platter inertia + tonearm pivot smoothly onto/off vinyl grooves
      var targetSpin = vinylOn ? 1.65 : 0;
      spinSpeed += (targetSpin - spinSpeed) * (st.still ? 1 : clamp(dt * 3.8 + 0.08, 0, 1));
      spinAngle -= spinSpeed * dt;
      platterPivot.rotation.y = spinAngle;

      var targetArm = vinylOn ? 1 : 0;
      armProgress += (targetArm - armProgress) * (st.still ? 1 : clamp(dt * 5.0 + 0.08, 0, 1));
      armPivot.rotation.y = 0.04 + armProgress * -0.38;
      // Lift tonearm subtly while transitioning between rest and record
      var liftArc = Math.sin(armProgress * Math.PI) * 0.065;
      armPivot.rotation.x = -liftArc - (1 - armProgress) * 0.015;

      // Strobe LED tracks vinyl state
      matStrobeLED.emissiveIntensity = vinylOn
        ? 1.15 + Math.sin(time * 12) * 0.25 + beatHit * 0.45
        : 0.12;

      // Analog VU meter needle bounce synced with Bass beat
      if (vinylOn) {
        vuNeedleL.rotation.z = -0.22 + beatHit * 0.34 + Math.sin(time * 7.5) * 0.18;
        vuNeedleR.rotation.z = -0.18 + beatHit * 0.32 + Math.cos(time * 6.8) * 0.2;
      } else {
        vuNeedleL.rotation.z += (0.58 - vuNeedleL.rotation.z) * (st.still ? 1 : 0.15);
        vuNeedleR.rotation.z += (0.58 - vuNeedleR.rotation.z) * (st.still ? 1 : 0.15);
      }
    }

    return {
      group: group,
      screen: screenGroup,
      lamp: lampGroup,
      vinyl: vinylGroup,
      tick: tick
    };
  }

  window.buildStudio = buildStudio;
})();
