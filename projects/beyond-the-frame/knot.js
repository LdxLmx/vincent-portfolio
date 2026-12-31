/* Beyond the Frame — Sculptural Mirror-Chrome Trefoil Knot
 * Classic script exposing window.makeKnot(canvas) -> { resize(cssSize, dpr), draw(t, rotation, wire), destroy() }.
 * Native WebGL2/WebGL1 studio-chrome shader + seamless solid-to-wireframe morph + transparent Canvas 2D fallback.
 * Zero Three.js, zero external assets, zero rAF, zero DOM event listeners.
 */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const { sin, cos, sqrt, abs, min, max, pow, atan2, acos } = Math;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ---------- Exact Parametric (2,3) Trefoil Knot Mesh (Twist-Free Bishop Frame) ---------- */
  function evalCenter(u, out) {
    // Classic symmetric tri-lobe trefoil with wide sculptural openings & proud top apex
    out[0] = sin(u) + 2.0 * sin(2.0 * u);
    out[1] = -cos(u) + 2.0 * cos(2.0 * u);
    out[2] = -sin(3.0 * u) * 1.18;
  }

  function norm3(x, y, z) {
    const l = sqrt(x * x + y * y + z * z) || 1;
    return [x / l, y / l, z / l];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function buildKnotMesh(nU, nV, tubeR) {
    const centers = new Float32Array((nU + 1) * 3);
    const tangents = new Float32Array((nU + 1) * 3);
    const tmp = [0, 0, 0];
    const tmpA = [0, 0, 0];
    const tmpB = [0, 0, 0];
    const eps = 1e-4;

    for (let i = 0; i <= nU; i++) {
      const u = (i / nU) * TAU;
      evalCenter(u, tmp);
      centers[i * 3] = tmp[0];
      centers[i * 3 + 1] = tmp[1];
      centers[i * 3 + 2] = tmp[2];
      evalCenter(u - eps, tmpA);
      evalCenter(u + eps, tmpB);
      const t = norm3(tmpB[0] - tmpA[0], tmpB[1] - tmpA[1], tmpB[2] - tmpA[2]);
      tangents[i * 3] = t[0];
      tangents[i * 3 + 1] = t[1];
      tangents[i * 3 + 2] = t[2];
    }

    // Parallel-transport (Bishop) normal frame around the knot
    const normals = new Array(nU + 1);
    const t0 = [tangents[0], tangents[1], tangents[2]];
    let ref = abs(t0[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0];
    let b0 = cross(t0, ref);
    let n0 = norm3(cross(b0, t0)[0], cross(b0, t0)[1], cross(b0, t0)[2]);
    normals[0] = n0;

    for (let i = 1; i <= nU; i++) {
      const prevT = [tangents[(i - 1) * 3], tangents[(i - 1) * 3 + 1], tangents[(i - 1) * 3 + 2]];
      const curT = [tangents[i * 3], tangents[i * 3 + 1], tangents[i * 3 + 2]];
      const prevN = normals[i - 1];
      const axis = cross(prevT, curT);
      const axisLen = sqrt(dot(axis, axis));
      if (axisLen > 1e-7) {
        const ax = [axis[0] / axisLen, axis[1] / axisLen, axis[2] / axisLen];
        const ang = acos(clamp(dot(prevT, curT), -1, 1));
        const c = cos(ang);
        const s = sin(ang);
        const kxn = cross(ax, prevN);
        const kdn = dot(ax, prevN);
        const nx = prevN[0] * c + kxn[0] * s + ax[0] * kdn * (1 - c);
        const ny = prevN[1] * c + kxn[1] * s + ax[1] * kdn * (1 - c);
        const nz = prevN[2] * c + kxn[2] * s + ax[2] * kdn * (1 - c);
        normals[i] = norm3(nx, ny, nz);
      } else {
        normals[i] = [prevN[0], prevN[1], prevN[2]];
      }
    }

    // Measure exact closure holonomy twist angle and cancel smoothly along u for seamless UV/wireframe
    const nEnd = normals[nU];
    const bStart = cross(t0, n0);
    const twist = atan2(dot(nEnd, bStart), dot(nEnd, n0));

    // Pre-sample centerline for fast analytical self-occlusion (AO)
    const aoSamples = 128;
    const aoPts = new Float32Array(aoSamples * 3);
    for (let s = 0; s < aoSamples; s++) {
      evalCenter((s / aoSamples) * TAU, tmp);
      aoPts[s * 3] = tmp[0];
      aoPts[s * 3 + 1] = tmp[1];
      aoPts[s * 3 + 2] = tmp[2];
    }

    const vCount = (nU + 1) * (nV + 1);
    const stride = 9; // px,py,pz, nx,ny,nz, u,v, ao
    const verts = new Float32Array(vCount * stride);

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (let i = 0; i <= nU; i++) {
      const uFrac = i / nU;
      const uAng = uFrac * TAU;
      const cx = centers[i * 3];
      const cy = centers[i * 3 + 1];
      const cz = centers[i * 3 + 2];
      const t = [tangents[i * 3], tangents[i * 3 + 1], tangents[i * 3 + 2]];
      const nRaw = normals[i];
      const bRaw = cross(t, nRaw);
      const corr = -twist * uFrac;
      const cc = cos(corr);
      const ss = sin(corr);
      const N = [
        nRaw[0] * cc + bRaw[0] * ss,
        nRaw[1] * cc + bRaw[1] * ss,
        nRaw[2] * cc + bRaw[2] * ss,
      ];
      const B = cross(t, N);

      for (let j = 0; j <= nV; j++) {
        const vFrac = j / nV;
        const vAng = vFrac * TAU;
        const cv = cos(vAng);
        const sv = sin(vAng);
        const nx = N[0] * cv + B[0] * sv;
        const ny = N[1] * cv + B[1] * sv;
        const nz = N[2] * cv + B[2] * sv;
        const px = cx + nx * tubeR;
        const py = cy + ny * tubeR;
        const pz = cz + nz * tubeR;

        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;

        // Smooth analytical self-occlusion against non-local knot centerline segments
        let minDist = 10.0;
        for (let s = 0; s < aoSamples; s++) {
          const su = (s / aoSamples) * TAU;
          let du = abs(su - uAng);
          if (du > Math.PI) du = TAU - du;
          if (du < 0.45) continue;
          const dx = px - aoPts[s * 3];
          const dy = py - aoPts[s * 3 + 1];
          const dz = pz - aoPts[s * 3 + 2];
          const d = sqrt(dx * dx + dy * dy + dz * dz);
          if (d < minDist) minDist = d;
        }
        const ao = 0.34 + 0.66 * smoothstep(tubeR * 1.15, tubeR * 3.85, minDist);

        const o = (i * (nV + 1) + j) * stride;
        verts[o] = px;
        verts[o + 1] = py;
        verts[o + 2] = pz;
        verts[o + 3] = nx;
        verts[o + 4] = ny;
        verts[o + 5] = nz;
        verts[o + 6] = uFrac;
        verts[o + 7] = vFrac;
        verts[o + 8] = ao;
      }
    }

    // Center exactly & normalize into exact unit bounding sphere (R_max = 1.0)
    const ox = (minX + maxX) * 0.5;
    const oy = (minY + maxY) * 0.5;
    const oz = (minZ + maxZ) * 0.5;
    let maxR = 0;
    for (let k = 0; k < vCount; k++) {
      const o = k * stride;
      const px = verts[o] - ox;
      const py = verts[o + 1] - oy;
      const pz = verts[o + 2] - oz;
      verts[o] = px;
      verts[o + 1] = py;
      verts[o + 2] = pz;
      const r = sqrt(px * px + py * py + pz * pz);
      if (r > maxR) maxR = r;
    }
    const invR = 1 / (maxR || 1);
    for (let k = 0; k < vCount; k++) {
      const o = k * stride;
      verts[o] *= invR;
      verts[o + 1] *= invR;
      verts[o + 2] *= invR;
    }

    // Triangle index buffer (Uint16 fits easily: 225*49 = 11,025 verts < 65,535)
    const idx = new Uint16Array(nU * nV * 6);
    let ptr = 0;
    const ring = nV + 1;
    for (let i = 0; i < nU; i++) {
      for (let j = 0; j < nV; j++) {
        const a = i * ring + j;
        const b = a + ring;
        const c = b + 1;
        const d = a + 1;
        idx[ptr++] = a;
        idx[ptr++] = d;
        idx[ptr++] = b;
        idx[ptr++] = b;
        idx[ptr++] = d;
        idx[ptr++] = c;
      }
    }

    return { verts, idx, nU, nV, vCount };
  }

  /* ---------- Small Matrix Math (Zero Per-Frame Allocations) ---------- */
  function setPerspective(out, tanHalfFov, aspect, near, far) {
    const f = 1.0 / tanHalfFov;
    const nf = 1.0 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
  }

  function setModelTransform(outM, outN, rx, ry, rz) {
    const cx = cos(rx), sx = sin(rx);
    const cy = cos(ry), sy = sin(ry);
    const cz = cos(rz), sz = sin(rz);
    // R = Ry * Rx * Rz (column-major 4x4)
    const m00 = cy * cz + sy * sx * sz;
    const m01 = cx * sz;
    const m02 = -sy * cz + cy * sx * sz;
    const m10 = -cy * sz + sy * sx * cz;
    const m11 = cx * cz;
    const m12 = sy * sz + cy * sx * cz;
    const m20 = sy * cx;
    const m21 = -sx;
    const m22 = cy * cx;

    outM[0] = m00; outM[1] = m01; outM[2] = m02; outM[3] = 0;
    outM[4] = m10; outM[5] = m11; outM[6] = m12; outM[7] = 0;
    outM[8] = m20; outM[9] = m21; outM[10] = m22; outM[11] = 0;
    outM[12] = 0; outM[13] = 0; outM[14] = 0; outM[15] = 1;

    outN[0] = m00; outN[1] = m01; outN[2] = m02;
    outN[3] = m10; outN[4] = m11; outN[5] = m12;
    outN[6] = m20; outN[7] = m21; outN[8] = m22;
  }

  /* ---------- Smooth Satin-Chrome Reflection for Per-Quad Canvas 2D Fallback ---------- */
  function sampleEnvRGB(rx, ry, rz) {
    // Broad silky metallic gradients so faceted 2D quads look smooth & sculptural (zero mosaic aliasing)
    const up = clamp(ry * 0.5 + 0.5, 0, 1);
    let r = 0.08 + 0.62 * pow(up, 1.35);
    let g = 0.11 + 0.65 * pow(up, 1.35);
    let b = 0.22 + 0.72 * pow(up, 1.25);

    // Broad overhead studio softbox sheen
    const topSoft = smoothstep(0.18, 0.85, ry);
    r += topSoft * 1.15; g += topSoft * 1.14; b += topSoft * 1.10;

    // Gentle mid-equator dark studio contrast band
    const midDip = 1.0 - smoothstep(0.0, 0.34, abs(ry - 0.12));
    const keep = 1.0 - midDip * 0.58;
    r *= keep; g *= keep; b *= keep;

    // Side silver kicker lights
    const sideL = smoothstep(-0.15, -0.85, rx) * 0.75;
    const sideR = smoothstep(0.15, 0.85, rx) * 0.55;
    r += sideL + sideR; g += (sideL + sideR) * 1.03; b += (sideL + sideR) * 1.1;

    // Warm vermilion-orange poster bounce (lower right)
    const orange = smoothstep(0.10, 0.72, rx) * smoothstep(0.28, -0.58, ry) * smoothstep(-0.5, 0.7, rz + 0.35);
    r += orange * 0.92; g += orange * 0.28; b += orange * 0.10;

    // Cool cobalt-violet gel bounce (lower left)
    const violet = smoothstep(-0.08, -0.72, rx) * smoothstep(0.22, -0.58, ry);
    r += violet * 0.22; g += violet * 0.26; b += violet * 0.82;

    const map = (c) => clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0, 1);
    return [
      Math.round(pow(map(r), 1 / 2.2) * 255),
      Math.round(pow(map(g), 1 / 2.2) * 255),
      Math.round(pow(map(b), 1 / 2.2) * 255),
    ];
  }

  /* ---------- WebGL Renderer ---------- */
  function createWebGLRenderer(canvas, mesh) {
    const opts = {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      depth: true,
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
        opts.antialias = false;
        gl = canvas.getContext("webgl2", opts);
        if (gl) isGL2 = true;
      } catch (_) {}
    }
    if (!gl) {
      try {
        opts.antialias = true;
        gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
      } catch (_) {}
    }
    if (!gl) {
      try {
        opts.antialias = false;
        gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
      } catch (_) {}
    }
    if (!gl) return null;

    const hasDeriv = isGL2 || Boolean(gl.getExtension("OES_standard_derivatives"));
    const glHeader = isGL2 ? "#version 300 es\n" : "";

    const vertSrc = `${glHeader}
      ${isGL2 ? "in" : "attribute"} vec3 aPos;
      ${isGL2 ? "in" : "attribute"} vec3 aNorm;
      ${isGL2 ? "in" : "attribute"} vec2 aUV;
      ${isGL2 ? "in" : "attribute"} float aAO;
      uniform mat4 uProj;
      uniform mat4 uModel;
      uniform mat3 uNormMat;
      uniform float uCamZ;
      ${isGL2 ? "out" : "varying"} vec3 vWorldPos;
      ${isGL2 ? "out" : "varying"} vec3 vNormal;
      ${isGL2 ? "out" : "varying"} vec2 vUV;
      ${isGL2 ? "out" : "varying"} float vAO;
      void main() {
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(uNormMat * aNorm);
        vUV = aUV;
        vAO = aAO;
        vec4 viewPos = vec4(wp.x, wp.y, wp.z - uCamZ, 1.0);
        gl_Position = uProj * viewPos;
      }
    `;

    const fragSrc = `${glHeader}${!isGL2 && hasDeriv ? "#extension GL_OES_standard_derivatives : enable\n" : ""}
      precision highp float;
      uniform float uCamZ;
      uniform float uWire;
      uniform float uPass; // 0 = opaque solid, 1 = back wire, 2 = front blend
      ${isGL2 ? "in" : "varying"} vec3 vWorldPos;
      ${isGL2 ? "in" : "varying"} vec3 vNormal;
      ${isGL2 ? "in" : "varying"} vec2 vUV;
      ${isGL2 ? "in" : "varying"} float vAO;
      ${isGL2 ? "out vec4 fragColor;" : ""}

      vec3 aces(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }

      vec3 sampleStudioEnv(vec3 R) {
        // Deep jet-cobalt studio dome for high-contrast architectural liquid chrome
        vec3 col = mix(vec3(0.012, 0.02, 0.06), vec3(0.03, 0.048, 0.115), smoothstep(-0.8, 0.55, R.y));

        // Razor-crisp overhead architectural white softbox bank
        float topY = smoothstep(0.32, 0.345, R.y) * (1.0 - smoothstep(0.76, 0.79, R.y));
        float topX = 1.0 - smoothstep(0.58, 0.63, abs(R.x + 0.05));
        col += vec3(2.35, 2.35, 2.32) * (topY * topX);

        // Secondary sharp crown strip
        float crown = smoothstep(0.87, 0.895, R.y);
        col += vec3(1.15, 1.18, 1.28) * crown;

        // Hard pure-black negative-fill studio flag bands (iconic B&W mirror-chrome zebra contrast!)
        float flag1 = smoothstep(0.065, 0.085, R.y) * (1.0 - smoothstep(0.28, 0.305, R.y));
        float flag2 = smoothstep(-0.50, -0.47, R.y) * (1.0 - smoothstep(-0.26, -0.23, R.y));
        float flag3 = (1.0 - smoothstep(0.11, 0.135, abs(R.x - 0.18))) * smoothstep(-0.2, 0.7, R.y);
        col *= mix(1.0, 0.03, max(max(flag1 * 0.96, flag2 * 0.88), flag3 * 0.72));

        // Crisp silver horizon kicker stripe wrapping equator
        float eqBand = 1.0 - smoothstep(0.032, 0.052, abs(R.y + 0.015));
        col += vec3(1.85, 1.90, 2.00) * eqBand;

        // Hard-edge left vertical white-silver softbox strip
        float lStrip = smoothstep(-0.36, -0.39, R.x) * (1.0 - smoothstep(-0.74, -0.78, R.x));
        float lMask = smoothstep(-0.42, -0.32, R.y) * (1.0 - smoothstep(0.66, 0.72, R.y));
        col += vec3(2.05, 2.08, 2.18) * (lStrip * lMask);

        // Sharp right bounce silver strip (clear black gap beside it)
        float rStrip = smoothstep(0.46, 0.49, R.x) * (1.0 - smoothstep(0.76, 0.80, R.x));
        float rMask = smoothstep(-0.18, -0.06, R.y) * (1.0 - smoothstep(0.58, 0.66, R.y));
        col += vec3(1.48, 1.54, 1.68) * (rStrip * rMask);

        // Lower crisp silver rim strip
        float botRim = (1.0 - smoothstep(0.03, 0.055, abs(R.y + 0.60)));
        col += vec3(0.88, 0.95, 1.12) * botRim;

        // Targeted vermilion-orange poster bounce on lower-right grazing flank
        float oMask = smoothstep(0.28, 0.68, R.x) * smoothstep(0.06, -0.46, R.y) * smoothstep(-0.3, 0.7, R.z + 0.25);
        col += vec3(1.48, 0.36, 0.12) * (oMask * 0.82);
        float oLine = (1.0 - smoothstep(0.024, 0.048, abs(R.y + 0.30))) * smoothstep(0.18, 0.50, R.x);
        col += vec3(1.80, 0.52, 0.18) * (oLine * 0.72);

        // Targeted cobalt-violet studio gel bounce on lower-left underbelly
        float vMask = smoothstep(-0.16, -0.66, R.x) * smoothstep(0.05, -0.50, R.y);
        col += vec3(0.32, 0.38, 1.48) * (vMask * 0.78);

        return col;
      }

      float gridLine(vec2 uv) {
        vec2 freq = vec2(72.0, 16.0);
        vec2 gCoord = uv * freq;
        vec2 d = abs(fract(gCoord - 0.5) - 0.5);
        ${
          hasDeriv
            ? "vec2 fw = max(fwidth(gCoord), vec2(0.001)); vec2 a = smoothstep(fw * 1.45, fw * 0.45, d);"
            : "vec2 a = smoothstep(vec2(0.11, 0.09), vec2(0.035, 0.025), d);"
        }
        float minor = max(a.x, a.y);

        // Stronger architectural accent rings every 6th latitude / 4th meridian
        vec2 majorCoord = uv * vec2(12.0, 4.0);
        vec2 md = abs(fract(majorCoord - 0.5) - 0.5);
        ${
          hasDeriv
            ? "vec2 mfw = max(fwidth(majorCoord), vec2(0.001)); vec2 ma = smoothstep(mfw * 1.9, mfw * 0.55, md);"
            : "vec2 ma = smoothstep(vec2(0.10, 0.08), vec2(0.03, 0.02), md);"
        }
        return clamp(max(minor * 0.76, max(ma.x, ma.y)), 0.0, 1.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        if (uPass > 0.5 && uPass < 1.5) {
          N = -N;
        }
        vec3 V = normalize(vec3(0.0, 0.0, uCamZ) - vWorldPos);
        vec3 R = reflect(-V, N);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // High-precision mirror-silver Fresnel + studio softbox reflections + crossing AO
        float fresnel = mix(0.84, 1.0, pow(1.0 - ndotv, 3.6));
        vec3 env = sampleStudioEnv(R);
        // Pinpoint studio strobe highlights
        vec3 L1 = normalize(vec3(-0.52, 0.74, 0.62));
        vec3 L2 = normalize(vec3(0.68, 0.34, 0.65));
        float sp1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 110.0) * 1.9;
        float sp2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 72.0) * 0.95;

        // Crisp chrome edge rim
        float rim = pow(1.0 - ndotv, 3.2);
        vec3 rimTint = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.48, 0.24), smoothstep(-0.3, 0.55, N.x));
        vec3 chrome = env * fresnel * mix(0.52, 1.0, vAO) + vec3(sp1 + sp2) + rimTint * (rim * 0.42);
        chrome = pow(aces(chrome * 1.08), vec3(1.0 / 2.2));

        // Architectural wireframe contour color (gleaming silver + subtle cobalt/orange edges)
        float gMask = gridLine(vUV);
        vec3 wireCol = mix(vec3(0.76, 0.84, 0.98), vec3(1.0, 0.99, 0.96), clamp(rim * 0.9 + 0.35, 0.0, 1.0));
        wireCol = mix(wireCol, vec3(1.0, 0.56, 0.34), smoothstep(0.28, 0.88, R.x) * smoothstep(0.2, -0.5, R.y) * 0.55);
        wireCol = mix(wireCol, vec3(0.56, 0.66, 1.0), smoothstep(-0.22, -0.78, R.x) * smoothstep(0.15, -0.5, R.y) * 0.5);

        if (uPass < 0.5) {
          ${isGL2 ? "fragColor" : "gl_FragColor"} = vec4(chrome, 1.0);
          return;
        }
        if (uPass < 1.5) {
          // Far interior transparent wireframe depth pass
          float farA = gMask * smoothstep(0.06, 0.78, uWire) * 0.34;
          if (farA < 0.01) discard;
          vec3 backCol = mix(vec3(0.32, 0.46, 0.86), vec3(0.66, 0.74, 0.92), 0.35);
          ${isGL2 ? "fragColor" : "gl_FragColor"} = vec4(backCol * farA, farA);
          return;
        }
        // Front pass: smooth morph from mirror solid (wire=0) to crisp metallic wireframe (wire=1)
        float solidA = pow(1.0 - uWire, 1.38);
        float frontWireA = gMask * smoothstep(0.0, 0.24, uWire) * (0.68 + 0.32 * rim);
        float outA = max(solidA, frontWireA);
        if (outA < 0.006) discard;
        vec3 outRgb = mix(chrome, wireCol, clamp(gMask * smoothstep(0.02, 0.42, uWire) * 0.92 + uWire * 0.2, 0.0, 1.0));
        // Slight wireframe line boost while fading out solid core
        outRgb = mix(chrome, wireCol * (0.86 + 0.24 * rim), smoothstep(0.18, 0.88, uWire) * (1.0 - solidA * 0.35));
        ${isGL2 ? "fragColor" : "gl_FragColor"} = vec4(outRgb * outA, outA);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error("Shader compile error: " + log);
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
        throw new Error("Program link error: " + gl.getProgramInfoLog(program));
      }
    } catch (e) {
      console.warn("WebGL knot shader unavailable, falling back to Canvas 2D:", e);
      return null;
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);

    gl.useProgram(program);
    const bytes = 9 * 4;
    const locPos = gl.getAttribLocation(program, "aPos");
    const locNorm = gl.getAttribLocation(program, "aNorm");
    const locUV = gl.getAttribLocation(program, "aUV");
    const locAO = gl.getAttribLocation(program, "aAO");

    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, bytes, 0);
    gl.enableVertexAttribArray(locNorm);
    gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, bytes, 12);
    gl.enableVertexAttribArray(locUV);
    gl.vertexAttribPointer(locUV, 2, gl.FLOAT, false, bytes, 24);
    gl.enableVertexAttribArray(locAO);
    gl.vertexAttribPointer(locAO, 1, gl.FLOAT, false, bytes, 32);

    const uProj = gl.getUniformLocation(program, "uProj");
    const uModel = gl.getUniformLocation(program, "uModel");
    const uNormMat = gl.getUniformLocation(program, "uNormMat");
    const uCamZ = gl.getUniformLocation(program, "uCamZ");
    const uWire = gl.getUniformLocation(program, "uWire");
    const uPass = gl.getUniformLocation(program, "uPass");

    const projMat = new Float32Array(16);
    const modelMat = new Float32Array(16);
    const normMat = new Float32Array(9);
    const camZ = 3.55;
    // Calibrated so normalized unit-sphere trefoil fills ~88-92% of square canvas with zero clipping
    const tanHalfFov = 1.0 / (camZ * 1.03);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let destroyed = false;

    function resize(cssSize, dpr) {
      if (destroyed) return;
      const sz = max(1, Math.round(Number(cssSize) || 320));
      const r = clamp(Number(dpr) || 1, 1, 2);
      canvas.width = Math.round(sz * r);
      canvas.height = Math.round(sz * r);
      gl.viewport(0, 0, canvas.width, canvas.height);
      setPerspective(projMat, tanHalfFov, 1.0, 0.5, 12.0);
    }

    function draw(t, rotation, wire) {
      if (destroyed) return;
      const time = Number.isFinite(t) ? t : 0;
      const extra = Number.isFinite(rotation) ? rotation : 0;
      const w = clamp(Number.isFinite(wire) ? wire : 0, 0, 1);

      // Iconic sculptural pose at t=0, rotation=0 with gentle continuous slow motion
      const rx = 0.2 + sin(time * 0.21) * 0.14;
      const ry = -0.26 + extra + time * 0.28;
      const rz = 0.14 + sin(time * 0.13) * 0.07;

      setModelTransform(modelMat, normMat, rx, ry, rz);

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniformMatrix4fv(uProj, false, projMat);
      gl.uniformMatrix4fv(uModel, false, modelMat);
      gl.uniformMatrix3fv(uNormMat, false, normMat);
      gl.uniform1f(uCamZ, camZ);
      gl.uniform1f(uWire, w);

      const count = mesh.idx.length;
      if (w <= 0.002) {
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        gl.cullFace(gl.BACK);
        gl.uniform1f(uPass, 0.0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      } else {
        gl.enable(gl.BLEND);
        // Pass 1: Back-facing subtle wireframe gives unmistakable transparent 3D depth
        gl.depthMask(false);
        gl.cullFace(gl.FRONT);
        gl.uniform1f(uPass, 1.0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

        // Pass 2: Front solid chrome fading cleanly into luminous architectural wireframe
        gl.depthMask(w < 0.55);
        gl.cullFace(gl.BACK);
        gl.uniform1f(uPass, 2.0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
        gl.depthMask(true);
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    }

    return { resize, draw, destroy };
  }

  /* ---------- Transparent Canvas 2D Fallback Renderer ---------- */
  function createFallback2DRenderer(canvas, mesh2d) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const { verts, nU, nV, vCount } = mesh2d;
    const stride = 9;
    const projX = new Float32Array(vCount);
    const projY = new Float32Array(vCount);
    const projZ = new Float32Array(vCount);
    const rotN = new Float32Array(vCount * 3);
    const quads = new Array(nU * nV);
    for (let i = 0; i < quads.length; i++) quads[i] = { a: 0, b: 0, c: 0, d: 0, z: 0 };

    const modelMat = new Float32Array(16);
    const normMat = new Float32Array(9);
    const camZ = 3.55;
    const tanHalfFov = 1.0 / (camZ * 1.03);
    let pxSize = 320;
    let destroyed = false;

    function resize(cssSize, dpr) {
      if (destroyed) return;
      const sz = max(1, Math.round(Number(cssSize) || 320));
      const r = clamp(Number(dpr) || 1, 1, 2);
      canvas.width = Math.round(sz * r);
      canvas.height = Math.round(sz * r);
      pxSize = canvas.width;
    }

    function draw(t, rotation, wire) {
      if (destroyed) return;
      const time = Number.isFinite(t) ? t : 0;
      const extra = Number.isFinite(rotation) ? rotation : 0;
      const w = clamp(Number.isFinite(wire) ? wire : 0, 0, 1);

      const rx = 0.2 + sin(time * 0.21) * 0.14;
      const ry = -0.26 + extra + time * 0.28;
      const rz = 0.14 + sin(time * 0.13) * 0.07;
      setModelTransform(modelMat, normMat, rx, ry, rz);

      const f = (pxSize * 0.5) / tanHalfFov;
      const half = pxSize * 0.5;
      for (let i = 0; i < vCount; i++) {
        const o = i * stride;
        const x = verts[o], y = verts[o + 1], z = verts[o + 2];
        const wx = modelMat[0] * x + modelMat[4] * y + modelMat[8] * z;
        const wy = modelMat[1] * x + modelMat[5] * y + modelMat[9] * z;
        const wz = modelMat[2] * x + modelMat[6] * y + modelMat[10] * z;
        const dz = camZ - wz;
        projX[i] = half + (wx / dz) * f;
        projY[i] = half - (wy / dz) * f;
        projZ[i] = wz;

        const nx = verts[o + 3], ny = verts[o + 4], nz = verts[o + 5];
        rotN[i * 3] = normMat[0] * nx + normMat[3] * ny + normMat[6] * nz;
        rotN[i * 3 + 1] = normMat[1] * nx + normMat[4] * ny + normMat[7] * nz;
        rotN[i * 3 + 2] = normMat[2] * nx + normMat[5] * ny + normMat[8] * nz;
      }

      const ring = nV + 1;
      let qi = 0;
      for (let i = 0; i < nU; i++) {
        for (let j = 0; j < nV; j++) {
          const a = i * ring + j;
          const b = a + ring;
          const c = b + 1;
          const d = a + 1;
          const q = quads[qi++];
          q.a = a; q.b = b; q.c = c; q.d = d;
          q.z = (projZ[a] + projZ[b] + projZ[c] + projZ[d]) * 0.25;
        }
      }
      quads.sort((p, q) => p.z - q.z);

      ctx.clearRect(0, 0, pxSize, pxSize);
      ctx.lineJoin = "round";
      const solidA = pow(1 - w, 1.35);
      const wireA = smoothstep(0.0, 0.25, w);

      for (let k = 0; k < quads.length; k++) {
        const q = quads[k];
        const nz = (rotN[q.a * 3 + 2] + rotN[q.b * 3 + 2] + rotN[q.c * 3 + 2] + rotN[q.d * 3 + 2]) * 0.25;
        if (w < 0.02 && nz < -0.15) continue;

        ctx.beginPath();
        ctx.moveTo(projX[q.a], projY[q.a]);
        ctx.lineTo(projX[q.b], projY[q.b]);
        ctx.lineTo(projX[q.c], projY[q.c]);
        ctx.lineTo(projX[q.d], projY[q.d]);
        ctx.closePath();

        if (solidA > 0.01 && nz >= 0.0) {
          let nx = (rotN[q.a * 3] + rotN[q.b * 3] + rotN[q.c * 3] + rotN[q.d * 3]) * 0.25;
          let ny = (rotN[q.a * 3 + 1] + rotN[q.b * 3 + 1] + rotN[q.c * 3 + 1] + rotN[q.d * 3 + 1]) * 0.25;
          let nzz = nz;
          const nl = sqrt(nx * nx + ny * ny + nzz * nzz) || 1;
          nx /= nl; ny /= nl; nzz /= nl;
          // Reflection vector R = reflect((0,0,-1), N) = (2*nx*nz, 2*ny*nz, 2*nz*nz - 1)
          const rgb = sampleEnvRGB(2 * nx * nzz, 2 * ny * nzz, 2 * nzz * nzz - 1);
          const colStr = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${solidA.toFixed(3)})`;
          ctx.fillStyle = colStr;
          ctx.fill();
          if (wireA < 0.05) {
            ctx.strokeStyle = colStr;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
        if (wireA > 0.01) {
          const front = nz >= 0;
          ctx.strokeStyle = front
            ? `rgba(228,236,252,${(wireA * 0.85).toFixed(3)})`
            : `rgba(110,140,224,${(wireA * 0.28).toFixed(3)})`;
          ctx.lineWidth = front ? max(0.75, pxSize * 0.0022) : max(0.5, pxSize * 0.0014);
          ctx.stroke();
        }
      }
    }

    function destroy() {
      destroyed = true;
    }

    return { resize, draw, destroy };
  }

  /* ---------- Public Factory ---------- */
  window.makeKnot = function (canvas) {
    if (!canvas) throw new Error("makeKnot requires a canvas element");
    const meshHi = buildKnotMesh(224, 48, 0.59);
    let impl = createWebGLRenderer(canvas, meshHi);
    if (!impl) {
      const mesh2d = buildKnotMesh(112, 20, 0.59);
      impl = createFallback2DRenderer(canvas, mesh2d);
    }
    if (!impl) {
      return { resize() {}, draw() {}, destroy() {} };
    }
    return {
      resize: (cssSize, dpr) => impl.resize(cssSize, dpr),
      draw: (t, rotation, wire) => impl.draw(t, rotation, wire),
      destroy: () => impl.destroy(),
    };
  };
})();
