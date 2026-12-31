// Two dye buffers transport a scalar ink concentration. Bands are separated into spot colours only on display.
window.makeInk = function (canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return ink2D(canvas);
  const vs = `#version 300 es
out vec2 uv;
void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.); }`;
  const header = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 aspect,focus,force;
uniform float t,dt,pulse,held;
uniform sampler2D dye;
out vec4 frag;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float bell(vec2 p,float f){return exp(-dot(p,p)*f);}
float seed(vec2 p){
 p=rot(-.38+2.9*bell(p+vec2(.13,-.06),17.)-3.7*bell(p-vec2(.16,-.07),23.))*p;
 p+=.058*sin(p.yx*11.+.92*sin(p*7.))+.025*sin(p.yx*23.);
 return .5+.235*sin(11.*p.y+1.5*cos(p.x*7.))+.19*sin(p.x*4.6-4.*p.y+.8);
}
`;
  const advect =
    header +
    `
uniform int init;
void main(){
 vec2 p=(uv-.5)*aspect;
 if(init==1){frag=vec4(seed(p),0.,0.,1.);return;}
 vec2 d=p-focus;
 vec2 v=vec2(.031*sin(7.*p.y+t*.75),.032*cos(p.x*10.-t*.7));
 v+=vec2(-p.y,p.x)*(.24+.5*bell(p,13.));
 v+=vec2(d.y,-d.x)*bell(d,35.)*(.45+held*4.2);
 vec2 at=uv-(v*dt+force*bell(d,38.)*.95)/aspect;
 float ink=texture(dye,at).r;
 float fresh=seed(rot(.11*t)*p);
 ink=mix(ink,fresh,dt*.095);
 float drop=bell(d,145.)*(held*.19+pulse*.28);
 ink=mix(ink,.48+.38*cos(42.*length(d)-4.*t),drop);
 frag=vec4(ink,0.,0.,1.);
}`;
  const display =
    header +
    `
uniform vec2 pixel;
uniform float portrait;
float join(float a,float b,float k){float h=max(k-abs(a-b),0.);return min(a,b)-h*h*.25/k;}
float sdf(vec2 p){
 float rad=mix(.327,.359,portrait);
 vec2 q=p;
 q.x+=.029*sin(9.*p.y+t*1.2)+.026*sin(t*.7);
 q.y+=.024*sin(10.*p.x-t*.74);
 float d=length(q)-rad+.014*sin(t*.6);
 vec2 shift=vec2(.05*cos(t*1.4),.032*sin(t*1.6));
 for(int i=0;i<6;i++){
 float id=float(i),r=.042+.055*(.5+.5*cos(id*3.93));
 float a=id*1.0472+.31+.19*sin(id*2.3+t);
 vec2 c=mix(vec2(.49,.257),vec2(.35,.48),portrait)*vec2(cos(a),sin(a));
 c+=shift*sin(t+id*1.4);
 c*=1.+pulse*.26;
 d=join(d,length(p-c)-r,.058);
 }
 d=join(d,length(p-(focus+vec2(0.,mix(.023,.054,portrait)))*mix(1.046,1.15,portrait))-(.056+.095*held),.09);
 return d;
}
vec3 spot(float s){
 float v=fract(s*8.45);
 vec3 milk=vec3(.997,.968,.887), black=vec3(.054,.048,.074);
 vec3 ink=mix(milk,black,smoothstep(.425,.442,v));
 ink=mix(ink,vec3(1.,.255,.054),smoothstep(.548,.57,v));
 ink=mix(ink,black,smoothstep(.73,.754,v));
 ink=mix(ink,milk,smoothstep(.87,.89,v));
 if(mod(floor(s*8.45),3.)<1.)ink=mix(ink,vec3(.825,.997,.26),smoothstep(.575,.595,v)*(1.-smoothstep(.718,.732,v)));
 return ink;
}
void main(){
 vec2 p=(uv-.5)*aspect;
 p.y+=mix(.023,.054,portrait);
 p*=mix(1.046,1.15,portrait);
 float d=sdf(p);
 vec3 blue=vec3(.137,.227,.953);
 float aa=max(pixel.x,pixel.y)*1.15;
 if(d>aa){frag=vec4(blue,1.);return;}
 vec2 n=vec2(dFdx(d),dFdy(d));n/=max(length(n),.00001);
 float rim=exp(min(0.,d)*24.);
 float s=texture(dye,uv+.022*n*rim/aspect).r;
 vec3 c=spot(s);
 c*=1.-rim*.42+.18*rim*dot(n,vec2(-.5,.8));
 c+=vec3(.09,.1,.32)*rim;
 c+=smoothstep(.79,1.,dot(n,normalize(vec2(-.45,.93))))*.69*exp(-abs(d+.019)*140.);
 frag=vec4(mix(c,blue,smoothstep(-aa,aa,d)),1.);
}`;
  const resources = [];
  function program(source) {
    const p = gl.createProgram();
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, source],
    ]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    resources.push(p);
    const loc = {};
    for (const key of [
      "aspect",
      "force",
      "focus",
      "t",
      "dt",
      "held",
      "pulse",
      "dye",
      "init",
      "pixel",
      "portrait",
    ])
      loc[key] = gl.getUniformLocation(p, key);
    return { p, loc };
  }
  const move = program(advect),
    draw = program(display);
  let w,
    h,
    unit,
    W,
    H,
    buffers = [],
    src = 0,
    down = false,
    fx = 0,
    fy = 0,
    dx = 0,
    dy = 0,
    kick = 0,
    direction = 0,
    pressed = 0,
    init = true;
  function free() {
    for (const b of buffers) {
      gl.deleteTexture(b.tex);
      gl.deleteFramebuffer(b.fb);
    }
    buffers = [];
  }
  function reset() {
    kick = dx = dy = fx = fy = pressed = 0;
    direction = 0;
    down = false;
    init = true;
  }
  function resize(width, height, dpr) {
    free();
    w = width;
    h = height;
    unit = Math.min(w, h);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const q = Math.min(dpr, 1580 / Math.max(w, h));
    W = Math.round(w * q);
    H = Math.round(h * q);
    for (let i = 0; i < 2; i++) {
      const tex = gl.createTexture(),
        fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      buffers.push({ tex, fb });
    }
    reset();
  }
  function frame(dt, t) {
    const damp = 1 - Math.exp(-dt * 16);
    pressed += ((down ? 1 : 0) - pressed) * damp;
    kick *= Math.exp(-dt * 2.9);
    if (kick > 0.01) {
      fx = 0.3 * Math.cos(direction + kick * 5.6);
      fy = 0.22 * Math.sin(direction + kick * 5.6);
      dx += fy * kick * dt * 11;
      dy -= fx * kick * dt * 11;
    }
    function pass({ p, loc: l }, sim) {
      gl.useProgram(p);
      gl.viewport(0, 0, sim ? W : canvas.width, sim ? H : canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sim ? buffers[1 - src].fb : null);
      gl.bindTexture(gl.TEXTURE_2D, buffers[src].tex);
      gl.uniform1i(l.dye, 0);
      gl.uniform2f(l.aspect, w / unit, h / unit);
      gl.uniform2f(l.pixel, 1 / canvas.width, 1 / canvas.height);
      gl.uniform2f(l.focus, fx, fy);
      gl.uniform2f(l.force, dx, dy);
      gl.uniform1f(l.dt, dt);
      gl.uniform1f(l.t, t);
      gl.uniform1f(l.pulse, kick);
      gl.uniform1f(l.held, pressed);
      gl.uniform1i(l.init, +init);
      gl.uniform1f(l.portrait, +(w / h < 0.86));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (init || dt > 0) {
      pass(move, true);
      src = 1 - src;
      init = false;
      dx = dy = 0;
    }
    pass(draw, false);
  }
  function pointer(kind, x, y) {
    if (kind === "leave" || kind === "up") {
      down = false;
      return;
    }
    const nx = (x - w / 2) / unit,
      ny = (h / 2 - y) / unit;
    if (down) {
      dx += nx - fx;
      dy += ny - fy;
    }
    if (kind === "down") {
      down = true;
      kick = 0;
    }
    if (down) {
      fx = nx;
      fy = ny;
    }
  }
  return {
    resize,
    frame,
    pointer,
    reset,
    burst() {
      direction += 2.37;
      kick = 1;
    },
    destroy() {
      free();
      resources.forEach((p) => gl.deleteProgram(p));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};
function ink2D(canvas) {
  const c = canvas.getContext("2d");
  let w,
    h,
    r,
    k = 0,
    x = 0,
    y = 0;
  function reset() {
    x = y = k = 0;
  }
  function frame(dt, t) {
    c.fillStyle = "#233af3";
    c.fillRect(0, 0, w, h);
    k *= Math.exp(-dt * 2.9);
    for (let i = 0; i < 36; i++) {
      c.fillStyle = ["#141413", "#fff6e1", "#ff582d", "#fff6e1", "#d5fa45", "#141413"][i % 6];
      c.beginPath();
      for (let j = 0; j < 240; j++) {
        const a = (j * Math.PI) / 120,
          v =
            (1 - i / 36) *
            r *
            (1 +
              0.1 * Math.cos(a * 5 + t + i * 0.12) +
              0.11 * Math.sin(a * 3 + t * 0.73) +
              k * 0.12 * Math.sin(a * 11 + t));
        c.lineTo(w * 0.5 + (x * i) / 38 + v * Math.cos(a), h * 0.47 + (y * i) / 38 + v * Math.sin(a));
      }
      c.fill();
    }
  }
  return {
    reset,
    frame,
    resize(W, H, dpr) {
      w = W;
      h = H;
      r = Math.min(w, h) * 0.317;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c.scale(dpr, dpr);
    },
    burst() {
      k = 1;
    },
    pointer(kind, a, b) {
      if (kind === "down" || kind === "move") {
        x = (a - w / 2) * 0.53;
        y = (b - h / 2) * 0.53;
      }
    },
    destroy() {},
  };
}
