// Orthographic studio, in CSS pixels. The canvas underneath holds the type and contact shadows.
window.makeGravity = function (canvas, hit) {
  const T = THREE,
    pi = Math.PI,
    tau = pi * 2,
    { sin, cos, max, min, hypot } = Math;
  const sheet = document.createElement("canvas");
  canvas.before(sheet);
  const paper = sheet.getContext("2d"),
    gl = canvas.getContext("webgl2", { alpha: true, antialias: true, preserveDrawingBuffer: true });
  const renderer =
    gl &&
    new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true, preserveDrawingBuffer: true });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 1, 6000);
  camera.position.z = 3000;
  const cap = (v, a, b) => max(a, min(b, v));
  let w,
    h,
    scale,
    mobile,
    floor,
    roof,
    unit,
    grab = null,
    mouse = { x: 0, y: 0 },
    pointerTime = 0,
    gravity = 0,
    items = [],
    background = document.createElement("canvas");
  const vert = `
varying vec3 n;varying vec2 st;
void main(){
  n=normalMatrix*normal;st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
  const frag = `
uniform vec3 dye;uniform float metal,face,gloss;
varying vec3 n; varying vec2 st;
float strip(vec3 v,vec3 c,float size,float softness){
 return smoothstep(1.-size-softness,1.-size,dot(v,normalize(c)));
}
void main(){
 vec3 N=normalize(n);
 vec3 R=reflect(vec3(0.,0.,-1.),N);
 float l=dot(N,normalize(vec3(-.45,.79,.6)));
 float rim=pow(1.-max(0.,N.z),3.);
 vec3 ink=dye;
 if(face>0.){
   vec2 p=vec2((st.x-.25)*6.283,(st.y-.5)*3.1416);
   float eye=length(vec2((abs(p.x)-.308)*1.8,p.y-.204));
   float mouth=abs(length(vec2(p.x,p.y+.015))-.54);
   float mark=min(eye-.192,max(mouth-.046,p.y+.16));
   ink=mix(vec3(.045),ink,smoothstep(-.009,.009,mark));
 }
 float soft=strip(R,vec3(-.6,1.,.38),.015,.18);
 float card=strip(R,vec3(-.6,1.,.38),.054,.004);
 float edge=strip(R,vec3(.95,.3,-.65),.036,.018);
 float bottom=strip(R,vec3(.2,-.75,-.8),.075,.15);
 vec3 c=ink*(.58+.39*l+.11*pow(max(0.,l),2.))+.115*max(-N.y,0.)*vec3(.65,.76,.18);
 c+=vec3(.07,.085,.09)*(.2+N.y*.5+rim)+gloss*(soft*.41+card*.46+edge*.74+bottom*.18+rim*.23);
 if(metal>0.){
   float y=R.y+R.x*.17+.08*sin(R.z*6.);
   float v=.08+.89*smoothstep(.05,.69,y)-.66*smoothstep(.48,.54,y)+.68*smoothstep(.6,.96,y);
   v+=.79*smoothstep(.0,.48,-y)-.57*smoothstep(.42,.79,-y);
   c=vec3(v*.96,v*.98,v)+vec3(.045,.065,-.085)*smoothstep(.22,1.,-y)+soft*.8+card+edge+rim*.2;
   c*=.24+.76*smoothstep(-.92,-.68,R.x+.14*R.y);
 }
 gl_FragColor=vec4(c,1.);
}`;
  function material(color, chrome, face, gloss) {
    const value = new T.Color(color).convertLinearToSRGB();
    return new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        dye: { value },
        metal: { value: +chrome },
        face: { value: +face },
        gloss: { value: gloss },
      },
    });
  }
  // An eight-arm inflated asterisk. Intersections meet along the angle bisector.
  function bloom() {
    const shape = new T.Shape(),
      count = 8,
      half = 0.091,
      tip = 0.778,
      step = tau / count;
    for (let i = 0; i < count; i++) {
      const a = step * i,
        ca = cos(a),
        sa = sin(a),
        r = half / Math.tan(step / 2);
      shape[i ? "lineTo" : "moveTo"](ca * r + sa * half, sa * r - ca * half);
      shape.lineTo(ca * tip + sa * half, sa * tip - ca * half);
      shape.absarc(ca * tip, sa * tip, half, a - pi / 2, a + pi / 2, false);
    }
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.15,
      bevelThickness: 0.145,
      bevelSize: 0.092,
      bevelSegments: 7,
      curveSegments: 12,
    });
    geo.center();
    return geo;
  }
  function coil() {
    const pts = [];
    for (let j = 0; j <= 210; j++) {
      const a = (j / 210) * tau * 4.5;
      pts.push(new T.Vector3(0.46 * cos(a), (j / 210) * 1.6 - 0.8, 0.46 * sin(a)));
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 220, 0.135, 18, false);
  }
  const sphere = () => new T.SphereGeometry(1, 64, 48);
  const designs = [
    // name, geometry, lacquer, chrome, smile, shine, rotation, desktop x,y,size, phone x,y,size, collider
    [
      "orbit",
      () => new T.TorusGeometry(0.684, 0.313, 48, 112),
      "#101014",
      false,
      false,
      0.72,
      [0.53, 0.19, -0.3],
      [0.674, 0.555, 0.182],
      [0.685, 0.483, 0.243],
      0.9,
    ],
    [
      "chrome",
      () => new T.TorusKnotGeometry(0.58, 0.206, 222, 28, 2, 3),
      "#bfc3cc",
      true,
      false,
      1,
      [0.26, -0.32, 0.25],
      [0.202, 0.53, 0.15],
      [0.235, 0.397, 0.206],
      0.89,
    ],
    [
      "spring",
      coil,
      "#3048ff",
      false,
      false,
      0.72,
      [0.18, 0.46, -0.89],
      [0.835, 0.676, 0.125],
      [0.744, 0.683, 0.191],
      0.82,
    ],
    [
      "bloom",
      bloom,
      "#ff4415",
      false,
      false,
      0.48,
      [0.25, -0.38, -0.16],
      [0.46, 0.573, 0.232],
      [0.397, 0.56, 0.298],
      0.89,
    ],
    [
      "face",
      sphere,
      "#fffbed",
      false,
      true,
      0.35,
      [0.04, -0.1, -0.28],
      [0.629, 0.698, 0.106],
      [0.53, 0.696, 0.141],
      0.99,
    ],
    ["pearl", sphere, "#ddd", true, false, 1, [0, 0, 0], [0.292, 0.741, 0.055], [0.151, 0.666, 0.076], 1],
    [
      "cherry",
      sphere,
      "#ff4712",
      false,
      false,
      0.88,
      [0, 0, 0],
      [0.829, 0.425, 0.052],
      [0.817, 0.326, 0.067],
      1,
    ],
  ];
  for (const [i, d] of designs.entries()) {
    const obj = new T.Mesh(d[1](), material(...d.slice(2, 6)));
    world.add(obj);
    items.push({ i, obj, d });
  }
  function reset() {
    gravity = 0;
    grab = null;
    for (const b of items) {
      const [x, start, r] = b.d[mobile ? 8 : 7];
      const y = min(start, (floor - r * unit * 1.065 - 6) / h);
      Object.assign(b, {
        x: x * w,
        y: y * h,
        cx: x * w,
        cy: y * h,
        r: r * unit,
        rad: r * unit * b.d[9],
        vx: 0,
        vy: 0,
        spin: 0,
        rot: 0,
        rx: 0,
        ry: 0,
        active: false,
      });
      b.obj.scale.setScalar(b.r);
    }
  }
  function resize(W, H, dpr) {
    w = W;
    h = H;
    scale = dpr;
    mobile = w / h < 0.86;
    unit = mobile ? min(w, h * 0.55) : min(h, w * 0.685);
    floor = document.querySelector("footer").getBoundingClientRect().top;
    roof = document.querySelector("header").getBoundingClientRect().bottom;
    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
    camera.right = w;
    camera.top = h;
    camera.updateProjectionMatrix();
    sheet.width = background.width = w * scale;
    sheet.height = background.height = h * scale;
    const c = background.getContext("2d");
    c.scale(dpr, dpr);
    c.fillStyle = "#d5fa45";
    c.fillRect(0, 0, w, h);
    const title = "EXPERIMENTS";
    c.fillStyle = "#141413";
    c.font = "300px Anton";
    c.letterSpacing = "-5px";
    const m = c.measureText(title),
      top = roof + min(h * 0.038, w * 0.039),
      tw = w * (mobile ? 0.91 : 0.934),
      th = mobile ? min(h * 0.175, w * 0.296) : min(h * 0.298, w * 0.242);
    c.translate((w - tw) * 0.5, top);
    c.scale(
      tw / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft),
      th / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
    );
    c.fillText(title, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    reset();
  }
  function solve(dt, t) {
    for (const b of items) {
      if (b === grab) {
        const vx = (mouse.x + b.ox - b.x) * 32,
          vy = (mouse.y + b.oy - b.y) * 32;
        b.vx = vx;
        b.vy = vy;
        b.spin = (vx / b.r) * 0.36;
      } else if (!gravity) {
        const tx = b.cx + sin(t * 0.83 + b.i * 2.9) * unit * 0.012,
          ty = b.cy + sin(t * 1.2 + b.i * 2) * unit * 0.014;
        b.vx += (tx - b.x) * dt * 12;
        b.vy += (ty - b.y) * dt * 12;
        const damp = Math.exp(-dt * 3.15);
        b.vx *= damp;
        b.vy *= damp;
      } else {
        b.vy += gravity * unit * dt * 2.5;
        b.vx *= Math.exp(-dt * 0.14);
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
      b.spin *= Math.exp(-dt * 2.6);
      if (b.i === 4) b.rot *= Math.exp(-dt * 1.73);
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        for (let j = i + 1; j < items.length; j++) {
          const b = items[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            r = (a.rad + b.rad) * (gravity ? 1 : 0.81),
            dist = hypot(dx, dy) || 0.01;
          if (dist >= r) continue;
          const nx = dx / dist,
            ny = dy / dist,
            v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          const fa = a === grab ? 0 : b === grab ? 1 : b.rad / (a.rad + b.rad),
            fb = 1 - fa;
          a.x -= fa * (r - dist) * nx;
          a.y -= fa * (r - dist) * ny;
          b.x += fb * (r - dist) * nx;
          b.y += fb * (r - dist) * ny;
          if (v >= 0) continue;
          const impulse = -v * (gravity ? 1.64 : 1.25);
          a.vx -= impulse * fa * nx;
          a.vy -= impulse * fa * ny;
          b.vx += impulse * fb * nx;
          b.vy += impulse * fb * ny;
          a.spin += (ny * impulse * fa) / unit;
          b.spin -= (nx * impulse * fb) / unit;
          if (-v > unit * 0.35) hit(min(1, -v / unit), 1.4 - (a.rad / unit) * 2);
        }
        const r = a.r;
        const bound = a.r * (a.i === 2 ? 1.025 : 1);
        if (a.x < r || a.x > w - r) {
          a.x = cap(a.x, r, w - r);
          a.vx *= a.vx * (a.x === r ? 1 : -1) < 0 ? -0.72 : 1;
        }
        if (a.y < roof + bound || a.y > floor - bound - 3) {
          a.y = cap(a.y, roof + bound, floor - bound - 3);
          if (a.vy * (a.y === roof + bound ? 1 : -1) < 0) {
            if (Math.abs(a.vy) > unit * 0.28) hit(min(0.8, Math.abs(a.vy) / unit), 1.6 - (a.rad / unit) * 3);
            a.vy *= Math.abs(a.vy) < unit * 0.11 ? 0 : -0.69;
            a.vx *= 0.963;
            a.spin = (a.vx / max(1, a.rad)) * -0.62;
          }
        }
      }
    }
  }
  function frame(dt, t) {
    const count = Math.ceil(dt * 120);
    for (let k = 0; k < count; k++) solve(dt / count, t);
    paper.setTransform(1, 0, 0, 1, 0, 0);
    paper.drawImage(background, 0, 0);
    paper.scale(scale, scale);
    for (const b of items) {
      const near = cap((b.y + b.rad) / floor, 0, 1);
      paper.save();
      paper.translate(b.x, floor - 4 - b.r * 0.09);
      paper.scale(b.r * (2 - near), b.r * 0.13);
      const shade = paper.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, "rgba(40,48,0," + 0.38 * near ** 3 + ")");
      shade.addColorStop(1, "rgba(40,48,0,0)");
      paper.fillStyle = shade;
      paper.fillRect(-1, -1, 2, 2);
      paper.restore();
      const [x, y, z] = b.d[6];
      b.obj.position.set(b.x, h - b.y, b.i * unit * 0.094);
      b.obj.rotation.set(
        x + 0.15 * sin(t * 0.87 + b.i) + (b.vy / unit) * 0.14,
        y + (b.i === 1 ? t * 0.27 : 0.2 * sin(t * 0.74 + b.i)) + (b.vx / unit) * 0.24,
        z + b.rot + (b.i === 3 ? t * 0.13 : 0.13 * sin(t + b.i * 0.5)),
      );
      if (!renderer) flat(b);
    }
    if (renderer) renderer.render(world, camera);
  }
  function flat(b) {
    paper.save();
    paper.translate(b.x, b.y);
    paper.rotate(-b.obj.rotation.z);
    paper.scale(b.r, b.r);
    const g = paper.createRadialGradient(-0.4, -0.46, 0.01, 0, 0, 1.3);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.28, b.d[2]);
    g.addColorStop(1, "#161610");
    paper.fillStyle = paper.strokeStyle = g;
    paper.beginPath();
    if (b.i === 3) {
      for (let i = 0; i < 8; i++) {
        paper.fillRect(-0.16, -1, 0.32, 1);
        paper.rotate(pi / 4);
      }
    } else {
      paper.arc(0, 0, b.i < 3 ? 0.7 : 1, 0, tau);
      paper.lineWidth = 0.56;
      if (b.i < 3) paper.stroke();
      else paper.fill();
    }
    if (b.i === 4) {
      paper.strokeStyle = paper.fillStyle = "#111";
      paper.lineWidth = 0.075;
      paper.beginPath();
      paper.arc(0, 0, 0.55, 0.3, pi - 0.3);
      paper.stroke();
      for (let x of [-0.29, 0.29]) paper.fillRect(x - 0.075, -0.4, 0.15, 0.38);
    }
    paper.restore();
  }
  function pointer(kind, x, y) {
    if (kind === "down") {
      grab = items
        .slice()
        .reverse()
        .find((b) => hypot(b.x - x, b.y - y) < b.r * 1.04);
      mouse = { x, y };
      pointerTime = performance.now();
      if (grab) {
        grab.ox = grab.x - x;
        grab.oy = grab.y - y;
        grab.throwX = grab.throwY = 0;
      } else
        for (const b of items) {
          const dx = b.x - x,
            dy = b.y - y,
            mag = (unit * unit * 0.41) / (dx * dx + dy * dy + unit * unit * 0.04);
          b.vx += dx * mag;
          b.vy += dy * mag;
          b.spin += (dx * 5) / unit;
        }
    } else if (grab && kind === "move") {
      const now = performance.now(),
        speed = 1000 / max(10, now - pointerTime);
      grab.throwX = cap((x - mouse.x) * speed, -2 * unit, 2 * unit);
      grab.throwY = cap((y - mouse.y) * speed, -2 * unit, 2 * unit);
      mouse = { x, y };
      pointerTime = now;
    } else if (kind === "up" && grab) {
      if (performance.now() - pointerTime < 96) {
        grab.vx = grab.throwX;
        grab.vy = grab.throwY;
        grab.spin = (grab.vx / grab.r) * 0.54;
      }
      grab = null;
    }
  }

  function burst() {
    gravity = gravity === 1 ? -1 : 1;
    for (const b of items) {
      b.vx += (Math.random() - 0.5) * unit;
      b.vy = gravity * unit * Math.random() * 0.68;
      b.spin = (Math.random() - 0.5) * 8;
    }
  }
  function destroy() {
    for (const b of items) {
      b.obj.geometry.dispose();
      b.obj.material.dispose();
    }
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  return { frame, pointer, burst, resize, reset, destroy };
};
