// Pleated annulus. Each longitudinal crease alternates mountain and valley.
// At the end of the scroll, flatten the section and unroll the seam onto a plane.
function paperModel(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
  const ctx = gl ? null : canvas.getContext("2d");
  let wire = false,
    w,
    h,
    dpr,
    buffer,
    res,
    prog;
  const folds = 44,
    N = folds * 2,
    M = 8,
    tau = 2 * Math.PI;
  const mesh = new Float32Array(N * M * 6 * 6);
  const { cos, sin, sqrt, pow, max, min, abs } = Math;
  function init() {
    if (!gl) return;
    prog = gl.createProgram();
    function shader(type, str) {
      const s = gl.createShader(type);
      gl.shaderSource(s, str);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    shader(
      gl.VERTEX_SHADER,
      "attribute vec3 p,c; uniform vec2 res; varying vec3 ink; void main(){gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,-p.z*.15,1.); ink=c;}",
    );
    shader(
      gl.FRAGMENT_SHADER,
      "precision highp float; varying vec3 ink;void main(){vec2 v=gl_FragCoord.xy;float n=fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));gl_FragColor=vec4(ink+(n-.5)*.04,1.);}",
    );
    gl.linkProgram(prog);
    gl.useProgram(prog);
    res = gl.getUniformLocation(prog, "res");
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [i, name] of ["p", "c"].entries()) {
      const a = gl.getAttribLocation(prog, name);
      gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, i * 12);
      gl.enableVertexAttribArray(a);
    }
    gl.enable(gl.DEPTH_TEST);
  }
  init();
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", init);
  function resize(width, height) {
    w = width;
    h = height;
    dpr = min(2, devicePixelRatio, 2500 / max(w, h));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    if (ctx) ctx.scale(dpr, dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  }
  const ring = Array.from({ length: N + 1 }, () => Array.from({ length: M }, () => new Float64Array(7)));
  let idx = 0;
  function write(p, light) {
    const s = light * p[3];
    mesh[idx++] = p[0];
    mesh[idx++] = p[1];
    mesh[idx++] = p[2];
    mesh[idx++] = min(1, 0.17 + 1.13 * s);
    mesh[idx++] = 0.03 + 0.2 * s * s + 0.26 * max(0, s - 1);
    mesh[idx++] = 0.012 + 0.072 * s * s + 0.3 * max(0, s - 1);
  }
  function draw(cx, cy, r, angle, tilt, roll, open, lowerEdge) {
    let bottom = -Infinity;
    const wave = cos(tilt),
      lift = sin(tilt),
      right = cos(roll),
      down = sin(roll);
    const blend = 1 - open;
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        crease = i % 2 ? -0.096 : 0.096,
        phi = u * tau + angle,
        theta = u * tau;
      const g = phi + 0.075 * sin(theta * 2) + 0.022 * (i % 2);
      for (let j = 0; j < M; j++) {
        const v = (tau * j) / M,
          t = v + theta * 0.5 + 0.19 * sin(theta * 2);
        const reach = 0.45 + crease;
        const rad = 1 + 0.1 * sin(theta * 2 + 0.5) + reach * cos(t);
        const a = rad * cos(g),
          b = rad * sin(g),
          c = 0.28 * sin(theta * 2 + 0.15) + reach * sin(t);
        const x = a * right - (b * wave - c * lift) * down,
          y = a * down + (b * wave - c * lift) * right,
          z = (b * lift + c * wave) * blend;
        const p = ring[i][j];
        p[4] = x * blend + (u - 0.5) * 4.6 * open;
        p[5] = y * blend + sin(v - 0.15) * 1.62 * open;
        p[6] = z + open * (cos(v) * 0.13 + crease * (1 - open));
        const perspective = 5.6 / (5.6 - p[6]);
        p[0] = cx + r * p[4] * perspective;
        p[1] = cy + r * p[5] * perspective;
        bottom = max(bottom, p[1]);
        p[2] = p[6];
        p[3] = (0.88 + 0.12 * cos(t)) * (i % 2 ? 0.73 : 1.06) * (0.94 + 0.1 * z);
      }
    }
    // Keep the lowest moving fold clear of the folio until the sheet opens.
    const shift = max(0, bottom - lowerEdge) * blend;
    if (shift > 0) for (const row of ring) for (const point of row) point[1] -= shift;
    idx = 0;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const a = ring[i][j],
          b = ring[i + 1][j],
          c = ring[i + 1][(j + 1) % M],
          d = ring[i][(j + 1) % M];
        const x = c[4] - a[4],
          y = c[5] - a[5],
          z = c[6] - a[6],
          s = d[4] - b[4],
          t = d[5] - b[5],
          u = d[6] - b[6];
        const nx = y * u - z * t,
          ny = z * s - x * u,
          nz = x * t - y * s;
        const l = (nx * 0.55 + ny * 0.74 - nz * 0.38) / (sqrt(nx * nx + ny * ny + nz * nz) || 1);
        const light = 0.47 + 0.72 * max(0, l) + 0.15 * (i % 2) + 0.21 * max(0, -l);
        write(a, light);
        write(b, light);
        write(c, light);
        write(c, light);
        write(d, light);
        write(a, light);
      }
    if (gl) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(res, w, h);
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
      gl.drawArrays(wire && open === 0 ? gl.LINES : gl.TRIANGLES, 0, idx / 6);
    } else {
      ctx.clearRect(0, 0, w, h);
      const faces = [];
      for (let i = 0; i < idx; i += 36) faces.push(i);
      const depth = (i) => mesh[i + 2] + mesh[i + 8] + mesh[i + 14] + mesh[i + 26];
      faces.sort((a, b) => depth(a) - depth(b));
      for (const i of faces) {
        ctx.beginPath();
        for (let j of [0, 6, 12, 24]) ctx.lineTo(mesh[i + j], mesh[i + j + 1]);
        ctx.closePath();
        const channel = (n) => Math.round((mesh[i + n] + mesh[i + n + 6]) * 127);
        ctx.fillStyle = ctx.strokeStyle = "rgb(" + [3, 4, 5].map(channel) + ")";
        ctx.lineWidth = 0.65;
        if (!wire || open > 0) ctx.fill();
        ctx.stroke();
      }
    }
  }
  return {
    resize,
    draw,
    setWire(value) {
      wire = value;
    },
    mode: gl ? "WebGL" : "Canvas",
  };
}
