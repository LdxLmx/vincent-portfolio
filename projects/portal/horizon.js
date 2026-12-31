/* PORTAL — Surreal Blue-Hour Twilight Lake Horizon
 * Classic script exposing window.makeHorizon(canvas) -> { resize(w, h, dpr), draw(t, pan), destroy() }.
 * Horizon fixed at 0.59 * height (bottom 41% calm dark mirror lake).
 * Primary WebGL2/WebGL1 single-triangle shader + cached layered Canvas 2D fallback.
 * Zero network, zero external assets, zero rAF, zero DOM event listeners.
 */
(function () {
  "use strict";

  const { sin, cos, max, min, pow, abs, exp, floor } = Math;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ---------- Deterministic 1D Noise & Mountain Ridge Profiles (Shared for 2D Fallback) ---------- */
  function ridgeNoise(x, seed) {
    return (
      sin(x * 1.15 + seed * 1.7) * 0.44 +
      sin(x * 2.47 + seed * 3.1 + 1.2) * 0.28 +
      sin(x * 5.23 + seed * 0.9 + 2.4) * 0.16 +
      sin(x * 10.7 + seed * 4.3 + 0.6) * 0.08 +
      sin(x * 21.3 + seed * 2.1) * 0.04
    );
  }

  function mountainHeightJS(lx, layer) {
    // Open tranquil central bay (|lx| < 0.21 low), taller poetic shoulders flanking left & right
    const valley = smoothstep(0.11, 0.56, abs(lx));
    const outer = smoothstep(0.28, 0.72, abs(lx));
    if (layer === 0) {
      // Far atmospheric slate-violet range
      const n = 0.5 + 0.5 * ridgeNoise(lx * 3.4, 1.4);
      return (0.012 + 0.125 * valley + 0.07 * outer) * (0.62 + 0.52 * n);
    }
    if (layer === 1) {
      // Mid-far steel-blue ridge + tiny distant bay island
      const n = 0.5 + 0.5 * ridgeNoise(lx * 4.6, 5.2);
      const isle = 0.028 * exp(-pow((lx - 0.115) / 0.055, 2));
      return (0.008 + 0.105 * smoothstep(0.16, 0.58, abs(lx)) + 0.065 * outer) * (0.55 + 0.58 * n) + isle;
    }
    if (layer === 2) {
      // Mid-near fjord shoulders with low misted feet
      const n = 0.5 + 0.5 * ridgeNoise(lx * 5.4, 9.8);
      return (0.0 + 0.145 * smoothstep(0.22, 0.64, abs(lx))) * (0.6 + 0.5 * n);
    }
    // Near dark framing headlands along extreme left & right
    const n = 0.5 + 0.5 * ridgeNoise(lx * 4.1, 14.3);
    const lPeak = 0.18 * smoothstep(0.32, 0.72, -lx);
    const rPeak = 0.155 * smoothstep(0.34, 0.74, lx);
    return (lPeak + rPeak) * (0.68 + 0.44 * n);
  }

  /* ---------- WebGL Fullscreen Fragment Shader Renderer ---------- */
  function createWebGLHorizon(canvas) {
    const opts = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
    };
    let gl = null;
    let isGL2 = false;
    try {
      gl = canvas.getContext("webgl2", opts);
      if (gl) isGL2 = true;
    } catch (_) {}
    if (!gl) {
      try {
        gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
      } catch (_) {}
    }
    if (!gl) return null;

    const header = isGL2 ? "#version 300 es\n" : "";
    const vertSrc = `${header}
      ${isGL2 ? "in" : "attribute"} vec2 aPos;
      ${isGL2 ? "out" : "varying"} vec2 vUV;
      void main() {
        vUV = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `${header}
      precision highp float;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uPan;
      ${isGL2 ? "in" : "varying"} vec2 vUV;
      ${isGL2 ? "out vec4 fragColor;" : ""}

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
          mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.03 + vec2(11.3, 4.7);
          a *= 0.5;
        }
        return v;
      }

      float ridgeWave(float x, float seed) {
        return
          sin(x * 1.15 + seed * 1.7) * 0.44 +
          sin(x * 2.47 + seed * 3.1 + 1.2) * 0.28 +
          sin(x * 5.23 + seed * 0.9 + 2.4) * 0.16 +
          sin(x * 10.7 + seed * 4.3 + 0.6) * 0.08 +
          sin(x * 21.3 + seed * 2.1) * 0.04;
      }

      float mtnFar(float lx) {
        float valley = smoothstep(0.11, 0.56, abs(lx));
        float outer = smoothstep(0.28, 0.72, abs(lx));
        float n = 0.5 + 0.5 * ridgeWave(lx * 3.4, 1.4);
        return (0.012 + 0.125 * valley + 0.07 * outer) * (0.62 + 0.52 * n);
      }
      float mtnMid(float lx) {
        float outer = smoothstep(0.28, 0.72, abs(lx));
        float n = 0.5 + 0.5 * ridgeWave(lx * 4.6, 5.2);
        float isle = 0.028 * exp(-pow((lx - 0.115) / 0.055, 2.0));
        return (0.008 + 0.105 * smoothstep(0.16, 0.58, abs(lx)) + 0.065 * outer) * (0.55 + 0.58 * n) + isle;
      }
      float mtnNear(float lx) {
        float n = 0.5 + 0.5 * ridgeWave(lx * 5.4, 9.8);
        return (0.145 * smoothstep(0.22, 0.64, abs(lx))) * (0.60 + 0.50 * n);
      }
      float mtnEdge(float lx) {
        float n = 0.5 + 0.5 * ridgeWave(lx * 4.1, 14.3);
        float lPeak = 0.18 * smoothstep(0.32, 0.72, -lx);
        float rPeak = 0.155 * smoothstep(0.34, 0.74, lx);
        return (lPeak + rPeak) * (0.68 + 0.44 * n);
      }

      // Pinpoint star layer
      float starLayer(vec2 p, float density, float t, float seed) {
        vec2 id = floor(p);
        vec2 f = fract(p) - 0.5;
        float h = hash12(id + seed);
        if (h < density) return 0.0;
        vec2 off = vec2(hash12(id + seed + 17.1), hash12(id + seed + 41.3)) - 0.5;
        float d = length(f - off * 0.62);
        float mag = smoothstep(density, 1.0, h);
        float tw = 0.68 + 0.32 * sin(t * (1.2 + fract(h * 31.7) * 2.4) + h * 62.8);
        return smoothstep(0.08 + mag * 0.08, 0.0, d) * (0.28 + 0.72 * mag) * tw;
      }

      // Delicate occasional shooting star gliding across upper sky
      float meteorStreak(vec2 uv, float t) {
        float period = 7.4;
        float idx = floor(t / period);
        float lt = mod(t, period);
        float startT = 0.18 + 0.25 * fract(idx * 0.37);
        float dur = 0.92;
        float u = (lt - startT) / dur;
        if (u < 0.0 || u > 1.0) return 0.0;

        float pick = fract(sin(idx * 127.1) * 43758.5453);
        vec2 p0 = vec2(mix(0.18, 0.68, pick), mix(0.09, 0.23, fract(pick * 3.7)));
        vec2 dir = normalize(vec2(pick > 0.5 ? -0.92 : 0.92, 0.36));
        vec2 head = p0 + dir * (u * 0.26);
        vec2 pa = uv - head;
        // Correct aspect so streak angle looks crisp on desktop and mobile
        float asp = uRes.x / max(1.0, uRes.y);
        pa.x *= asp;
        vec2 dA = normalize(vec2(dir.x * asp, dir.y));
        float proj = dot(pa, -dA);
        float perp = abs(pa.x * dA.y - pa.y * dA.x);
        float tailLen = 0.115 * sin(u * 3.14159);
        float line = smoothstep(0.0022, 0.0002, perp) * smoothstep(tailLen, 0.0, proj) * smoothstep(-0.002, 0.002, proj);
        float tip = smoothstep(0.0055, 0.0006, length(pa));
        float env = smoothstep(0.0, 0.18, u) * smoothstep(1.0, 0.68, u);
        return (line * 0.72 + tip * 0.95) * env;
      }

      // Unified sky + mountain scene evaluation (used for both sky AND mirror lake reflection)
      vec3 evalScene(float lx, float sy, vec2 rawUV, float t, float pan, float isRefl) {
        // 1. Deep nocturnal blue-hour gradient -> misty violet -> thin apricot afterglow at horizon
        vec3 cZenith  = vec3(0.011, 0.019, 0.048); // deeply dark top 1/3
        vec3 cUpper   = vec3(0.028, 0.046, 0.108);
        vec3 cCobalt  = vec3(0.088, 0.128, 0.235);
        vec3 cViolet  = vec3(0.228, 0.184, 0.295);
        vec3 cApricot = vec3(0.840, 0.495, 0.310);
        vec3 cGold    = vec3(0.955, 0.685, 0.440);

        vec3 sky = mix(cViolet, cCobalt, smoothstep(0.06, 0.30, sy));
        sky = mix(sky, cUpper, smoothstep(0.28, 0.62, sy));
        sky = mix(sky, cZenith, smoothstep(0.56, 0.96, sy));

        // Subtle misty central apricot-orange sunset afterglow ribbon hugging horizon
        float bayGlow = 0.56 + 0.44 * exp(-lx * lx * 4.4);
        float lowBand = exp(-pow(sy / 0.082, 1.35)) * bayGlow;
        float razorLine = exp(-pow(sy / 0.026, 1.6)) * bayGlow;
        sky = mix(sky, cApricot, clamp(lowBand * 0.78, 0.0, 0.85));
        sky += cGold * (razorLine * 0.34);

        // Soft stretched twilight cirrus wisps (faintly backlit near horizon, dark up top)
        float cloudCoordY = pow(max(0.001, sy), 0.72) * 3.8;
        vec2 cloudUV = vec2((lx + pan * 0.012) * 3.1 + t * 0.0045, cloudCoordY * 1.45);
        float c1 = fbm(cloudUV);
        float c2 = fbm(cloudUV * vec2(1.9, 1.2) - vec2(t * 0.003, 0.0));
        float cloudMask = smoothstep(0.46, 0.78, c1 * 0.65 + c2 * 0.35);
        float cloudAlt = smoothstep(0.02, 0.12, sy) * (1.0 - smoothstep(0.32, 0.68, sy));
        vec3 cloudCol = mix(vec3(0.11, 0.12, 0.22), vec3(0.76, 0.45, 0.36), exp(-sy * 7.2) * bayGlow);
        sky = mix(sky, cloudCol, cloudMask * cloudAlt * (isRefl > 0.5 ? 0.24 : 0.32));

        // Fine twinkling stars & occasional shooting star (upper & mid sky only)
        if (isRefl < 0.5) {
          float starAlt = smoothstep(0.18, 0.58, sy);
          float asp = uRes.x / max(1.0, uRes.y);
          vec2 sUV = vec2((rawUV.x - 0.5 + pan * 0.008) * asp, sy);
          float s1 = starLayer(sUV * 44.0, 0.968, t, 2.3);
          float s2 = starLayer(sUV * 86.0, 0.976, t * 1.2, 11.7);
          vec3 starCol = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.94, 0.84), hash12(floor(sUV * 44.0)));
          sky += starCol * (s1 * 0.78 + s2 * 0.42) * starAlt;

          // Subtle shooting star in upper third
          float met = meteorStreak(vec2(rawUV.x + pan * 0.006, rawUV.y), t);
          sky += vec3(0.88, 0.93, 1.0) * met * smoothstep(0.55, 0.76, 1.0 - rawUV.y) * 0.68;
        }

        // 2. Four overlapping cool slate-blue mountain & island silhouettes + base mist
        float aa = isRefl > 0.5 ? 0.0065 : 0.0022;
        float h0 = mtnFar(lx + pan * 0.018);
        float h1 = mtnMid(lx + pan * 0.032);
        float h2 = mtnNear(lx + pan * 0.050);
        float h3 = mtnEdge(lx + pan * 0.072);

        // Far misty ridge
        float m0 = 1.0 - smoothstep(h0 - aa, h0 + aa, sy);
        vec3 col0 = mix(vec3(0.19, 0.19, 0.30), vec3(0.13, 0.16, 0.27), smoothstep(0.0, 0.18, sy));
        sky = mix(sky, col0, m0 * 0.88);

        // Mid-far steel-blue ridge & tiny distant island
        float m1 = 1.0 - smoothstep(h1 - aa, h1 + aa, sy);
        vec3 col1 = mix(vec3(0.12, 0.15, 0.25), vec3(0.085, 0.12, 0.215), smoothstep(0.0, 0.16, sy));
        sky = mix(sky, col1, m1 * 0.94);

        // Delicate blue-violet shoreline mist veil between mid and near mountains
        float mistBand = exp(-pow(sy / 0.052, 1.45));
        float mistTex = 0.75 + 0.25 * vnoise(vec2(lx * 6.5 + t * 0.012 + pan * 0.04, sy * 18.0));
        vec3 mistCol = mix(vec3(0.24, 0.25, 0.39), vec3(0.62, 0.43, 0.38), exp(-lx * lx * 5.0) * 0.55);
        sky = mix(sky, mistCol, mistBand * mistTex * 0.36);

        // Mid-near fjord shoulders
        float m2 = 1.0 - smoothstep(h2 - aa, h2 + aa, sy);
        vec3 col2 = mix(vec3(0.068, 0.095, 0.175), vec3(0.044, 0.068, 0.135), smoothstep(0.0, 0.18, sy));
        sky = mix(sky, col2, m2);

        // Near framing headlands (dark velvety indigo-black)
        float m3 = 1.0 - smoothstep(h3 - aa, h3 + aa, sy);
        vec3 col3 = mix(vec3(0.032, 0.046, 0.096), vec3(0.018, 0.028, 0.068), smoothstep(0.0, 0.20, sy));
        sky = mix(sky, col3, m3);

        // Soft shoreline whisper mist right where land kisses the water
        float shoreMist = exp(-pow(sy / 0.02, 1.5)) * (0.45 + 0.55 * m0);
        sky = mix(sky, mistCol, shoreMist * 0.22);

        return sky;
      }

      void main() {
        vec2 topUV = vec2(vUV.x, 1.0 - vUV.y); // yTop: 0 = top, 1 = bottom
        float horizon = 0.59;
        float aspect = uRes.x / max(1.0, uRes.y);
        float spread = mix(0.66, 1.04, clamp(aspect / 1.55, 0.0, 1.0));
        float lx = (topUV.x - 0.5) * spread;

        vec3 col;
        if (topUV.y < horizon) {
          float sy = clamp((horizon - topUV.y) / horizon, 0.0, 1.0);
          col = evalScene(lx, sy, topUV, uTime, uPan, 0.0);
        } else {
          // Bottom 41%: calm low-contrast mirror lake reflecting mountains & twilight glow
          float wy = clamp((topUV.y - horizon) / (1.0 - horizon), 0.0, 1.0);
          float zPersp = 1.0 / (wy + 0.048);

          // Ultra-fine silky horizontal perspective ripples (zero blotchy patches)
          vec2 rpA = vec2(lx * 11.0 + uTime * 0.06 + uPan * 0.9, zPersp * 9.5 - uTime * 0.22);
          vec2 rpB = vec2(lx * 26.0 - uTime * 0.05, zPersp * 24.0 - uTime * 0.34);
          vec2 rpC = vec2(lx * 52.0 + uTime * 0.03, zPersp * 48.0 - uTime * 0.48);
          float r1 = vnoise(rpA) - 0.5;
          float r2 = vnoise(rpB) - 0.5;
          float r3 = vnoise(rpC) - 0.5;
          float rWave = sin(zPersp * 22.0 - uTime * 1.05 + lx * 3.8) * 0.28 + sin(zPersp * 41.0 + uTime * 0.7 - lx * 7.2) * 0.16;
          float fineFade = smoothstep(0.0, 0.14, wy);
          float dispX = (r1 * 0.0055 + r2 * 0.0032 + r3 * 0.0018) * fineFade;
          float dispY = (r1 * 0.012 + r2 * 0.0065 + rWave * 0.005) * fineFade;

          float reflSy = clamp(wy * ((1.0 - horizon) / horizon) + dispY, 0.0, 1.0);
          vec3 refl = evalScene(lx + dispX, reflSy, topUV, uTime, uPan, 1.0);

          // Low-contrast dark lake absorption (ideal calm stage for 5 arched portals at 0.65..0.72h)
          vec3 deepWater = vec3(0.010, 0.018, 0.042);
          float reflWeight = mix(0.60, 0.14, pow(wy, 0.72));
          col = mix(deepWater, refl, reflWeight);

          // Delicate hair-thin horizontal twilight shimmer threads across central open water
          float glintBand = exp(-lx * lx * 5.8) * smoothstep(0.0, 0.06, wy) * (1.0 - smoothstep(0.24, 0.78, wy));
          float ridge = r2 * 0.55 + r3 * 0.5 + rWave * 0.42;
          float glintSpark = smoothstep(0.22, 0.52, ridge);
          col += vec3(0.76, 0.49, 0.38) * (glintBand * glintSpark * 0.16);
          // Secondary whisper-fine cool steel-blue ripple sheen
          float coolGlint = smoothstep(0.18, 0.46, -ridge) * smoothstep(0.0, 0.12, wy) * (1.0 - smoothstep(0.35, 0.85, wy));
          col += vec3(0.16, 0.22, 0.36) * (coolGlint * 0.08);

          // Fine crisp shoreline mirror mist right at 0.59h seam
          float seam = exp(-pow(wy / 0.028, 1.4));
          col = mix(col, vec3(0.18, 0.19, 0.29), seam * 0.22);

          // Deep velvety darkening across bottom 15% (0.85..1.00h)
          float botDark = smoothstep(0.58, 0.98, wy);
          col *= mix(1.0, 0.20, botDark);
        }

        // Subtle atmospheric edge framing keeping top 1/3 quiet & dark
        float vigX = smoothstep(0.42, 0.98, abs(topUV.x - 0.5) * 2.0);
        float topQuiet = smoothstep(0.36, 0.0, topUV.y);
        col *= mix(1.0, 0.76, vigX * 0.48);
        col *= mix(1.0, 0.72, topQuiet * 0.45);

        // Micro anti-banding dither (±1.0 / 255)
        float dither = (hash12(gl_FragCoord.xy + fract(uTime) * 11.7) - 0.5) / 255.0;
        vec3 finalCol = clamp(col + dither, 0.0, 1.0);
        ${isGL2 ? "fragColor" : "gl_FragColor"} = vec4(finalCol, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error("Horizon shader error: " + log);
      }
      return sh;
    }

    let program, vs, fs;
    try {
      vs = compile(gl.VERTEX_SHADER, vertSrc);
      fs = compile(gl.FRAGMENT_SHADER, fragSrc);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("Horizon link error: " + gl.getProgramInfoLog(program));
      }
    } catch (e) {
      console.warn("WebGL horizon unavailable, falling back to Canvas 2D:", e);
      return null;
    }

    // Fullscreen single triangle (zero seams, fastest GPU rasterization)
    const tri = new Float32Array([-1, -1, 3, -1, -1, 3]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, tri, gl.STATIC_DRAW);

    gl.useProgram(program);
    const locPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uPan = gl.getUniformLocation(program, "uPan");

    let destroyed = false;

    function resize(w, h, dpr) {
      if (destroyed) return;
      const cw = max(1, Math.round(Number(w) || 640));
      const ch = max(1, Math.round(Number(h) || 360));
      const r = clamp(Number(dpr) || 1, 1, 2);
      const maxDim = 2048;
      let pw = Math.round(cw * r);
      let ph = Math.round(ch * r);
      const big = max(pw, ph);
      if (big > maxDim) {
        const s = maxDim / big;
        pw = Math.round(pw * s);
        ph = Math.round(ph * s);
      }
      canvas.style.width = cw + "px";
      canvas.style.height = ch + "px";
      canvas.width = max(1, pw);
      canvas.height = max(1, ph);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function draw(t, pan) {
      if (destroyed) return;
      const time = Number.isFinite(t) ? t : 0;
      const p = clamp(Number.isFinite(pan) ? pan : 0, -1, 1);
      gl.useProgram(program);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uPan, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      gl.deleteBuffer(vbo);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    }

    return { resize, draw, destroy };
  }

  /* ---------- Cached Layered Canvas 2D Fallback Renderer ---------- */
  function createFallback2DHorizon(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    let W = 640, H = 360;
    let skyCache = null;
    const layerCaches = [];
    const stars = [];
    for (let i = 0; i < 88; i++) {
      stars.push({
        x: ((i * 73.17) % 1000) / 1000,
        y: ((i * 191.3) % 410) / 1000 + 0.02,
        r: 0.55 + (i % 4) * 0.28,
        ph: i * 1.9,
        sp: 0.9 + (i % 5) * 0.35,
      });
    }
    let destroyed = false;

    function rebuildCaches() {
      const ovW = Math.ceil(W * 1.16);
      const hy = H * 0.59;
      const aspect = W / max(1, H);
      const spread = 0.66 + (1.04 - 0.66) * clamp(aspect / 1.55, 0, 1);

      // 1. Cached Sky + Twilight Glow + Lake Base Gradient
      skyCache = document.createElement("canvas");
      skyCache.width = ovW;
      skyCache.height = H;
      const sg = skyCache.getContext("2d");
      const grad = sg.createLinearGradient(0, 0, 0, hy);
      grad.addColorStop(0.0, "#050919");
      grad.addColorStop(0.32, "#0b142a");
      grad.addColorStop(0.62, "#243052");
      grad.addColorStop(0.84, "#4b3954");
      grad.addColorStop(0.95, "#9c6252");
      grad.addColorStop(1.0, "#d88e5e");
      sg.fillStyle = grad;
      sg.fillRect(0, 0, ovW, hy + 1);

      // Central warm horizon glow halo (unclipped full-sky fillRect eliminates horizontal seam!)
      const hg = sg.createRadialGradient(ovW * 0.5, hy, 4, ovW * 0.5, hy, ovW * 0.34);
      hg.addColorStop(0.0, "rgba(246,178,118,0.34)");
      hg.addColorStop(0.45, "rgba(182,110,88,0.14)");
      hg.addColorStop(1.0, "rgba(32,26,50,0)");
      sg.fillStyle = hg;
      sg.fillRect(0, 0, ovW, hy + 1);

      // Base low-contrast mirror lake gradient
      const lg = sg.createLinearGradient(0, hy, 0, H);
      lg.addColorStop(0.0, "#513f53");
      lg.addColorStop(0.14, "#24243b");
      lg.addColorStop(0.48, "#0f1629");
      lg.addColorStop(0.75, "#060b19");
      lg.addColorStop(1.0, "#02050d");
      sg.fillStyle = lg;
      sg.fillRect(0, hy, ovW, H - hy);

      // 2. Cached Parallax Mountain/Island Layers + Darkened Mirror Reflections
      layerCaches.length = 0;
      const layerSpecs = [
        { fill: "#282b44", refl: "rgba(36,38,60,0.48)", panMul: 0.018 },
        { fill: "#1b243b", refl: "rgba(26,34,56,0.44)", panMul: 0.032 },
        { fill: "#10182d", refl: "rgba(14,22,42,0.40)", panMul: 0.05 },
        { fill: "#070c1a", refl: "rgba(7,12,26,0.34)", panMul: 0.072 },
      ];
      const step = max(3, Math.floor(ovW / 240));
      for (let li = 0; li < layerSpecs.length; li++) {
        const sp = layerSpecs[li];
        const lc = document.createElement("canvas");
        lc.width = ovW;
        lc.height = H;
        const g = lc.getContext("2d");

        g.beginPath();
        g.moveTo(0, hy + 1);
        for (let x = 0; x <= ovW; x += step) {
          const lx = (x / ovW - 0.5) * spread * 1.16;
          const hNorm = mountainHeightJS(lx, li);
          g.lineTo(x, hy - hNorm * hy);
        }
        g.lineTo(ovW, hy + 1);
        g.closePath();
        g.fillStyle = sp.fill;
        g.fill();

        // Darkened soft reflection directly below horizon
        g.beginPath();
        g.moveTo(0, hy);
        for (let x = 0; x <= ovW; x += step) {
          const lx = (x / ovW - 0.5) * spread * 1.16;
          const hNorm = mountainHeightJS(lx, li);
          g.lineTo(x, hy + hNorm * (H - hy) * 1.1);
        }
        g.lineTo(ovW, hy);
        g.closePath();
        g.fillStyle = sp.refl;
        g.fill();

        layerCaches.push({ canvas: lc, panMul: sp.panMul });
      }
    }

    function resize(w, h, dpr) {
      if (destroyed) return;
      const cw = max(1, Math.round(Number(w) || 640));
      const ch = max(1, Math.round(Number(h) || 360));
      const r = clamp(Number(dpr) || 1, 1, 1.5);
      canvas.style.width = cw + "px";
      canvas.style.height = ch + "px";
      canvas.width = max(1, Math.round(cw * r));
      canvas.height = max(1, Math.round(ch * r));
      W = canvas.width;
      H = canvas.height;
      rebuildCaches();
    }

    function draw(t, pan) {
      if (destroyed || !skyCache) return;
      const time = Number.isFinite(t) ? t : 0;
      const p = clamp(Number.isFinite(pan) ? pan : 0, -1, 1);
      const hy = H * 0.59;
      const slack = skyCache.width - W;

      ctx.drawImage(skyCache, -(slack * 0.5) - p * slack * 0.14, 0);

      // Twinkling fine stars in upper sky
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = (0.28 + 0.38 * sin(time * s.sp + s.ph)) * (1.0 - smoothstep(0.28, 0.44, s.y));
        if (a < 0.05) continue;
        ctx.fillStyle = `rgba(232,240,255,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * W - p * 8, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional delicate shooting star
      const period = 7.4;
      const lt = ((time % period) + period) % period;
      if (lt > 0.2 && lt < 1.1) {
        const u = (lt - 0.2) / 0.9;
        const x0 = W * 0.24 + u * W * 0.24;
        const y0 = H * 0.11 + u * H * 0.09;
        const lg = ctx.createLinearGradient(x0, y0, x0 - W * 0.08, y0 - H * 0.03);
        lg.addColorStop(0, `rgba(240,246,255,${(sin(u * Math.PI) * 0.65).toFixed(3)})`);
        lg.addColorStop(1, "rgba(240,246,255,0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = max(1, W * 0.0011);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 - W * 0.08, y0 - H * 0.03);
        ctx.stroke();
      }

      // Composite cached parallax mountain layers
      for (let i = 0; i < layerCaches.length; i++) {
        const lc = layerCaches[i];
        const shift = -(slack * 0.5) - p * slack * (0.14 + lc.panMul * 4.5);
        ctx.drawImage(lc.canvas, shift, 0);
      }

      // Subtle animated perspective ripple streaks across open central lake
      for (let i = 0; i < 36; i++) {
        const wy = (i + 0.5) / 36;
        const y = hy + pow(wy, 1.35) * (H - hy) * 0.88;
        const w = W * (0.04 + 0.16 * wy);
        const cx = W * 0.5 + sin(time * 0.35 + i * 2.1) * W * 0.18 - p * 12 * wy;
        const a = (0.04 + 0.05 * sin(time * 1.1 + i * 1.7)) * (1.0 - wy * 0.72);
        ctx.fillStyle = `rgba(232,168,128,${a.toFixed(3)})`;
        ctx.fillRect(cx - w * 0.5, y, w, max(0.8, 1.6 * wy));
      }

      // Shoreline mist ribbon & deep bottom 15% vignette
      const mist = ctx.createLinearGradient(0, hy - H * 0.03, 0, hy + H * 0.04);
      mist.addColorStop(0.0, "rgba(96,86,120,0)");
      mist.addColorStop(0.5, "rgba(130,104,118,0.22)");
      mist.addColorStop(1.0, "rgba(32,34,58,0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, hy - H * 0.03, W, H * 0.07);

      const bot = ctx.createLinearGradient(0, H * 0.76, 0, H);
      bot.addColorStop(0.0, "rgba(2,5,13,0)");
      bot.addColorStop(1.0, "rgba(2,5,13,0.88)");
      ctx.fillStyle = bot;
      ctx.fillRect(0, H * 0.76, W, H * 0.24);
    }

    function destroy() {
      destroyed = true;
      skyCache = null;
      layerCaches.length = 0;
    }

    return { resize, draw, destroy };
  }

  /* ---------- Public Factory ---------- */
  window.makeHorizon = function (canvas) {
    if (!canvas) throw new Error("makeHorizon requires a canvas element");
    let impl = createWebGLHorizon(canvas);
    if (!impl) impl = createFallback2DHorizon(canvas);
    if (!impl) return { resize() {}, draw() {}, destroy() {} };
    return {
      resize: (w, h, dpr) => impl.resize(w, h, dpr),
      draw: (t, pan) => impl.draw(t, pan),
      destroy: () => impl.destroy(),
    };
  };
})();
