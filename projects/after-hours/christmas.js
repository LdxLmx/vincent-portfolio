/* After Hours — Christmas Music Diorama Decor
 * Classic script exposing window.buildChristmas(THREE, world) -> { tree, tick(t, state) }.
 * Pure procedural Three.js (r160 + RoundedBoxGeometry), batched per material for low draw calls.
 * Adds no lights, no rAF, and no DOM listeners.
 */
(function () {
  "use strict";

  window.buildChristmas = function (T, world) {
    const pi = Math.PI;
    const tau = pi * 2;
    const { sin, cos, max, min, pow, abs, sqrt } = Math;
    const clamp = (v, a, b) => max(a, min(b, v));

    function rng(seed) {
      let s = seed >>> 0;
      return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }
    const rnd = rng(20251225);

    /* ---------- Self-Contained Textures ---------- */
    function makeRadialTex(size, stops, extraDraw) {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const g = c.getContext("2d");
      const r = size / 2;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      for (let i = 0; i < stops.length; i++) grad.addColorStop(stops[i][0], stops[i][1]);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      if (extraDraw) extraDraw(g, size);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    }

    const aoTex = makeRadialTex(128, [
      [0.0, "rgba(14, 8, 22, 0.62)"],
      [0.48, "rgba(14, 8, 22, 0.34)"],
      [0.82, "rgba(14, 8, 22, 0.08)"],
      [1.0, "rgba(14, 8, 22, 0.0)"],
    ]);

    const bulbGlowTex = makeRadialTex(128, [
      [0.0, "rgba(255, 252, 232, 1.0)"],
      [0.18, "rgba(255, 232, 164, 0.85)"],
      [0.46, "rgba(255, 190, 88, 0.34)"],
      [0.78, "rgba(255, 148, 48, 0.08)"],
      [1.0, "rgba(255, 120, 30, 0.0)"],
    ]);

    const starGlowTex = makeRadialTex(
      256,
      [
        [0.0, "rgba(255, 252, 220, 0.96)"],
        [0.14, "rgba(255, 226, 128, 0.72)"],
        [0.38, "rgba(255, 186, 68, 0.25)"],
        [0.72, "rgba(255, 145, 42, 0.06)"],
        [1.0, "rgba(255, 120, 30, 0.0)"],
      ],
      (g, size) => {
        const half = size / 2;
        g.save();
        g.translate(half, half);
        g.globalCompositeOperation = "lighter";
        for (let i = 0; i < 4; i++) {
          g.save();
          g.rotate((i * pi) / 4);
          const len = i % 2 === 0 ? half * 0.94 : half * 0.62;
          const w = i % 2 === 0 ? 10 : 6;
          const lg = g.createLinearGradient(-len, 0, len, 0);
          lg.addColorStop(0.0, "rgba(255,220,120,0)");
          lg.addColorStop(0.45, "rgba(255,244,200,0.38)");
          lg.addColorStop(0.5, "rgba(255,255,240,0.65)");
          lg.addColorStop(0.55, "rgba(255,244,200,0.38)");
          lg.addColorStop(1.0, "rgba(255,220,120,0)");
          g.fillStyle = lg;
          g.fillRect(-len, -w / 2, len * 2, w);
          g.restore();
        }
        g.restore();
      },
    );

    function makeKnitSkirtTex() {
      const s = 256;
      const c = document.createElement("canvas");
      c.width = s;
      c.height = s;
      const g = c.getContext("2d");
      const r = s / 2;
      g.fillStyle = "#f4ebda";
      g.fillRect(0, 0, s, s);
      // Soft radial knit rings
      g.save();
      g.translate(r, r);
      const shad = g.createRadialGradient(0, 0, r * 0.14, 0, 0, r);
      shad.addColorStop(0.0, "rgba(70, 44, 34, 0.22)");
      shad.addColorStop(0.52, "rgba(244, 235, 218, 0.0)");
      shad.addColorStop(0.88, "rgba(180, 152, 124, 0.18)");
      shad.addColorStop(1.0, "rgba(120, 92, 74, 0.28)");
      g.fillStyle = shad;
      g.beginPath();
      g.arc(0, 0, r, 0, tau);
      g.fill();
      // Subtle quilted radial seams
      g.strokeStyle = "rgba(176, 146, 118, 0.24)";
      g.lineWidth = 1.6;
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        g.beginPath();
        g.moveTo(cos(a) * r * 0.22, sin(a) * r * 0.22);
        g.lineTo(cos(a) * r * 0.96, sin(a) * r * 0.96);
        g.stroke();
      }
      // Classic Christmas red stitched band near rim
      g.strokeStyle = "#b82828";
      g.lineWidth = 11;
      g.beginPath();
      g.arc(0, 0, r * 0.87, 0, tau);
      g.stroke();
      // Antique brass inner dashed stitch
      g.strokeStyle = "#e0b254";
      g.lineWidth = 3;
      g.setLineDash([7, 7]);
      g.beginPath();
      g.arc(0, 0, r * 0.80, 0, tau);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, r * 0.935, 0, tau);
      g.stroke();
      g.setLineDash([]);
      // Soft cream pom-dot motif
      g.fillStyle = "#fbf3e3";
      for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24;
        g.beginPath();
        g.arc(cos(a) * r * 0.64, sin(a) * r * 0.64, 3.2, 0, tau);
        g.fill();
      }
      g.restore();
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    /* ---------- Lightweight Geometry Batcher ---------- */
    function mergeGeos(list) {
      if (!list.length) return null;
      let totalVerts = 0;
      const prepared = [];
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        const pos = g.attributes.position;
        if (!pos) {
          g.dispose();
          continue;
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        totalVerts += pos.count;
        prepared.push(g);
      }
      if (!totalVerts) return null;
      const positions = new Float32Array(totalVerts * 3);
      const normals = new Float32Array(totalVerts * 3);
      let off = 0;
      for (let i = 0; i < prepared.length; i++) {
        const g = prepared[i];
        positions.set(g.attributes.position.array, off);
        normals.set(g.attributes.normal.array, off);
        off += g.attributes.position.count * 3;
        g.dispose();
      }
      const merged = new T.BufferGeometry();
      merged.setAttribute("position", new T.BufferAttribute(positions, 3));
      merged.setAttribute("normal", new T.BufferAttribute(normals, 3));
      merged.computeBoundingSphere();
      return merged;
    }

    function makeHaloGeo() {
      const planes = [
        new T.PlaneGeometry(1, 1),
        new T.PlaneGeometry(1, 1),
        new T.PlaneGeometry(1, 1),
      ];
      planes[1].rotateY(pi / 2);
      planes[2].rotateX(pi / 2);
      let count = 0;
      const nonIdx = planes.map((p) => {
        const n = p.toNonIndexed();
        p.dispose();
        count += n.attributes.position.count;
        return n;
      });
      const pos = new Float32Array(count * 3);
      const uv = new Float32Array(count * 2);
      let po = 0;
      let uo = 0;
      for (let i = 0; i < nonIdx.length; i++) {
        const g = nonIdx[i];
        pos.set(g.attributes.position.array, po);
        uv.set(g.attributes.uv.array, uo);
        po += g.attributes.position.count * 3;
        uo += g.attributes.uv.count * 2;
        g.dispose();
      }
      const out = new T.BufferGeometry();
      out.setAttribute("position", new T.BufferAttribute(pos, 3));
      out.setAttribute("uv", new T.BufferAttribute(uv, 2));
      return out;
    }

    const tmpMat = new T.Matrix4();
    const tmpPos = new T.Vector3();
    const tmpQuat = new T.Quaternion();
    const tmpScale = new T.Vector3();
    const tmpEuler = new T.Euler();
    const upVec = new T.Vector3(0, 1, 0);

    function createBatcher(materials) {
      const buckets = new Map();
      function push(matKey, geo, matrix) {
        let arr = buckets.get(matKey);
        if (!arr) {
          arr = [];
          buckets.set(matKey, arr);
        }
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (matrix) g.applyMatrix4(matrix);
        if (!g.attributes.normal) g.computeVertexNormals();
        arr.push(g);
      }
      function add(matKey, geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
        tmpPos.set(x, y, z);
        tmpEuler.set(rx, ry, rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpScale.set(abs(sx), abs(sy), abs(sz));
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        push(matKey, geo, tmpMat);
      }
      function addDir(matKey, geo, x, y, z, dirVec, sx = 1, sy = sx, sz = sx) {
        tmpPos.set(x, y, z);
        tmpQuat.setFromUnitVectors(upVec, dirVec.clone().normalize());
        tmpScale.set(abs(sx), abs(sy), abs(sz));
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        push(matKey, geo, tmpMat);
      }
      function flush(parent, shadowFilter) {
        buckets.forEach((list, key) => {
          const merged = mergeGeos(list);
          if (!merged) return;
          const m = materials[key];
          const mesh = new T.Mesh(merged, m);
          const cast = shadowFilter ? shadowFilter(key, m) : !m.isMeshBasicMaterial;
          mesh.castShadow = cast;
          mesh.receiveShadow = !m.isMeshBasicMaterial;
          parent.add(mesh);
        });
      }
      return { add, addDir, push, flush };
    }

    /* ---------- Miniature Diorama Palette & PBR Materials ---------- */
    const mats = {
      pineDark: new T.MeshStandardMaterial({
        color: "#1b4a33",
        roughness: 0.84,
        metalness: 0.02,
        emissive: "#102819",
        emissiveIntensity: 0.25,
      }),
      pineMid: new T.MeshStandardMaterial({
        color: "#266141",
        roughness: 0.8,
        metalness: 0.02,
        emissive: "#173321",
        emissiveIntensity: 0.26,
      }),
      pineLight: new T.MeshStandardMaterial({
        color: "#36784f",
        roughness: 0.78,
        metalness: 0.02,
        emissive: "#1f422b",
        emissiveIntensity: 0.26,
      }),
      snow: new T.MeshStandardMaterial({
        color: "#f4ebd7",
        roughness: 0.88,
        metalness: 0.0,
        emissive: "#2f281f",
        emissiveIntensity: 0.22,
      }),
      walnut: new T.MeshStandardMaterial({
        color: "#6a3822",
        roughness: 0.74,
        metalness: 0.04,
      }),
      brass: new T.MeshStandardMaterial({
        color: "#dca14d",
        roughness: 0.28,
        metalness: 0.78,
        emissive: "#3b2408",
        emissiveIntensity: 0.16,
      }),
      goldBall: new T.MeshStandardMaterial({
        color: "#f2c35e",
        roughness: 0.2,
        metalness: 0.76,
        emissive: "#6b430e",
        emissiveIntensity: 0.28,
      }),
      redBall: new T.MeshStandardMaterial({
        color: "#c92424",
        roughness: 0.18,
        metalness: 0.26,
        emissive: "#4f0c0a",
        emissiveIntensity: 0.24,
      }),
      creamBall: new T.MeshStandardMaterial({
        color: "#f7efdc",
        roughness: 0.36,
        metalness: 0.1,
        emissive: "#40311d",
        emissiveIntensity: 0.2,
      }),
      redFabric: new T.MeshStandardMaterial({
        color: "#c42926",
        roughness: 0.72,
        metalness: 0.04,
        emissive: "#360a08",
        emissiveIntensity: 0.16,
      }),
      redDark: new T.MeshStandardMaterial({
        color: "#981e20",
        roughness: 0.74,
        metalness: 0.04,
      }),
      greenGift: new T.MeshStandardMaterial({
        color: "#21573b",
        roughness: 0.68,
        metalness: 0.04,
      }),
      creamGift: new T.MeshStandardMaterial({
        color: "#f2e7d0",
        roughness: 0.72,
        metalness: 0.02,
      }),
      goldRibbon: new T.MeshStandardMaterial({
        color: "#eab955",
        roughness: 0.34,
        metalness: 0.62,
        emissive: "#4d3209",
        emissiveIntensity: 0.2,
      }),
      cord: new T.MeshStandardMaterial({
        color: "#1a2820",
        roughness: 0.85,
        metalness: 0.08,
      }),
      starGold: new T.MeshStandardMaterial({
        color: "#ffd975",
        roughness: 0.22,
        metalness: 0.72,
        emissive: "#ffb83b",
        emissiveIntensity: 0.95,
      }),
    };

    // 5 track-linked warm fairy light materials for tree and walls
    const bulbHex = ["#fff2cb", "#ffd97e", "#ffc166", "#fff6df", "#ffd08a"];
    const treeBulbKeys = [];
    const wallBulbKeys = [];
    const treeBulbMats = [];
    const wallBulbMats = [];
    for (let i = 0; i < 5; i++) {
      const tk = "tb" + i;
      const wk = "wb" + i;
      const tm = new T.MeshStandardMaterial({
        color: bulbHex[i],
        roughness: 0.18,
        metalness: 0.05,
        emissive: bulbHex[i],
        emissiveIntensity: 1.0,
      });
      const wm = new T.MeshStandardMaterial({
        color: bulbHex[i],
        roughness: 0.22,
        metalness: 0.04,
        emissive: bulbHex[i],
        emissiveIntensity: 0.95,
      });
      mats[tk] = tm;
      mats[wk] = wm;
      treeBulbKeys.push(tk);
      wallBulbKeys.push(wk);
      treeBulbMats.push(tm);
      wallBulbMats.push(wm);
    }

    /* ---------- Shared Prototype Geometries ---------- */
    const protoSphere = new T.SphereGeometry(1, 14, 10);
    const protoSphereHi = new T.SphereGeometry(1, 18, 13);
    const protoCyl = new T.CylinderGeometry(1, 1, 1, 16);
    const protoCap = new T.CylinderGeometry(0.42, 0.48, 0.42, 10);
    const protoTuft = new T.ConeGeometry(1, 1, 8, 1);
    protoTuft.rotateX(pi * 0.5); // tip along +Z
    protoTuft.computeVertexNormals();
    const protoTorus = new T.TorusGeometry(1, 0.34, 8, 14);
    const protoBowLoop = new T.TorusGeometry(1, 0.5, 10, 14);
    const protoBox = new T.BoxGeometry(1, 1, 1);
    const protoRBoxCache = new Map();
    function getRBox(w, h, d, r) {
      const k = w.toFixed(3) + "," + h.toFixed(3) + "," + d.toFixed(3) + "," + r.toFixed(3);
      if (!protoRBoxCache.has(k)) {
        protoRBoxCache.set(k, new T.RoundedBoxGeometry(w, h, d, 2, r));
      }
      return protoRBoxCache.get(k);
    }

    /* ---------- Reusable Miniature Sculpture Helpers ---------- */
    function addBow(batch, matKey, centerKey, x, y, z, rx, ry, rz, s = 1) {
      const mParent = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        new T.Vector3(s, s, s),
      );
      function place(key, geo, lx, ly, lz, lrx, lry, lrz, lsx, lsy, lsz) {
        const ml = new T.Matrix4().compose(
          new T.Vector3(lx, ly, lz),
          new T.Quaternion().setFromEuler(new T.Euler(lrx, lry, lrz)),
          new T.Vector3(lsx, lsy, lsz),
        );
        ml.premultiply(mParent);
        batch.push(key, geo, ml);
      }
      // Center knot
      place(centerKey || matKey, protoSphere, 0, 0, 0.018, 0, 0, 0, 0.04, 0.036, 0.034);
      // Twin plump sculpted velvet loops (no thin hollow ring look)
      place(matKey, protoBowLoop, -0.058, 0.014, 0.004, 0.14, 0.24, 0.24, 0.05, 0.036, 0.042);
      place(matKey, protoBowLoop, 0.058, 0.014, 0.004, 0.14, -0.24, -0.24, 0.05, 0.036, 0.042);
      // Twin ribbon tails
      place(matKey, protoBox, -0.036, -0.068, 0.0, 0.05, 0.0, 0.32, 0.036, 0.122, 0.016);
      place(matKey, protoBox, 0.036, -0.068, 0.0, 0.05, 0.0, -0.32, 0.036, 0.122, 0.016);
    }

    function addGiftBox(batch, x, z, yBase, w, h, d, yaw, wrapKey, ribKey, bowKey, isRound) {
      const rEdge = min(0.018, min(w, h, d) * 0.14);
      const mBox = new T.Matrix4().compose(
        new T.Vector3(x, yBase + h * 0.5, z),
        new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)),
        new T.Vector3(1, 1, 1),
      );
      function put(key, geo, lx, ly, lz, lrx, lry, lrz, lsx, lsy, lsz) {
        const ml = new T.Matrix4().compose(
          new T.Vector3(lx, ly, lz),
          new T.Quaternion().setFromEuler(new T.Euler(lrx, lry, lrz)),
          new T.Vector3(lsx, lsy, lsz),
        );
        ml.premultiply(mBox);
        batch.push(key, geo, ml);
      }
      if (isRound) {
        const rad = w * 0.5;
        const bodyH = h * 0.78;
        const lidH = h * 0.28;
        put(wrapKey, protoCyl, 0, -h * 0.5 + bodyH * 0.5, 0, 0, 0, 0, rad * 0.96, bodyH, rad * 0.96);
        put(wrapKey, protoCyl, 0, h * 0.5 - lidH * 0.5, 0, 0, 0, 0, rad * 1.03, lidH, rad * 1.03);
        put(ribKey, protoCyl, 0, h * 0.5 - lidH * 0.52, 0, 0, 0, 0, rad * 1.045, lidH * 0.28, rad * 1.045);
        put(ribKey, protoBox, 0, h * 0.5 + 0.005, 0, 0, 0, 0, rad * 2.04, 0.012, 0.044);
        put(ribKey, protoBox, 0, h * 0.5 + 0.005, 0, 0, pi * 0.5, 0, rad * 2.04, 0.012, 0.044);
      } else {
        // Main box & slightly proud lid
        const lidH = h * 0.24;
        const bodyH = h - lidH * 0.6;
        put(wrapKey, getRBox(w, bodyH, d, rEdge), 0, -h * 0.5 + bodyH * 0.5, 0, 0, 0, 0, 1, 1, 1);
        put(
          wrapKey,
          getRBox(w + 0.022, lidH, d + 0.022, rEdge),
          0,
          h * 0.5 - lidH * 0.5,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
        );
        // Crossed ribbons wrapping snugly around box + lid
        const rw = max(0.036, min(w, d) * 0.165);
        put(ribKey, protoBox, 0, 0.004, 0, 0, 0, 0, rw, h + 0.008, d + 0.032);
        put(ribKey, protoBox, 0, 0.004, 0, 0, 0, 0, w + 0.032, h + 0.008, rw);
      }
      // Sculpted top bow lying gracefully horizontally on lid
      const bs = clamp(min(w, d) * 3.1, 0.72, 1.25);
      const bowPos = new T.Vector3(0, h * 0.5 + 0.018, 0).applyMatrix4(mBox);
      addBow(batch, bowKey, bowKey, bowPos.x, bowPos.y, bowPos.z, -pi * 0.48, yaw + 0.25, 0, bs);
    }

    function addStocking(batch, x, yTop, z, opts) {
      const {
        bodyKey,
        cuffKey,
        accentKey,
        tilt = 0,
        toeDir = 1, // +1 points toward +Z, -1 toward -Z
        scale = 1,
      } = opts;
      const mBase = new T.Matrix4().compose(
        new T.Vector3(x, yTop, z),
        new T.Quaternion().setFromEuler(new T.Euler(tilt, 0, 0)),
        new T.Vector3(scale, scale, scale),
      );
      function p(key, geo, lx, ly, lz, rx, ry, rz, sx, sy, sz) {
        const ml = new T.Matrix4().compose(
          new T.Vector3(lx, ly, lz),
          new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
          new T.Vector3(sx, sy, sz),
        );
        ml.premultiply(mBase);
        batch.push(key, geo, ml);
      }
      // Antique brass L-hook resting on the furniture top edge (-X toward wood, +X outside)
      p("brass", protoBox, -0.045, 0.012, 0, 0, 0, 0, 0.11, 0.018, 0.044);
      p("brass", protoBox, 0.012, -0.008, 0, 0, 0, 0, 0.018, 0.056, 0.044);
      p("brass", protoSphere, 0.02, -0.028, 0, 0, 0, 0, 0.022, 0.022, 0.022);
      // Hanging ribbon loop
      p(accentKey, protoTorus, 0.028, -0.048, 0, 0, pi * 0.5, 0, 0.036, 0.036, 0.026);
      // Plump knit shaft
      p(bodyKey, protoCyl, 0.034, -0.22, 0, 0, 0, 0, 0.068, 0.27, 0.088);
      // Folded cream-snow cuff collar
      p(cuffKey, getRBox(0.116, 0.092, 0.194, 0.036), 0.034, -0.105, 0, 0, 0, 0, 1, 1, 1);
      // Cuff trim stripe
      p(accentKey, protoBox, 0.034, -0.152, 0, 0, 0, 0, 0.112, 0.018, 0.184);
      // Rounded heel bulge
      p(accentKey, protoSphere, 0.034, -0.345, -toeDir * 0.038, 0, 0, 0, 0.062, 0.072, 0.072);
      // Mid-foot arch
      p(bodyKey, protoCyl, 0.034, -0.365, toeDir * 0.045, pi * 0.5, 0, 0, 0.064, 0.145, 0.074);
      // Plump contrasting toe cap
      p(accentKey, protoSphere, 0.034, -0.358, toeDir * 0.132, 0, 0, 0, 0.066, 0.066, 0.084);
      // Tiny gold jingle bell on cuff corner
      p("goldBall", protoSphere, 0.088, -0.125, toeDir * 0.074, 0, 0, 0, 0.022, 0.022, 0.022);
    }

    /* =====================================================================
     *  HERO ①: CLICKABLE CHRISTMAS TREE GROUP (x=-2.95, y=0, z=1.77)
     * ===================================================================== */
    const tree = new T.Group();
    tree.name = "christmas-tree";
    tree.position.set(-2.95, 0, 1.77);
    world.add(tree);

    const treeBatch = createBatcher(mats);

    // 1. Soft ground AO shadow (slightly above rug y=0.019 so zero z-fighting)
    const treeAO = new T.Mesh(
      new T.PlaneGeometry(2.6, 2.6),
      new T.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    treeAO.rotation.x = -pi / 2;
    treeAO.position.set(0.08, 0.023, 0.04);
    treeAO.renderOrder = 3;
    treeAO.raycast = () => {};
    tree.add(treeAO);

    // 2. Plush domed cream-knit tree skirt (LatheGeometry with proper radial UVs)
    const skirtProfile = [
      new T.Vector2(0.18, 0.068),
      new T.Vector2(0.32, 0.062),
      new T.Vector2(0.54, 0.048),
      new T.Vector2(0.75, 0.036),
      new T.Vector2(0.86, 0.022),
      new T.Vector2(0.88, 0.004),
    ];
    const skirtGeo = new T.LatheGeometry(skirtProfile, 40);
    // Assign clean top-down planar UVs so knit border ring renders symmetrically
    const skPos = skirtGeo.attributes.position;
    const skUv = skirtGeo.attributes.uv;
    for (let i = 0; i < skPos.count; i++) {
      const px = skPos.getX(i);
      const pz = skPos.getZ(i);
      skUv.setXY(i, 0.5 + px / 1.78, 0.5 + pz / 1.78);
    }
    skUv.needsUpdate = true;
    const skirtMesh = new T.Mesh(
      skirtGeo,
      new T.MeshStandardMaterial({
        map: makeKnitSkirtTex(),
        roughness: 0.94,
        metalness: 0.0,
        emissive: "#261c15",
        emissiveIntensity: 0.14,
      }),
    );
    skirtMesh.castShadow = false;
    skirtMesh.receiveShadow = true;
    tree.add(skirtMesh);

    // 3. Turned walnut barrel stand with antique brass hoops + timber trunk
    const tubGeo = new T.CylinderGeometry(0.285, 0.228, 0.34, 24);
    treeBatch.add("walnut", tubGeo, 0, 0.21, 0);
    treeBatch.add("brass", protoTorus, 0, 0.115, 0, pi * 0.5, 0, 0, 0.242, 0.242, 0.055);
    treeBatch.add("brass", protoTorus, 0, 0.295, 0, pi * 0.5, 0, 0, 0.278, 0.278, 0.055);
    const trunkGeo = new T.CylinderGeometry(0.044, 0.102, 2.58, 14);
    treeBatch.add("walnut", trunkGeo, 0, 1.62, 0);

    // Helper: smooth clearance clamp keeping left window sill (world x < -3.486, y in [1.19,1.35])
    // and room left wall (world x >= -3.995) / front edge (world z <= 3.0) totally unclipped.
    function clampTreeRadius(angle, r, y) {
      let rr = r;
      const dx = cos(angle);
      const dz = sin(angle);
      // Left wall clearance (world x >= -3.92 => local x >= -0.97)
      if (dx < -0.02) {
        rr = min(rr, 0.94 / -dx);
      }
      // Front edge clearance (world z <= 2.86 => local z <= 1.09)
      if (dz > 0.02) {
        rr = min(rr, 1.06 / dz);
      }
      // Window sill clearance around y in [1.06, 1.54] (world x >= -3.45 => local x >= -0.50)
      if (dx < -0.05) {
        const sillBell =
          y >= 1.12 && y <= 1.44
            ? 1.0
            : y > 1.02 && y < 1.12
              ? (y - 1.02) / 0.1
              : y > 1.44 && y < 1.56
                ? (1.56 - y) / 0.12
                : 0.0;
        if (sillBell > 0) {
          const maxR = 0.4 / -dx;
          rr = min(rr, rr * (1 - sillBell) + min(rr, maxR) * sillBell);
        }
      }
      return max(0.06, rr);
    }

    // Tier definitions: 7 lush staggered scalloped layers reaching y=3.10
    const tiers = [
      { y0: 0.5, h: 0.6, r: 1.03, lobes: 11, rot: 0.12, tufts: 22 },
      { y0: 0.84, h: 0.56, r: 0.89, lobes: 10, rot: 0.45, tufts: 20 },
      { y0: 1.18, h: 0.52, r: 0.75, lobes: 9, rot: 0.28, tufts: 18 },
      { y0: 1.52, h: 0.5, r: 0.61, lobes: 8, rot: 0.62, tufts: 16 },
      { y0: 1.86, h: 0.46, r: 0.48, lobes: 7, rot: 0.18, tufts: 14 },
      { y0: 2.2, h: 0.45, r: 0.36, lobes: 6, rot: 0.52, tufts: 12 },
      { y0: 2.53, h: 0.43, r: 0.245, lobes: 5, rot: 0.24, tufts: 10 },
    ];

    // Smooth outer foliage envelope query for exact ornament / garland / fairy light seating
    function envelopeRadius(y, angle) {
      let best = 0.08;
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        if (y >= t.y0 - 0.03 && y <= t.y0 + t.h) {
          const v = clamp((y - t.y0) / t.h, 0, 1);
          const bell = pow(1 - v, 0.82);
          const lobe = 1 + 0.11 * sin(angle * t.lobes + t.rot) * (1 - v * 0.65);
          const r = t.r * (0.28 + 0.72 * bell) * lobe;
          best = max(best, r);
        }
      }
      if (y > 2.86 && y <= 3.12) {
        best = max(best, 0.14 * (1 - (y - 2.86) / 0.28));
      }
      return clampTreeRadius(angle, best, y);
    }

    // Build custom scalloped evergreen tier shell (smooth normals BEFORE toNonIndexed!)
    function makeTierGeo(tier, seedIdx) {
      const segA = tier.lobes * 8;
      const segH = 7;
      const pos = [];
      const idx = [];
      const verts = (a, v) => {
        const lobeWave = sin(a * tier.lobes + tier.rot);
        const subWave = sin(a * tier.lobes * 2 - tier.rot * 1.4) * 0.025;
        const flare = 0.14 * pow(1 - v, 1.35) * (0.55 + 0.45 * lobeWave);
        const y =
          tier.y0 +
          v * tier.h -
          (1 - v) * 0.055 * (0.5 + 0.5 * lobeWave) +
          (1 - v) * 0.035 * (lobeWave > 0.4 ? 1 : 0);
        const bell = pow(1 - v, 0.82);
        const baseR = tier.r * (0.14 + 0.86 * bell) * (1 + 0.125 * lobeWave * (1 - v * 0.6) + subWave) + flare * 0.22;
        const rr = clampTreeRadius(a, baseR, y);
        return [cos(a) * rr, y, sin(a) * rr];
      };
      // Outer shell vertices
      for (let ih = 0; ih <= segH; ih++) {
        const v = ih / segH;
        for (let ia = 0; ia <= segA; ia++) {
          const a = (ia / segA) * tau;
          const p = verts(a, v);
          pos.push(p[0], p[1], p[2]);
        }
      }
      const stride = segA + 1;
      for (let ih = 0; ih < segH; ih++) {
        for (let ia = 0; ia < segA; ia++) {
          const a = ih * stride + ia;
          const b = a + 1;
          const c = (ih + 1) * stride + ia;
          const d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      // Recessed dark underside cap so looking slightly up shows full volume
      const centerIdx = pos.length / 3;
      pos.push(0, tier.y0 + 0.09, 0);
      for (let ia = 0; ia < segA; ia++) {
        idx.push(centerIdx, ia, ia + 1);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const nonIdx = g.toNonIndexed();
      g.dispose();
      // Slight subtle color variation by tier shade
      void seedIdx;
      return nonIdx;
    }

    const pineShades = ["pineDark", "pineMid", "pineLight"];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tier = tiers[ti];
      const baseKey = ti % 2 === 0 ? "pineDark" : "pineMid";
      treeBatch.push(baseKey, makeTierGeo(tier, ti));

      // Sculpted radial pine bough tufts giving rich tactile miniature silhouette
      for (let j = 0; j < tier.tufts; j++) {
        const a = (j / tier.tufts) * tau + tier.rot * 0.5 + (rnd() - 0.5) * 0.08;
        const vRow = j % 2 === 0 ? 0.14 : 0.42;
        const ty = tier.y0 + vRow * tier.h + (rnd() - 0.5) * 0.04;
        const rawR =
          tier.r * (0.19 + 0.78 * pow(1 - vRow, 0.84)) * (1 + 0.1 * sin(a * tier.lobes + tier.rot));
        const maxR = clampTreeRadius(a, rawR, ty);
        const tuftLen = min(0.28 + tier.r * 0.15, maxR * 0.72 + 0.09);
        const tuftW = 0.078 + tier.r * 0.068;
        const dx = cos(a);
        const dz = sin(a);
        const dir = new T.Vector3(dx, -0.34 + vRow * 0.24, dz).normalize();
        const shadeKey = pineShades[(ti + j) % 3];
        const rx = dx * (maxR - tuftLen * 0.3);
        const rz = dz * (maxR - tuftLen * 0.3);
        const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
        const mt = new T.Matrix4().compose(
          new T.Vector3(rx, ty, rz),
          quat,
          new T.Vector3(tuftW, tuftW * 0.72, tuftLen),
        );
        treeBatch.push(shadeKey, protoTuft, mt);

        // Delicate cream-snow dusting nestled along outer bough tips
        if ((j + ti) % 2 === 0 && maxR > 0.18) {
          const sx = dx * (maxR - tuftLen * 0.18);
          const sz = dz * (maxR - tuftLen * 0.18);
          treeBatch.add(
            "snow",
            protoSphere,
            sx,
            ty + 0.004 - tuftLen * 0.06,
            sz,
            0.22,
            a,
            0,
            tuftW * 0.68,
            0.014 + rnd() * 0.006,
            tuftLen * 0.34,
          );
        }
      }
    }

    // Lush sculpted peak crown tuft (y = 2.76 .. 3.12)
    treeBatch.add("pineMid", new T.ConeGeometry(0.165, 0.36, 9), 0, 2.94, 0);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * tau + 0.2;
      treeBatch.add(
        pineShades[(k + 1) % 3],
        protoSphere,
        cos(a) * 0.06,
        2.86,
        sin(a) * 0.06,
        0,
        a,
        0,
        0.06,
        0.095,
        0.06,
      );
    }

    // 4. Delicate warm-gold helical beaded garland
    const garlandPts = [];
    const gTurns = 3.25;
    const gSteps = 128;
    for (let i = 0; i <= gSteps; i++) {
      const u = i / gSteps;
      const y = 0.62 + u * 2.16;
      const a = -0.3 + u * gTurns * tau;
      const sag = -0.048 * abs(sin(a * 3.5));
      const r = envelopeRadius(y + sag, a) + 0.036;
      garlandPts.push(new T.Vector3(cos(a) * r, y + sag, sin(a) * r));
    }
    const garlandCurve = new T.CatmullRomCurve3(garlandPts);
    const garlandGeo = new T.TubeGeometry(garlandCurve, 132, 0.012, 6, false);
    treeBatch.push("goldRibbon", garlandGeo);
    for (let i = 0; i < 40; i++) {
      const pt = garlandCurve.getPointAt(i / 39);
      treeBatch.add("brass", protoSphere, pt.x, pt.y, pt.z, 0, 0, 0, 0.02, 0.02, 0.02);
    }

    // 5. Glass baubles (crimson, brushed gold, pearl cream) with brass crown caps
    const ballKeys = ["redBall", "goldBall", "creamBall"];
    const ornamentSpecs = [
      { y: 0.64, n: 10, offset: 0.14, rad: 0.066 },
      { y: 0.98, n: 9, offset: 0.52, rad: 0.062 },
      { y: 1.33, n: 8, offset: 0.25, rad: 0.058 },
      { y: 1.69, n: 7, offset: 0.72, rad: 0.055 },
      { y: 2.04, n: 5, offset: 0.4, rad: 0.051 },
      { y: 2.38, n: 4, offset: 0.85, rad: 0.046 },
      { y: 2.68, n: 2, offset: 0.3, rad: 0.04 },
    ];
    let ballCounter = 0;
    for (let oi = 0; oi < ornamentSpecs.length; oi++) {
      const sp = ornamentSpecs[oi];
      for (let j = 0; j < sp.n; j++) {
        const a = sp.offset + (j / sp.n) * tau + (rnd() - 0.5) * 0.16;
        const y = sp.y + (rnd() - 0.5) * 0.07;
        const rr = envelopeRadius(y, a) + sp.rad * 0.46;
        const bx = cos(a) * rr;
        const bz = sin(a) * rr;
        const key = ballKeys[(ballCounter + (ballCounter % 2 === 0 ? 0 : 1)) % 3];
        treeBatch.add(key, protoSphereHi, bx, y, bz, 0, 0, 0, sp.rad, sp.rad, sp.rad);
        treeBatch.add("brass", protoCap, bx, y + sp.rad * 0.95, bz, 0, 0, 0, sp.rad * 0.85, sp.rad * 0.7, sp.rad * 0.85);
        ballCounter++;
      }
    }

    // 6. Miniature crimson velvet bows perched on hero room-facing boughs
    const treeBows = [
      { y: 0.84, a: 0.45, s: 1.1 },
      { y: 0.86, a: 1.48, s: 1.05 },
      { y: 1.42, a: 0.82, s: 0.96 },
      { y: 1.76, a: -0.22, s: 0.92 },
      { y: 2.08, a: 1.15, s: 0.85 },
      { y: 2.42, a: 0.32, s: 0.78 },
    ];
    for (let i = 0; i < treeBows.length; i++) {
      const bw = treeBows[i];
      const rr = envelopeRadius(bw.y, bw.a) + 0.04;
      addBow(
        treeBatch,
        "redFabric",
        "redDark",
        cos(bw.a) * rr,
        bw.y,
        sin(bw.a) * rr,
        0.16,
        -bw.a + pi * 0.5,
        0,
        bw.s,
      );
    }

    // 7. Diagonal spiral warm fairy light cord + 55 miniature bulbs across 5 track channels
    const treeLightPts = [];
    const lTurns = 4.3;
    const lSamples = 140;
    for (let i = 0; i <= lSamples; i++) {
      const u = i / lSamples;
      const y = 0.54 + u * 2.34;
      const a = 0.55 + u * lTurns * tau;
      const r = envelopeRadius(y, a) + 0.045;
      treeLightPts.push(new T.Vector3(cos(a) * r, y, sin(a) * r));
    }
    const treeLightCurve = new T.CatmullRomCurve3(treeLightPts);
    treeBatch.push("cord", new T.TubeGeometry(treeLightCurve, 148, 0.0085, 5, false));

    const treeBulbData = [];
    const treeBulbCount = 55;
    for (let i = 0; i < treeBulbCount; i++) {
      const u = i / (treeBulbCount - 1);
      const pt = treeLightCurve.getPointAt(u);
      const ch = i % 5;
      const out = new T.Vector3(pt.x, 0, pt.z).normalize();
      const bx = pt.x + out.x * 0.018;
      const by = pt.y + (i % 2 === 0 ? 0.01 : -0.008);
      const bz = pt.z + out.z * 0.018;
      treeBatch.add("brass", protoCyl, pt.x + out.x * 0.006, by, pt.z + out.z * 0.006, 0, 0, 0, 0.013, 0.022, 0.013);
      treeBatch.add(treeBulbKeys[ch], protoSphere, bx, by, bz, 0, 0, 0, 0.03, 0.032, 0.03);
      treeBulbData.push({
        x: bx,
        y: by,
        z: bz,
        ch,
        phase: i * 1.37 + rnd() * 0.8,
        baseScale: 0.165 + (i % 3) * 0.024,
      });
    }

    // 8. Luminous Sculpted 3D Golden Five-Point Star Topper (height peaks at y=3.46)
    treeBatch.add("brass", protoCyl, 0, 3.095, 0, 0, 0, 0, 0.056, 0.11, 0.056);
    treeBatch.add("brass", protoTorus, 0, 3.05, 0, pi * 0.5, 0, 0, 0.068, 0.068, 0.032);
    treeBatch.add("brass", protoTorus, 0, 3.125, 0, pi * 0.5, 0, 0, 0.044, 0.044, 0.028);

    const starShape = new T.Shape();
    const starOuter = 0.175;
    const starInner = 0.074;
    for (let i = 0; i < 10; i++) {
      const a = pi * 0.5 + (i * pi) / 5;
      const r = i % 2 === 0 ? starOuter : starInner;
      const sx = cos(a) * r;
      const sy = sin(a) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    const starGeo = new T.ExtrudeGeometry(starShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    starGeo.center();
    treeBatch.add("starGold", starGeo, 0, 3.285, 0, 0, 0.58, 0, 1, 1, 1);

    const starGlowMat = new T.SpriteMaterial({
      map: starGlowTex,
      color: "#ffea9e",
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.85,
    });
    const starGlowSprite = new T.Sprite(starGlowMat);
    starGlowSprite.position.set(0, 3.285, 0);
    starGlowSprite.scale.set(0.78, 0.78, 1);
    starGlowSprite.renderOrder = 5;
    starGlowSprite.raycast = () => {};
    tree.add(starGlowSprite);

    // 9. Multi-Color Ribboned Gift Boxes Clustered Cleanly Around Tree Base (7 boxes)
    // Placed so bottoms rest at y=0.004 (clean above rug z-fighting), zero overlap, clear of wall/edge.
    addGiftBox(treeBatch, 0.58, 0.54, 0.004, 0.4, 0.27, 0.36, 0.26, "redFabric", "goldRibbon", "goldRibbon", false);
    addGiftBox(treeBatch, 0.88, 0.06, 0.004, 0.34, 0.21, 0.3, -0.32, "creamGift", "redFabric", "redFabric", false);
    addGiftBox(treeBatch, -0.22, 0.79, 0.004, 0.26, 0.36, 0.25, 0.14, "greenGift", "goldRibbon", "redFabric", false);
    // Stacked pair front-right
    addGiftBox(treeBatch, 0.19, 0.83, 0.004, 0.36, 0.165, 0.34, -0.16, "goldRibbon", "redFabric", "redFabric", false);
    addGiftBox(treeBatch, 0.21, 0.82, 0.172, 0.21, 0.185, 0.21, 0.24, "redFabric", "creamGift", "creamGift", false);
    // Cylindrical hatbox tucked on right-rear
    addGiftBox(treeBatch, 0.62, -0.44, 0.004, 0.32, 0.25, 0.32, 0.18, "creamGift", "redFabric", "redFabric", true);
    // Small burgundy gift front-left
    addGiftBox(treeBatch, -0.6, 0.52, 0.004, 0.25, 0.175, 0.27, 0.42, "redDark", "creamGift", "goldRibbon", false);

    // Flush all batched tree geometry into `tree` Group
    treeBatch.flush(tree, (key) => key !== "cord" && !key.startsWith("tb") && key !== "starGold");

    // Volumetric crossed-plane halos for tree bulbs (1 single draw call!)
    const haloGeo = makeHaloGeo();
    const treeHaloMat = new T.MeshBasicMaterial({
      color: "#ffffff",
      map: bulbGlowTex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const treeHalos = new T.InstancedMesh(haloGeo, treeHaloMat, treeBulbData.length);
    treeHalos.frustumCulled = false;
    treeHalos.renderOrder = 4;
    treeHalos.raycast = () => {};
    tree.add(treeHalos);

    /* =====================================================================
     *  HERO ② & ③: WALL GARLANDS + SIDE STOCKINGS & WREATH (non-tree Group)
     * ===================================================================== */
    const decor = new T.Group();
    decor.name = "christmas-decor";
    world.add(decor);

    const decorBatch = createBatcher(mats);
    const wallBulbData = [];

    function addSwag(p0, p1, pineSagY, cordSagY, normalVec, tuftCount, bulbCount) {
      const midP = new T.Vector3((p0.x + p1.x) * 0.5, pineSagY, (p0.z + p1.z) * 0.5);
      const pineCurve = new T.QuadraticBezierCurve3(p0, midP, p1);
      const midC = new T.Vector3(
        (p0.x + p1.x) * 0.5 + normalVec.x * 0.025,
        cordSagY,
        (p0.z + p1.z) * 0.5 + normalVec.z * 0.025,
      );
      const c0 = p0.clone().addScaledVector(normalVec, 0.025);
      const c1 = p1.clone().addScaledVector(normalVec, 0.025);
      const cordCurve = new T.QuadraticBezierCurve3(c0, midC, c1);

      // Core dark-pine rope
      decorBatch.push("pineDark", new T.TubeGeometry(pineCurve, 28, 0.056, 7, false));

      // Layered lush pine tufts + subtle snow flecks + occasional red berries
      for (let i = 0; i <= tuftCount; i++) {
        const u = i / tuftCount;
        const pt = pineCurve.getPointAt(u);
        const tan = pineCurve.getTangentAt(u).normalize();
        const side = new T.Vector3().crossVectors(tan, normalVec).normalize();
        const swell = 0.78 + 0.38 * sin(u * pi);
        for (let k = -1; k <= 1; k += 2) {
          const dir = tan
            .clone()
            .multiplyScalar(0.58)
            .addScaledVector(side, k * 0.56)
            .addScaledVector(normalVec, 0.38 + rnd() * 0.14)
            .normalize();
          const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
          const m = new T.Matrix4().compose(
            new T.Vector3(pt.x + side.x * k * 0.018, pt.y + side.y * k * 0.014, pt.z + side.z * k * 0.018),
            quat,
            new T.Vector3(0.068 * swell, 0.056 * swell, 0.175 * swell),
          );
          decorBatch.push((i + (k > 0 ? 1 : 0)) % 3 === 0 ? "pineLight" : "pineMid", protoTuft, m);
        }
        // Subtle cream-snow dusting along upper edge of swag
        if (i % 3 === 1 && u > 0.12 && u < 0.88) {
          decorBatch.add(
            "snow",
            protoSphere,
            pt.x + normalVec.x * 0.032,
            pt.y + 0.046 * swell,
            pt.z + normalVec.z * 0.032,
            0,
            0,
            0,
            0.042 * swell,
            0.018,
            0.034 * swell,
          );
        }
        // Tiny red holly berries & gold accent beads
        if (i % 4 === 2 && u > 0.1 && u < 0.9) {
          const bp = pt.clone().addScaledVector(normalVec, 0.068);
          decorBatch.add("redBall", protoSphere, bp.x, bp.y + 0.01, bp.z, 0, 0, 0, 0.021, 0.021, 0.021);
          decorBatch.add("redBall", protoSphere, bp.x + tan.x * 0.026, bp.y - 0.018, bp.z + tan.z * 0.026, 0, 0, 0, 0.018, 0.018, 0.018);
          decorBatch.add("goldBall", protoSphere, bp.x - tan.x * 0.022, bp.y - 0.015, bp.z - tan.z * 0.022, 0, 0, 0, 0.019, 0.019, 0.019);
        }
      }

      // Companion light wire + warm hanging bulbs
      decorBatch.push("cord", new T.TubeGeometry(cordCurve, 26, 0.008, 5, false));
      for (let i = 0; i < bulbCount; i++) {
        const u = (i + 0.5) / bulbCount;
        const bp = cordCurve.getPointAt(u);
        const ch = (wallBulbData.length) % 5;
        const px = bp.x + normalVec.x * 0.022;
        const py = bp.y - 0.044;
        const pz = bp.z + normalVec.z * 0.022;
        decorBatch.add("brass", protoCyl, px, bp.y - 0.014, pz, 0, 0, 0, 0.014, 0.026, 0.014);
        decorBatch.add(wallBulbKeys[ch], protoSphere, px, py, pz, 0, 0, 0, 0.032, 0.038, 0.032);
        wallBulbData.push({
          x: px,
          y: py,
          z: pz,
          ch,
          order: wallBulbData.length,
          phase: wallBulbData.length * 0.91 + rnd() * 0.5,
          baseScale: 0.21 + (i % 2) * 0.03,
        });
      }
    }

    // Back wall anchors (z = -2.905, wall inner face -2.995, top trim bottom 4.775)
    // Strictly clear of clock (y<=4.305), cork cards (y<=3.80), poster (y<=4.510), bookshelf plant (y<=4.42 at z=-2.53).
    const backN = new T.Vector3(0, 0, 1);
    const backAnchors = [
      new T.Vector3(-3.82, 4.66, -2.905),
      new T.Vector3(-2.36, 4.66, -2.905),
      new T.Vector3(-0.56, 4.68, -2.905),
      new T.Vector3(1.22, 4.68, -2.905),
      new T.Vector3(2.58, 4.67, -2.905),
      new T.Vector3(3.84, 4.66, -2.905),
    ];
    const backSwagConfigs = [
      { pineY: 4.46, cordY: 4.39, tufts: 11, bulbs: 5 }, // above clock
      { pineY: 4.24, cordY: 4.14, tufts: 14, bulbs: 6 }, // graceful deep dip above postcards
      { pineY: 4.62, cordY: 4.58, tufts: 14, bulbs: 6 }, // high tight swag safely ABOVE poster top (4.51)
      { pineY: 4.50, cordY: 4.44, tufts: 11, bulbs: 5 }, // high behind bookshelf plant
      { pineY: 4.34, cordY: 4.26, tufts: 10, bulbs: 4 }, // above bookshelf right books
    ];
    for (let i = 0; i < backSwagConfigs.length; i++) {
      const cfg = backSwagConfigs[i];
      addSwag(backAnchors[i], backAnchors[i + 1], cfg.pineY, cfg.cordY, backN, cfg.tufts, cfg.bulbs);
    }
    for (let i = 0; i < backAnchors.length; i++) {
      const ap = backAnchors[i];
      decorBatch.add("brass", protoSphere, ap.x, ap.y, ap.z + 0.03, 0, 0, 0, 0.028, 0.028, 0.028);
      addBow(decorBatch, "redFabric", "redDark", ap.x, ap.y - 0.02, ap.z + 0.075, 0.08, 0, 0, 1.02);
    }

    // Left wall swags draped neatly along front face of the protruding window cornice
    // (window cornice front edge x = -3.636, y = 4.532..4.692, z in [-2.745, +2.795]).
    const leftN = new T.Vector3(1, 0, 0);
    const leftAnchors = [
      new T.Vector3(-3.595, 4.66, -2.74),
      new T.Vector3(-3.595, 4.66, -0.9),
      new T.Vector3(-3.595, 4.66, 0.94),
      new T.Vector3(-3.595, 4.66, 2.78),
    ];
    // Corner connector linking back wall and left cornice
    addSwag(
      backAnchors[0],
      leftAnchors[0],
      4.59,
      4.55,
      new T.Vector3(0.7, 0, 0.7).normalize(),
      4,
      1,
    );
    for (let i = 0; i < leftAnchors.length - 1; i++) {
      addSwag(leftAnchors[i], leftAnchors[i + 1], 4.46, 4.37, leftN, 14, 6);
    }
    for (let i = 0; i < leftAnchors.length; i++) {
      const ap = leftAnchors[i];
      decorBatch.add("brass", protoSphere, ap.x + 0.03, ap.y, ap.z, 0, 0, 0, 0.028, 0.028, 0.028);
      addBow(decorBatch, "redFabric", "redDark", ap.x + 0.075, ap.y - 0.02, ap.z, 0.08, pi * 0.5, 0, 1.02);
    }

    /* ---------- Hero ③: Vinyl Credenza & Bookshelf Side Stockings + Mini Wreath ---------- */
    // Vinyl credenza right side (x = 3.80, top face y = 1.06, z in [0.45, 1.92])
    addStocking(decorBatch, 3.808, 1.062, 0.92, {
      bodyKey: "redFabric",
      cuffKey: "snow",
      accentKey: "goldRibbon",
      tilt: 0.055,
      toeDir: 1,
      scale: 0.96,
    });
    addStocking(decorBatch, 3.808, 1.062, 1.44, {
      bodyKey: "greenGift",
      cuffKey: "snow",
      accentKey: "redFabric",
      tilt: -0.05,
      toeDir: 1,
      scale: 0.94,
    });
    // Tiny holly & evergreen trim along credenza right rim between hooks
    for (let i = 0; i < 6; i++) {
      const sz = 0.78 + i * 0.16;
      const dir = new T.Vector3(0.45, 0.15, i % 2 === 0 ? 0.88 : -0.88).normalize();
      const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
      const m = new T.Matrix4().compose(
        new T.Vector3(3.812, 1.064, sz),
        quat,
        new T.Vector3(0.032, 0.028, 0.095),
      );
      decorBatch.push(i % 2 === 0 ? "pineMid" : "pineLight", protoTuft, m);
    }
    decorBatch.add("redBall", protoSphere, 3.835, 1.065, 1.18, 0, 0, 0, 0.022, 0.022, 0.022);
    decorBatch.add("redBall", protoSphere, 3.832, 1.049, 1.215, 0, 0, 0, 0.018, 0.018, 0.018);

    // Bookshelf right side (outer side face x = 3.79, shelf top y = 2.744, z in [-2.91, -2.12])
    addStocking(decorBatch, 3.808, 2.744, -2.66, {
      bodyKey: "redFabric",
      cuffKey: "snow",
      accentKey: "goldRibbon",
      tilt: 0.04,
      toeDir: 1,
      scale: 0.92,
    });
    addStocking(decorBatch, 3.808, 2.744, -2.32, {
      bodyKey: "creamGift",
      cuffKey: "redFabric",
      accentKey: "greenGift",
      tilt: -0.04,
      toeDir: 1,
      scale: 0.9,
    });

    // Miniature evergreen wreath centered on upper bookshelf right panel (x=3.81, y=3.13, z=-2.50)
    const wx = 3.815;
    const wy = 3.13;
    const wz = -2.5;
    const wr = 0.175;
    decorBatch.add("pineDark", protoTorus, wx, wy, wz, 0, pi * 0.5, 0, wr, wr, 0.095);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * tau;
      const py = wy + sin(a) * wr;
      const pz = wz + cos(a) * wr;
      const dir = new T.Vector3(0.4, cos(a), -sin(a)).normalize();
      const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
      const m = new T.Matrix4().compose(
        new T.Vector3(wx + 0.018, py, pz),
        quat,
        new T.Vector3(0.036, 0.03, 0.095),
      );
      decorBatch.push(i % 2 === 0 ? "pineMid" : "pineLight", protoTuft, m);
      if (i % 4 === 0) {
        decorBatch.add("redBall", protoSphere, wx + 0.048, py, pz, 0, 0, 0, 0.019, 0.019, 0.019);
      } else if (i % 4 === 2) {
        decorBatch.add("goldBall", protoSphere, wx + 0.045, py, pz, 0, 0, 0, 0.016, 0.016, 0.016);
      }
    }
    addBow(decorBatch, "redFabric", "redDark", wx + 0.056, wy - wr - 0.012, wz, 0.06, pi * 0.5, 0, 0.78);

    // Flush all non-tree Christmas decor into `decor` Group
    decorBatch.flush(decor, (key) => key !== "cord" && !key.startsWith("wb"));

    // Volumetric crossed-plane halos for wall garland bulbs (1 single draw call!)
    const wallHaloMat = new T.MeshBasicMaterial({
      color: "#ffffff",
      map: bulbGlowTex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const wallHalos = new T.InstancedMesh(haloGeo, wallHaloMat, wallBulbData.length);
    wallHalos.frustumCulled = false;
    wallHalos.renderOrder = 4;
    wallHalos.raycast = () => {};
    decor.add(wallHalos);

    /* ---------- Reactive Tick Animation ---------- */
    const haloDummy = new T.Object3D();
    const haloColor = new T.Color();
    const colorActive = new T.Color("#ffbe5c");
    const colorHot = new T.Color("#ffe5a3");
    const colorDim = new T.Color("#6e3d14");

    function updateHalo(inst, idx, b, scale, bright) {
      haloDummy.position.set(b.x, b.y, b.z);
      haloDummy.rotation.set(0, 0, 0);
      haloDummy.scale.set(scale, scale, scale);
      haloDummy.updateMatrix();
      inst.setMatrixAt(idx, haloDummy.matrix);
      if (bright > 0.56) haloColor.copy(colorActive).lerp(colorHot, clamp((bright - 0.56) * 2.1, 0, 1));
      else haloColor.copy(colorDim).lerp(colorActive, clamp(bright / 0.56, 0, 1));
      haloColor.multiplyScalar(bright);
      inst.setColorAt(idx, haloColor);
    }

    function tick(t, state) {
      const time = Number.isFinite(t) ? t : 0;
      const st = state || {};
      const tracks =
        Array.isArray(st.tracks) && st.tracks.length === 5
          ? st.tracks.map(Boolean)
          : [true, true, true, false, false];
      const playing = Boolean(st.playing);
      const still = Boolean(st.still);
      const beat = Number.isFinite(st.beat) ? ((st.beat % 1) + 1) % 1 : 0;

      let activeCount = 0;
      for (let i = 0; i < 5; i++) if (tracks[i]) activeCount++;
      const energy = activeCount / 5;
      const beatHit = !still && playing && activeCount > 0 ? pow(1 - beat, 2.8) : 0;

      // Subtle overall warmth uplift on pine, snow & baubles as more tracks play
      const pineWarm = 0.2 + energy * 0.28 + beatHit * 0.1 * energy;
      mats.pineDark.emissiveIntensity = pineWarm * 0.88;
      mats.pineMid.emissiveIntensity = pineWarm * 0.96;
      mats.pineLight.emissiveIntensity = pineWarm;
      mats.snow.emissiveIntensity = 0.18 + energy * 0.18 + beatHit * 0.06;
      mats.goldBall.emissiveIntensity = 0.22 + energy * 0.36 + beatHit * 0.22;
      mats.redBall.emissiveIntensity = 0.2 + energy * 0.28 + beatHit * 0.16;

      // 5 track-linked bulb material channels
      for (let ch = 0; ch < 5; ch++) {
        const on = tracks[ch];
        const wave = !still && playing ? 0.5 + 0.5 * sin(time * (2.6 + ch * 0.45) + ch * 1.4) : 0.55;
        const treeEm = on
          ? 0.85 + energy * 0.55 + wave * (playing && !still ? 0.3 : 0.0) + beatHit * 0.46
          : 0.22 + energy * 0.06;
        const wallEm = on
          ? 0.8 + energy * 0.5 + wave * (playing && !still ? 0.28 : 0.0) + beatHit * 0.38
          : 0.2 + energy * 0.06;
        treeBulbMats[ch].emissiveIntensity = treeEm;
        wallBulbMats[ch].emissiveIntensity = wallEm;
      }

      // Per-bulb volumetric additive halos on tree (warm, jewel-like, zero blowout)
      for (let i = 0; i < treeBulbData.length; i++) {
        const b = treeBulbData[i];
        const on = tracks[b.ch];
        const tw = !still ? 0.5 + 0.5 * sin(time * (playing ? 3.8 : 1.7) + b.phase) : 0.6;
        const bright = on
          ? (0.28 + energy * 0.3) * (0.76 + tw * 0.32) + beatHit * (0.14 + energy * 0.14)
          : 0.06 + energy * 0.03;
        const sc = b.baseScale * (on ? 0.9 + energy * 0.32 + tw * 0.14 + beatHit * 0.24 : 0.52);
        updateHalo(treeHalos, i, b, sc, bright);
      }
      treeHalos.instanceMatrix.needsUpdate = true;
      if (treeHalos.instanceColor) treeHalos.instanceColor.needsUpdate = true;

      // Per-bulb volumetric additive halos on wall garlands (gentle travelling chase when playing)
      for (let i = 0; i < wallBulbData.length; i++) {
        const b = wallBulbData[i];
        const on = tracks[b.ch];
        const chase =
          !still && playing
            ? 0.5 + 0.5 * sin(time * 2.4 - b.order * 0.52)
            : !still
              ? 0.5 + 0.5 * sin(time * 1.15 + b.phase)
              : 0.6;
        const bright = on
          ? (0.25 + energy * 0.28) * (0.72 + chase * 0.38) + beatHit * (0.12 + energy * 0.12)
          : 0.06 + energy * 0.03;
        const sc = b.baseScale * (on ? 0.88 + energy * 0.28 + chase * 0.15 + beatHit * 0.2 : 0.52);
        updateHalo(wallHalos, i, b, sc, bright);
      }
      wallHalos.instanceMatrix.needsUpdate = true;
      if (wallHalos.instanceColor) wallHalos.instanceColor.needsUpdate = true;

      // Golden star topper luminance & delicate radiant halo (keeps crisp 5-point silhouette)
      const starPulse = !still ? 0.5 + 0.5 * sin(time * (playing ? 3.2 : 1.4)) : 0.6;
      mats.starGold.emissiveIntensity = 0.68 + energy * 0.62 + starPulse * 0.18 + beatHit * 0.42;
      starGlowMat.opacity = clamp(0.32 + energy * 0.28 + starPulse * 0.08 + beatHit * 0.18, 0, 1);
      const starScale = 0.52 + energy * 0.24 + starPulse * 0.06 + beatHit * 0.16;
      starGlowSprite.scale.set(starScale, starScale, 1);
    }

    // Populate frame 0 cleanly so static renders and shadow maps start complete
    tick(0, { tracks: [true, true, true, false, false], beat: 0, playing: false, still: true });

    return { tree, tick };
  };
})();
