// The two passes agree on the time each fibre lets go. The static field also
// feeds the vertex shader, so ash detaches from the receding edge, not a ring.
(() => {
  "use strict";

  const vertex = `#version 300 es
    out vec2 uv;
    void main(){
      uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(uv * 2. - 1., 0., 1.);
    }`;

  const base = `
    precision highp float;
    precision highp sampler2D;
    uniform vec2 size;
    uniform float logo;
    uniform float time;
    uniform sampler2D fibres, stock;
    float sat(float x){ return clamp(x,0.,1.); }
    float pulse(float x){ return 1. / (1. + x*x); }
    float releaseAt(vec4 f){ return dot(f.rg,vec2(1.,1./255.)); }
    vec2 toPaper(vec2 v){ return (v-.5)*size*vec2(1.,-1.)/logo; }
  `;

  // Two RGBA8 textures instead of float framebuffers, including on phones.
  // The high and low bytes keep the contour continuous on a long exposure.
  const prepare = `#version 300 es
  ${base}
    uniform sampler2D seed;
    in vec2 uv;
    layout(location=0) out vec4 timing;
    layout(location=1) out vec4 surface;
    vec4 n(vec2 p){
      vec2 f=fract(p);
      return texture(seed,(floor(p)+f*f*(3.-2.*f)+.5)/256.)-.5;
    }
    mat2 turn=mat2(.8,-.6,.6,.8);
    vec4 rough(vec2 p){
      vec4 v=n(p);
      p=turn*p*2.08;
      v+=.55*n(p);
      p=turn*p*2.14;
      v+=.34*n(p);
      p=turn*p*2.02;
      return v+.21*n(p)+.13*n(turn*p*2.1);
    }
    // Exact distance to the two parts of the portfolio's V, in logo widths.
    void edge(vec2 p,vec2 a,vec2 b,inout float d,inout float signum){
      vec2 e=b-a,q=p-a,r=q-e*sat(dot(q,e)/dot(e,e));
      d=min(d,dot(r,r));
      if((a.y>p.y)!=(b.y>p.y) && (e.x*q.y>e.y*q.x)==(e.y>0.)) signum=-signum;
    }
    float stamp(vec2 q){
      vec2 p=q*54.+vec2(27.,20.5);
      float d=1.e6,s=1.;
      vec2 a=vec2(0,2),b=vec2(13,2),c=vec2(24,25),e=vec2(39,2),
           f=vec2(54,2),g=vec2(28,39),h=vec2(19,39);
      edge(p,a,b,d,s);edge(p,b,c,d,s);edge(p,c,e,d,s);edge(p,e,f,d,s);
      edge(p,f,g,d,s);edge(p,g,h,d,s);edge(p,h,a,d,s);
      a=vec2(17,2);b=vec2(33,2);c=vec2(24,16);
      edge(p,a,b,d,s);edge(p,b,c,d,s);edge(p,c,a,d,s);
      return s*sqrt(d)/54.;
    }
    void main(){
      vec2 p=toPaper(uv), wh=size/logo;
      vec2 z=p+vec2(37.2,16.7);
      vec4 flow=rough(z*1.65);
      vec4 curl=rough(5.8*z+.85*flow.xy);
      vec4 grit=rough(z*41.+curl.ba*.95);
      vec4 dust=texture(seed,gl_FragCoord.xy/256.);
      vec4 tooth=texture(seed,z*1.37);
      float fibresX=n(turn*z*vec2(50.,620.)).r;
      float fibresY=n(z*vec2(385.,24.)).g;
      float grain=(dust.r+dust.g-1.)*.55+tooth.r*.45-.225;
      float relief=.5+.50*grain+.26*grit.r+.15*curl.b+.11*(fibresX+fibresY);
      float sdf=1.;
      if(max(abs(p.x),abs(p.y))<.65) sdf=stamp(p);
      sdf+=.0022*grit.a+.0015*grain;

      // A tiny capillary pull along the paper grain. Elongate only some
      // breaks so that the tip pools and the rest breaks into dry flakes.
      float veins=n(vec2(z.x*113.+flow.b,z.y*9.)).r;
      float rivulet=n(vec2(z.x*35.,z.y*5.5)).b;
      vec2 v=p+.06*curl.rg+.021*grit.ba;
      v.y-=.066*max(0.,rivulet*1.6+veins);
      float start=min(length(v-vec2(-.13,.28)),.064+length(v-vec2(.404,-.235)));
      float oxidise=.146+.29*start+.058*flow.g+.095*curl.a+.042*grit.r
                    +.023*veins+.027*grain-.19*sdf;
      oxidise=clamp(.029+oxidise*.934,.169,.385);
      // Multiple burn fronts. The seal opens first. Torn fibres and pockets
      // remaining between the fronts delay the local release of the paper.
      vec2 warped=p+.22*flow.rg+.134*curl.rb+.039*grit.ga;
      vec2 unit=2./mix(vec2(min(wh.x,wh.y)),wh,.81);
      vec2 d=(warped-vec2(-.08,.08))*unit;
      float dist=length(d);
      dist=min(dist,.25+length(d-vec2(.39,-.16))*.94);
      dist=min(dist,.29+length(d-vec2(-.34,.24))*.91);
      dist=min(dist,.53+length(d-vec2(-.47,-.36))*.85);
      float age=.331+.397*pow(dist,.87)+.021*p.y/max(1.,wh.y*.5);
      age+=.039*curl.g+.023*grit.b+.011*grain+.0033*(fibresX+fibresY);
      float paper=clamp(age,.326,.923);
      float hole=mix(paper,min(paper,oxidise+.151+.035*grit.g),1.-smoothstep(-.006,.017,sdf));
      hole+=.02*max(0.,grit.g+.7*curl.g);
      hole=clamp(hole,.278,.928);

      float hi=floor(hole*255.);
      timing=vec4(hi/255.,fract(hole*255.),oxidise, .5-sdf*5.);
      surface=vec4(relief,.5+.57*grit.g+.28*curl.r+.22*grain,
                   .5+.5*flow.b+.39*curl.g+.13*grit.a, .5+.54*grain+.18*veins+.35*grit.a);
    }`;

  const develop = `#version 300 es
  ${base}
    in vec2 uv;
    out vec4 frag;
    void main(){
      vec2 p=toPaper(uv);
      vec4 f=texture(fibres,uv), stock0=texture(stock,uv);
      float early=releaseAt(f)-time;
      float stamp0=(f.a-.5)*.2;
      float ink0=f.b-time;
      // The binder slumps a little before it flakes. The small front curls
      // towards the light while the cold part of the sheet remains still.
      float hot=pulse((ink0+.043)*12.)*smoothstep(.12,.28,time)*smoothstep(-.099,-.025,stamp0);
      float basin=p.x+.004*sin(9.*p.y+21.*p.x);
      float strands=.48+.14*cos(57.*basin)+.16*cos(119.*basin+.9*sin(41.*p.x))
                    +.074*sin(185.*basin)+.12*sin(23.*basin-12.*p.y);
      float flow=smoothstep(.169,.35,time)*smoothstep(-.100,-.053,stamp0)*pow(max(strands,0.),3.);
      float curl=pulse(early*42.);
      float pull=hot*(.34+.95*stock0.b+.36*stock0.g);
      vec2 move=vec2(.009*pull*sin(17.*p.y+21.*p.x)+.0035*curl*(stock0.b-.5),
                    .015*pull+.077*flow+.004*curl*(stock0.g-.4));
      vec2 v=uv+move*logo/size;
      vec4 pulp=texture(stock,v);
      vec4 sheet=texture(fibres,v);
      float burn=releaseAt(sheet)-time, ink=sheet.b-time;
      float scale=1./logo, inside=(sheet.a-.5)*.2;
      float stampAA=clamp(fwidth(inside)*.69,scale*.55,.009);
      float mask=smoothstep(-stampAA,stampAA,inside);
      float line=clamp(fwidth(burn)*.53,.0013,.009);
      float aa=smoothstep(-line,line,burn);
      float grain=pulp.r-.5, sand=pulp.a-.5;
      float mineral=pulp.g, coal=pulp.b;
      float ridge=texture(stock,v+vec2(-1.,1.)/size).r;
      float light=pulp.r-ridge;
      float tooth=.56*light+.54*grain;
      float fleck=smoothstep(.806,.985,pulp.a)*smoothstep(.4,.76,mineral);
      float spot=pulse(length((p-vec2(-.21,-.33))*vec2(.76,1.1)));
      float side=dot(uv-.5,uv-.5);

      // Warm rag stock, recessed letterpress shoulders, scuffed yellow foil.
      float body=.061+.052*spot+.033*(coal-.5)-.084*side;
      float rake=pulse((p.x-.54*p.y+.7-3.*time)*1.84);
      body+=.02*rake*spot;
      vec3 color=vec3(1.,.966,.91)*(body*(1.+.67*tooth)+.018*grain+.06*fleck);
      color*=1.-.43*pulse(inside*81.);
      float rim=(texture(fibres,v+vec2(-.8,1.)/size).a-sheet.a)*logo*.17;
      float edge=pulse((inside-.0025)*305.);
      float gloss=pulse((p.x-.27*p.y+.88-5.5*time+grain*.018)*7.);
      float intensity=smoothstep(-.017,.113,time-.047*p.x-.019*grain);
      vec3 gold=mix(vec3(.86,.68,.061),vec3(1.,.926,.031),
                   sat(.66-.41*p.y-.33*p.x+.29*(coal-.5)));
      gold+=.073*tooth+.097*grain+.042*light;
      gold=mix(gold,vec3(1.,.95,.61),.49*gloss+.47*fleck);
      gold*=.15+.85*intensity;
      gold+=vec3(.19,.18,.12)*gloss;
      gold*=1.-.34*smoothstep(.73,1.,1.-pulp.r);
      gold+=edge*rim*vec3(-.6,-.52,-.26);
      float worn=1.-smoothstep(-.014,.027,ink);
      float crust=smoothstep(.12,.69,mineral+grain);
      vec3 graphite=vec3(1.,.962,.865)*(.244+.42*tooth+.105*coal+.1*grain);
      vec3 chalk=mix(graphite*.49,graphite*1.64,crust);
      vec3 metal=mix(gold,vec3(.49,.30,.078)+.23*grain,worn);
      metal=mix(metal,chalk,smoothstep(.002,.047,-ink));
      metal*=1.-.57*smoothstep(.065,.135,-ink);
      color=mix(color,metal,mask);
      color+=vec3(.58,.51,.28)*max(0.,rim)*pulse((inside+.003)*260.)*(1.-mask);
      // Carbon, a pale curled lip, then a broken ember the width of a hair.

      float band=pulse((burn-.023)*48.);
      float carbon=pulse((burn-.015)*110.);
      float powder=pulse((burn-.006)*127.);
      float embers=smoothstep(.48,.90,coal+.37*sand+.28*(mineral-.5));
      float fire=pulse((burn-.001)/(line*.49+.0018));
      color=mix(color,color*.57+.066*grain,band*.81);
      color=mix(color,vec3(.038,.029,.023)+.081*tooth,carbon*.87);
      color=mix(color,chalk*(1.09+grain),powder*(.46+.62*mineral));
      color+=vec3(.072,.071,.069)*pulse((burn-.012)*42.)*(.64+.5*mineral);
      float nearInk=pulse((ink+.024)*71.)*mask;
      vec3 copper=mix(vec3(.73,.23,.057),vec3(1.,.724,.29),sat(.33+grain+mineral*.6));
      color+=copper*(.38*nearInk*(.24+embers)+.042*band*embers);
      color+=copper*fire*(.036+.83*embers);
      color+=vec3(.106,.037,.004)*pulse(burn*41.)*embers;
      // A very shallow haze on the exposed side, no tongues of flame.
      float mist=pulse((burn+.013)*40.)*(.086+.235*coal);
      vec3 shade=mix(vec3(.1,.09,.084),vec3(.74,.54,.33),embers*powder);
      float alpha=aa+(1.-aa)*mist;
      frag=vec4(clamp(color*aa+shade*mist*(1.-aa),0.,alpha),alpha)*(1.-smoothstep(.90,1.,time));
    }`;

  const scatter = `#version 300 es
  ${base}
    out vec4 tint;
    out vec4 form;
    uniform float density;
    // Integer avalanche gives the same flake, flight and depth on every
    // frame, including after the viewport changes or the clock jumps.
    uint hash(uint x){
      x=(x^(x>>16))*0x7feb352du;
      x=(x^(x>>15))*0x846ca68bu;
      return x^(x>>16);
    }
    float pick(inout uint s){s=hash(s);return float(s>>8)/16777216.;}
    void main(){
      gl_Position=vec4(-4.,-4.,0.,1.);
      gl_PointSize=1.;
      uint s=uint(gl_VertexID)+311u;
      float family=pick(s);
      vec2 uv=vec2(pick(s),pick(s));
      // A few out-of-focus motes catch the grazing light before ignition.
      if(family<.017){
        float depth=pick(s);
        float phase=pick(s)*6.283;
        float k=time*(.3+.7*depth);
        vec2 air=vec2(.14*k+.032*sin(phase+6.*k),.27*k+.027*cos(phase+9.*k));
        gl_Position=vec4((uv+air*logo/size)*2.-1.,0.,1.);
        float focus=pow(pick(s),10.);
        float lit=pulse((toPaper(uv).x-.54*toPaper(uv).y+.7-3.*time)*1.75);
        gl_PointSize=clamp(density*(1.+.8*depth+focus*7.),1.45,16.);
        float a=(.048+.28*lit)*(.3+.7*depth)*(.85+.15*sin(phase+k*21.));
        tint=vec4(.96,.83,.59,a*(1.-.68*focus)*(1.-smoothstep(.32,.6,time)));
        form=vec4(cos(phase),sin(phase),.64+.36*depth,focus);
        return;
      }
      bool plume=family<.062;
      bool ink=family<.55;
      if(ink) uv=.5+(uv-.5)*vec2(1.05,.76)*logo/size;
      vec4 at=textureLod(fibres,uv,0.);
      if(ink && at.a<.486) return;
      vec4 mat=textureLod(stock,uv,0.);
      float death=releaseAt(at);
      float born=ink?mix(at.b,death,.76*pick(s))-.014:death-.012;
      float life=mix(.088,.302,pick(s))*(ink?1.38:1.)*(plume?1.24:1.);
      float age=(time-born)/life;
      if(age<0. || age>1.)return;
      float depth=pick(s);
      float salt=pick(s);
      float drift=pick(s);
      float wt=pow(pick(s),5.);
      float phase=6.283*pick(s);
      vec2 p=toPaper(uv);
      vec2 wind=vec2(.22+.52*mat.b,-.53-.44*mat.r);
      vec2 spin=vec2(sin(phase+age*5.),cos(phase+age*4.4));
      vec2 gust=vec2(sin(7.*p.y+time*11.+mat.g)*.46,cos(6.*p.x-time*9.)*.25);
      // Slow lift from the surface, with paper flakes tumbling back down.
      float reach=logo*life*(.64+depth*1.33)*(ink?1.67:1.);
      vec2 path=age*((wind+gust)*(.45+age)+vec2(salt-.5,drift-.5)*1.15);
      path+=spin*(.018+.075*wt)*sin(age*3.14);
      path.y+=age*age*(wt*.98+.35*drift);
      path*=min(1.,48.*age);
      gl_Position=vec4((uv+reach*vec2(1.,-1.)*path/size)*2.-1.,0.,1.);
      float warm=step(.97,salt)*smoothstep(.35,.76,mat.b);
      float brightness=mix(.11,.76,drift)*(.74+.26*cos(phase+age*17.));
      vec3 rgb=mix(vec3(1.,.98,.924)*brightness,vec3(1.,.61,.157),warm*(1.-age));
      if(ink)rgb+=vec3(.296,.23,.097)*(1.-smoothstep(.01,.5,age));
      float fade=smoothstep(0.,.068,age)*(1.-smoothstep(.34,1.,age))*(1.-smoothstep(.79,.995,time));
      float alpha=fade*(.34+.61*depth)*(ink?1.:.78)*(.86+.14*cos(phase+age*15.));
      float r=(1.54+wt*5.0+warm*.9)*mix(.69,1.32,depth);
      float blur=smoothstep(.934,1.,depth)*age;
      gl_PointSize=clamp(density*(r+blur*8.)*(1.-.34*age),1.4,28.);
      float rot=phase+age*(drift-.5)*17.;
      tint=vec4(rgb,alpha*(1.-blur*.79));
      if(plume){
        // Very soft clusters of dust rising from the stamp at different depths.
        gl_PointSize=clamp(logo*(.042+.16*depth+.15*age),8.,144.);
        tint=vec4(vec3(.68,.653,.584),.013*fade*(.3+.7*depth));
        blur=1.;
      }
      form=vec4(cos(rot),sin(rot),.28+.66*abs(sin(age*8.+phase)),blur);
    }`;

  const flake = `#version 300 es
    precision highp float;
    in vec4 tint,form;
    out vec4 frag;
    void main(){
      vec2 p=gl_PointCoord-.5;
      p=mat2(form.x,-form.y,form.y,form.x)*p;
      p.y/=form.z;
      float edge=max(abs(p.x)+abs(p.y)*.52,abs(p.y)-p.x*.23);
      float coverage=1.-smoothstep(.20-.26*form.w,.46+form.w*.09,edge);
      if(form.w==1.) coverage=exp(-20.*dot(p,p));
      float alpha=tint.a*coverage;
      frag=vec4(tint.rgb*alpha,alpha);
    }`;

  function makeRenderer(canvas) {
    const gl = canvas.getContext("webgl2", {
      antialias: false, alpha: true, premultipliedAlpha: true,
      depth: false, stencil: false, powerPreference: "low-power",
    });
    if (!gl) return null;
    const release = gl.getExtension("WEBGL_lose_context");
    const programs = [], textures = [];
    const fb = gl.createFramebuffer();
    function build(vs, fs) {
      const program = gl.createProgram();
      programs.push(program);
      for (const [type, source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      return program;
    }
    function uniforms(program) {
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
        const reason = gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join(" ");
        throw new Error(reason || gl.getProgramInfoLog(program));
      }
      gl.useProgram(program);
      const loc = name => gl.getUniformLocation(program,name);
      ["seed","fibres","stock"].forEach((name,i) => gl.uniform1i(loc(name),i));
      return { size:loc("size"),logo:loc("logo"),time:loc("time"),density:loc("density") };
    }
    let init, layer, ash, u, count;
    function resize(w,h,dpr) {
      const W = canvas.width = Math.round(w*dpr), H = canvas.height = Math.round(h*dpr);
      const logo = Math.min(W*.42,H*.35);
      count = Math.round(Math.min(78000, 12200 + w*h*.029));
      gl.viewport(0,0,W,H);
      programs.forEach((program,i) => {
        gl.useProgram(program);
        gl.uniform2f(u[i].size,W,H);
        gl.uniform1f(u[i].logo,logo);
        gl.uniform1f(u[i].density,dpr*Math.min(1.22, .71 + logo/dpr*.00086));
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      for (let i=1;i<=2;i++) {
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,textures[i]);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i-1,gl.TEXTURE_2D,textures[i],0);
      }
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error("Ash surface unavailable");
      gl.disable(gl.BLEND);
      gl.useProgram(init);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    function draw(t) {
      gl.disable(gl.BLEND);
      gl.useProgram(layer);
      gl.uniform1f(u[1].time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (t<1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(ash);
        gl.uniform1f(u[2].time,t);
        gl.drawArrays(gl.POINTS,0,count);
      }
    }
    function destroy() {
      gl.deleteFramebuffer(fb);
      programs.forEach(program=>gl.deleteProgram(program));
      textures.forEach(tex=>gl.deleteTexture(tex));
      if(!gl.isContextLost())release?.loseContext();
    }
    try {
      init=build(vertex,prepare);
      layer=build(vertex,develop);
      ash=build(scatter,flake);
      const noise=new Uint8Array(256*256*4);
      let x=21857;
      for (let i=0;i<noise.length;i++){
        x ^= x<<13; x ^= x>>>17; x ^= x<<5;
        noise[i]=x>>>24;
      }
      for (let i=0;i<3;i++) {
        const texture=gl.createTexture();
        textures.push(texture);
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        if (i===0) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
        else {
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        }
      }
      u=programs.map(uniforms);
      return {resize,draw,destroy};
    } catch(error) {
      destroy();
      throw error;
    }
  }

  // The same surface can cross between native modal dialogs. A manual
  // popover keeps it in the top layer without moving focus out of the project.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active;
  function run({ host, next, swap, reveal, done, ready }) {
    active?.();
    const bridge = !!next;
    let switched = false, exposed = false, ended = false;
    let canvas, renderer, request, deadline, last, elapsed = 0, held = 0;
    let width, height, ratio;
    const events = new AbortController();
    const options = { signal: events.signal };
    function resize() {
      width = innerWidth;
      height = innerHeight;
      ratio = devicePixelRatio;
      const limit = Math.sqrt(3200000 / (width * height));
      renderer.resize(width, height, Math.min(ratio, 2, limit));
    }
    function cleanup() {
      events.abort();
      cancelAnimationFrame(request);
      clearTimeout(deadline);
      canvas?.remove();
      renderer?.destroy();
      active = null;
    }
    function commit(covered = false) {
      if (switched || !bridge || !host.open) return;
      switched = true;
      swap(covered);
    }
    function finish() {
      if (ended) return;
      ended = true;
      cleanup();
      commit();
      done?.();
    }
    if (reduced.matches || document.hidden || (bridge && !HTMLElement.prototype.showPopover)) {
      finish();
      return;
    }
    function mount() {
      canvas = document.createElement("canvas");
      try {
        renderer = makeRenderer(canvas);
        if (renderer) resize();
      } catch {
        renderer?.destroy();
        renderer = null;
      }
      if (!renderer) {
        canvas = document.createElement("canvas");
        renderer = makeAshFallback(canvas);
        resize();
      }
      canvas.dataset.ash = bridge ? "project" : "intro";
      canvas.setAttribute("aria-hidden", "true");
      canvas.addEventListener("webglcontextlost",finish,options);
      if (bridge) {
        canvas.popover = "manual";
        canvas.style.opacity = "0";
        document.body.append(canvas);
        canvas.showPopover();
        host.addEventListener("close", () => { if (!switched) finish(); }, options);
        next.addEventListener("close",finish,options);
        next.addEventListener("cancel",finish,options);
      } else {
        host.prepend(canvas);
      }
      renderer.draw(0);
    }
    // Allow a short, bounded pause before the first perforation if the
    // destination is still decoding. Never hold the visitor on a loader.
    function tick(now) {
      if (ended) return;
      try { render(now); } catch { finish(); }
    }
    function render(now) {
      const dt = last === undefined ? 0 : Math.max(0,now-last);
      last = now;
      if (bridge && !(switched ? next : host).open) return finish();
      if (width !== innerWidth || height !== innerHeight || ratio !== devicePixelRatio) resize();
      const waitAt = bridge ? 390 : 535;
      if (elapsed >= waitAt && ready && !ready() && held < (bridge ? 420 : 700)) {
        held += dt;
      } else elapsed += dt;
      // Spend more time on the mark than on the last few exposed pixels.
      const t = bridge ? elapsed / 1460 : elapsed < 1410 ?
        elapsed / 4100 : 1410/4100 + (elapsed-1410)/2770;
      if (t >= 1) return finish();
      if (bridge) {
        if (!switched && elapsed >= 190) {
          canvas.hidePopover();
          commit(true);
          if (!next.open) return finish();
          canvas.showPopover();
        }
        const a = Math.min(1,elapsed / 180);
        canvas.style.opacity = a*a*(3-2*a);
      } else {
        if (!exposed && t >= .287) {
          exposed = true;
          reveal();
        }
        host.style.setProperty("--ash-progress",String(t));
      }
      renderer.draw(t);
      request = requestAnimationFrame(tick);
    }
    active = finish;
    try {
      mount();
      deadline = setTimeout(finish,bridge ? 2550 : 4600);
      document.addEventListener("visibilitychange",finish,options);
      window.addEventListener("pagehide",finish,options);
      reduced.addEventListener("change",finish,options);
      request = requestAnimationFrame(tick);
    } catch {
      finish();
    }
    return finish;
  }
  window.ashTransition = run;

  // Standalone Canvas 2D path for machines without WebGL. Noise and wear are baked once.
  function makeAshFallback(canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const clamp = u => Math.max(0, Math.min(1, u));
    const path = new Path2D("M0 2h13l11 23L39 2h15L28 39h-9zM17 2h16l-9 14z");
    const pack = (r, g, b) => 0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
    let W, H, size, reach, paper, field, grain, image, pixels, ink, droplets, dust;
    function resize(w, h, dpr) {
      const scale = Math.min(dpr, Math.sqrt(1300000 / (w * h)));
      W = canvas.width = Math.max(1, Math.round(w * scale));
      H = canvas.height = Math.max(1, Math.round(h * scale));
      size = Math.min(W * .42, H * .35);
      reach = Math.hypot(W, H) * .5;
      let seed = 391;
      const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
      const tile = document.createElement("canvas");
      tile.width = tile.height = 256;
      const tc = tile.getContext("2d"), source = tc.createImageData(256, 256);
      for (let i = 0; i < source.data.length; i += 4) {
        source.data[i] = random() * 255;
        source.data[i + 3] = 255;
      }
      tc.putImageData(source, 0, 0);
      // Fractional octaves, with separate fine grain to keep the paper's tooth at 1 px.
      ctx.fillStyle = "#800000";
      ctx.fillRect(0, 0, W, H);
      for (let s = size * .55; s > 2; s *= .53) {
        ctx.globalAlpha = .81 * Math.pow(s / size, .77);
        const dx = random() * 80, dy = random() * 80;
        for (let x = -dx * s; x < W; x += 256 * s) {
          for (let y = -dy * s; y < H; y += 256 * s)
            ctx.drawImage(tile, x, y, s * 256, s * 256);
        }
      }
      ctx.globalAlpha = 1;
      const noise = ctx.getImageData(0, 0, W, H).data;
      ctx.clearRect(0, 0, W, H);
      ctx.setTransform(size / 54, 0, 0, size / 54, W / 2 - size * .5, H / 2 - size * 20.5 / 54);
      ctx.fill(path);
      ctx.resetTransform();
      const mask = ctx.getImageData(0, 0, W, H).data;
      image = ctx.createImageData(W, H);
      pixels = new Uint32Array(image.data.buffer);
      paper = new Uint32Array(W * H);
      field = new Float32Array(W * H);
      grain = new Uint8Array(W * H);
      ink = [];
      dust = [];
      droplets = Float32Array.from({length: W}, (_, x) =>
        size * (.022 + .012 * Math.sin(x * .29) + .011 * Math.sin(x * .11) + .005 * Math.sin(x * .62)));
      let far = 1;
      for (let y = 0, i = 0; y < H; ++y) for (let x = 0; x < W; ++x, ++i) {
        const u = (x - W / 2) / size, v = (y - H / 2) / size;
        const r = Math.sqrt(u * u + v * v) * size;
        const n = Math.max(-1.7, Math.min(1.7, (noise[i * 4] - 127) / 42));
        const g = random();
        grain[i] = g * 255;
        const shade = Math.max(3, 21 - r * 11 / reach + n * 2.6 + g * 7);
        paper[i] = pack(shade + 2, shade, shade - 2);
        const d = r + Math.min(size * .245, r * .38) * (n + .31 * u - .22 * v) + 2 * g;
        field[i] = Math.max(.1, d);
        far = Math.max(far, d);
        const a = mask[i * 4 + 3] / 255;
        const pull = a ? -.06 + .64 * u - .78 * v + n * .31 + .075 * g : 0;
        const loss = a ? .5 + .5 * pull / Math.sqrt(.09 + pull * pull) : 0;
        if (a) ink.push({ i, a, loss, tint: 1 - .28 * v + .115 * n + .23 * (g - .5) });
        if (random() < (a ? 1600 / (size * size) : 3200 / (W * H))) {
          dust.push({x, y, birth: a ? .18 + (.08 + loss * .88) * .28 : -(i + 1), r: .66 + random() ** 3 * 2.55,
            drift: random(), life: .095 + .14 * random(), gold: random() < .08});
        }
      }
      reach = far + 1;
      for (const p of dust) if (p.birth < 0) p.birth = .31 + Math.sqrt(field[-p.birth - 1] / reach) * .59;
    }
    function draw(t) {
      if (!image) return;
      if (t >= 1) { ctx.clearRect(0, 0, W, H); return; }
      pixels.set(paper);
      const light = .24 + .76 * clamp(t / .13);
      if (t < .46) for (const m of ink) {
        const f = m.loss * .88 + .12 - (t - .18) / .28;
        if (f <= 0) continue;
        const i = m.i + W * Math.floor(droplets[m.i % W] * (1 - clamp(f * 7.7)) ** 2);
        const c = light * m.a * m.tint * clamp(f * 8);
        const k = 23 * (1 - m.a) + Math.max(0, 1 - Math.abs(f * 26 - 1)) * 98;
        pixels[i] = pack(Math.min(255, 254 * c + k), Math.min(240, 221 * c + k), 7 + 21 * c + k * .8);
      }
      if (t > .31) {
        const radius = reach * clamp((t - .31) / .59) ** 2;
        const rim = size * .064 + 3;
        for (let i = 0; i < field.length; ++i) {
          const d = field[i] - radius;
          if (d < 0) pixels[i] = 0;
          else if (d < rim) {
            const g = grain[i] / 255, u = d / rim;
            const ash = 9 + (61 + 112 * g) * (1 - u) ** 2 * (1 - u);
            const heat = Math.max(0, 1 - Math.abs(d / rim - .095) * 9) * (46 + 37 * g);
            pixels[i] = pack(Math.min(255, ash + heat), ash * .95 + heat * .38, ash * .9);
          }
        }
      }
      ctx.putImageData(image, 0, 0);
      for (const p of dust) {
        const k = (t - p.birth) / p.life;
        if (k <= 0 || k >= 1) continue;
        const s = p.r * (1 - k), d = p.drift;
        const x = p.x + (d - .27) * k * size * .42 + 5 * Math.sin(k * 8 + d * 20);
        const y = p.y - size * (.1 + d * .44) * k * (1 - k * .34);
        ctx.globalAlpha = .93 * (1 - k * k) * clamp((1 - t) * 12);
        ctx.fillStyle = p.gold ? "#dba677" : d > .36 ? "#cec5b7" : "#756f65";
        ctx.fillRect(x, y, s * 1.4, s * (.4 + Math.abs(Math.sin(14 * k))));
      }
      ctx.globalAlpha = 1;
    }
    function destroy() {
      paper = field = grain = image = pixels = ink = droplets = dust = null;
    }
    return { resize, draw, destroy };
  }
})();
