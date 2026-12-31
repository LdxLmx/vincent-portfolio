(() => {
  const dialog = document.querySelector("#gaia");
  const find = selector => dialog.querySelector(selector);
  const pages = find(".ga-pages");
  const info = find(".ga-info");
  const pill = find(".ga-pill");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const english = () => document.documentElement.lang === "en";
  // Coordinates on the 1672 × 941 engraved plate; portrait positions are percentages.
  const systems = [
    ["02_HEPHAESTUS", 439,215,112, 30,10, "编写、调试和构建软件。", "Writes, debugs and builds software."],
    ["06_ARTEMIS", 1340,188,117, 70,10, "标出屏幕上的目标，引导桌面操作。", "Highlights controls and guides desktop actions."],
    ["03_AETHER", 212,451,120, 15,30, "识别语音，按需感知屏幕内容。", "Transcribes speech and reads the screen on request."],
    ["07_ELEUTHIA", 1443,451,121, 85,30, "管理长期记忆、语料和本地存储。", "Manages long-term memory, speech data and local storage."],
    ["09_HADES", 525,451,88, 13,51, "审查操作权限，必要时紧急停止任务。", "Checks permissions and can halt a task in an emergency."],
    ["08_APOLLO", 1148,451,89, 87,51, "检索网络资料，返回摘要和来源。", "Searches the web and returns summaries with sources."],
    ["04_POSEIDON", 356,747,116, 19,72, "处理音视频转码、字幕和导出。", "Transcodes media, extracts subtitles and exports files."],
    ["05_DEMETER", 639,681,85, 81,72, "把口述想法整理成笔记、草稿和待办。", "Turns spoken ideas into notes, drafts and tasks."],
    ["01_MINERVA", 1277,710,134, 50,84, "计划让任务在不同设备间接续。", "Planned handoff of tasks between devices."],
  ];

  const bench=dialog.workbench, finale=dialog.finale;
  const stage = find(".ga-stage"), map = find(".ga-map"), desk = find(".ga-desk");
  const chart = find(".ga-chart"), traveler = find(".ga-traveler"), earth = find(".ga-earth");
  const rails = find(".ga-rails"), compass = find(".ga-compass"), routes = find(".ga-routes");
  const sky = find(".ga-sky"), sheet = find(".ga-document"), mini = find(".ga-mini");
  const hint=find("#ga-caption");
  const wave = pill.querySelector("path"), caption = find("#ga-caption .ga-active");
  const canvas = find(".ga-dust"), ctx = canvas.getContext("2d");
  const mapCopy = [...map.querySelectorAll(".ga-title,.ga-bottom")];
  const deskCopy = [...desk.querySelectorAll(".ga-title,.ga-bottom")];
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = (n,a,b) => {
    const u = clamp((n-a)/(b-a));
    return u*u*(3-2*u);
  };
  const tau = Math.PI*2;
  const move = (x,y) => 'translate('+x+'px,'+y+'px)';
  const ink = (el,alpha,transform) => {
    el.style.opacity = alpha;
    el.style.transform = transform;
  };
  let frame=0, last=0, time=0, opening=0, closing=false, origin, position, current;
  let goal=0, p=0, geometry, flightControl=null, selectedAt=0, active=false;
  let expansion=0, startSize=0, changedAt=-1000, spokenAt=0, speech=[], printed=0;
  let mx=0, my=0, dx=0, dy=0, stars=[], rings=[];
  const canAnimate = () => dialog.open && !document.hidden && !reduce.matches;
  const nodes = [];

  function describe(node) {
    if (node === current) return;
    current?.classList.remove("is-active");
    current = node;
    info.firstElementChild.hidden = !!node;
    info.lastElementChild.hidden = !node;
    if (node) {
      node.classList.add("is-active");
      const data = systems[Number(node.dataset.index)];
      info.lastElementChild.textContent = data[0].slice(3) + " · " + data[english() ? 7 : 6];
      selectedAt = time;
    }
    if (canAnimate()) info.animate([{opacity:.15,translate:"0 4px"},{opacity:1,translate:"0 0"}],{duration:210});
    if (reduce.matches && dialog.open) draw();
  }
  const chapters = [
    ["01","星图中枢","Star Hub"],
    ["02","Prism","Prism"],
    ["03","快捷对话","Quick Chat"],
    ["04","工作空间","Workbench"],
    ["05","ARTEMIS","ARTEMIS"],
    ["06","系统协作","Systems"],
  ];
  const nav = find(".ga-nav");
  const railButtons = chapters.map(([num,zh,enName], i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = '<i></i><span></span>';
    btn.onclick = () => go(i);
    nav.append(btn);
    return btn;
  });
  let activeChapter = -1, prevHash = "#catalog";
  function updateRail(step, force = false) {
    const idx = Math.max(0, Math.min(5, Math.round(step)));
    if (!force && idx === activeChapter) return;
    activeChapter = idx;
    railButtons.forEach((btn, i) => {
      const [num, zh, enName] = chapters[i];
      const name = english() ? enName : zh;
      btn.title = `${num} · ${name}`;
      btn.setAttribute("aria-label", `${num} ${name}`);
      btn.querySelector("span").textContent = `${num} ${name}`;
      if (i === idx) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
    if (dialog.open && !closing) {
      const targetHash = "#gaia-0" + (idx + 1);
      if (location.hash !== targetHash) history.replaceState(null, "", targetHash);
    }
  }
  systems.forEach(([id,x,y,size,px,py], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ga-node" + (id === "01_MINERVA" ? " ga-planned" : "");
    button.dataset.index = index;
    button.style.cssText = `--x:${x/1672*100}%;--y:${y/941*100}%;--diameter:${size/1672*100}%;--px:${px}%;--py:${py}%`;
    button.innerHTML = `<img alt="" loading="lazy" src="assets/gaia/${id}.png">
      <span>${id.slice(3)}${index===8 ? '<small lang="zh-CN">规划中 · 跨设备协同</small><small lang="en">Planned · Cross-device</small>' : ''}</span>`;
    button.onpointerenter = e => { if(e.pointerType==="mouse" && p<.26) describe(button); };
    button.onpointerleave = e => {
      if(e.pointerType==="mouse" && current===button) describe(find(".ga-node:focus-visible"));
    };
    button.onfocus = button.onclick = () => describe(button);
    button.onblur = () => { if (current===button) describe(null); };
    find(".ga-nodes").append(button);
    const path = document.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("pathLength","1");
    path.setAttribute("stroke-dasharray","1");
    const dot = document.createElementNS(path.namespaceURI,"circle");
    dot.setAttribute("fill","var(--ochre)");
    routes.append(path,dot);
    nodes.push({button,path,dot});
  });

  // Rebuild the printed scales only after a change of plate size.
  function dial(r,count) {
    let ticks = "";
    for(let i=0;i<count;i++) {
      const a=tau*i/count, x=Math.cos(a), y=Math.sin(a);
      const l=r*(i%12===0?.046:i%3===0?.023:.011);
      ticks += `M${r*x},${r*y}l${-l*x},${-l*y}`;
    }
    return `<g><circle r="${r}"/><path d="${ticks}" opacity=".83"/></g>`;
  }
  function measure() {
    if (!dialog.open) return;
    const w=stage.clientWidth, h=stage.clientHeight;
    const pivot=find(".ga-pivot");
    const chartRect=chart.getBoundingClientRect(), view=stage.getBoundingClientRect();
    const cx=pivot.offsetLeft, cy=pivot.offsetTop, d=pivot.offsetWidth;
    const r=d/2;
    // All endpoints use untransformed layout coordinates in the sticky stage.
    // Ignore the entrance FLIP scale when ResizeObserver fires mid-aperture.
    const x=(chartRect.left-view.left)*w/view.width+cx;
    const y=(chartRect.top-view.top)*h/view.height+cy;
    const demo=find(".ga-demo");
    geometry={w,h,x,y,d,cx,cy,slot:demo.offsetTop+29,travel:(pages.scrollHeight-pages.clientHeight)/5};
    traveler.style.width=d+"px";
    const thin=Math.max(.6, d/360);
    rails.innerHTML=`<g opacity=".85">${dial(2.36*r,144)}${dial(1.94*r,96)}</g>
      <circle r="${r*1.65}" opacity=".82"/><circle r="${r*1.34}" opacity=".72" stroke-dasharray="5 3"/>
      <circle r="${r*1.09}"/>`;
    rails.setAttribute("stroke-width",thin);
    rings=[...rails.firstChild.children];
    let rose="";
    for(let i=0;i<16;i++) {
      const major=i%4===0, reach=major?1.67:1.37;
      const length=(reach-1.05)*r, half=r*(major?.079:.038);
      rose+=`<g transform="rotate(${i*22.5})">
        <path d="M0 ${-r*reach}V${-r*(major?1.84:2.53)}" opacity=".62"/>
        <path d="M-${half} ${-r*1.05}l${half} ${-length}l${half} ${length}z" fill="#fff1d2"/>
        <path d="M0 ${-r*reach}v${length}h${half}z" fill="#e98623" opacity=".78"/></g>`;
    }
    compass.innerHTML=rose+["N","S"].map((v,i)=>`<text x="0" y="${(i?1:-1)*r*2.07}" dominant-baseline="central" text-anchor="middle" font-family="Georgia,serif" font-size="${Math.max(12,r*.18)}" stroke="#f6e6c9" stroke-width="5" paint-order="stroke" fill="#9e3012">${v}</text>`).join("");
    compass.setAttribute("stroke-width",thin);
    for (const n of nodes) {
      n.x=n.button.offsetLeft-cx; n.y=n.button.offsetTop-cy;
      n.start=r/Math.hypot(n.x,n.y);
      n.path.setAttribute("d",`M${n.x*n.start} ${n.y*n.start}L${n.x} ${n.y}`);
    }
    routes.style.transform=move(cx,cy);
    const scale=Math.min(2,devicePixelRatio);
    canvas.width=w*scale;canvas.height=h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    let seed=84;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    stars=Array.from({length:Math.min(210,Math.round(w*h/5400))},(_,i)=>({
      x:random()*w,y:random()*h,a:random()*tau,s:(i%10===0?4.6:.7)+random()*1.1
    }));
    pages.scrollTop=goal*geometry.travel;
    bench.position(Math.min(p,3),geometry,true);
    draw();
  }

  function dust(t) {
    const {w,h}=geometry;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle="#b54b0c";
    for(const s of stars) {
      const x=s.x+Math.sin(t*.00019+s.a)*5, y=s.y+Math.cos(t*.00023+s.a)*4;
      if(y<.115*h || y>.89*h || (x<w*.24 && y<h*.27)) continue;
      const a=.65+.34*Math.sin(t*.0015+s.a*5);
      ctx.globalAlpha=a*(1-.85*smooth(p,.58,1));
      ctx.beginPath();
      if(s.s>3) {
        const size=s.s*(.7+a*.48);
        for(let i=0;i<8;i++){
          const r=size*(i%2?.17:1);
          ctx.lineTo(x+Math.cos(i*tau/8)*r,y+Math.sin(i*tau/8)*r);
        }
      } else ctx.arc(x,y,s.s*.74,0,tau);
      ctx.fill();
    }
  }

  // A short ephemeris on the same paper ties the receding dial to the capsule.
  // These ellipses follow the globe, so reversing scroll retraces the same curve.
  function ephemeris(gx,gy,diameter) {
    const amount=smooth(p,.22,.47)*(1-smooth(p,.55,.76));
    if(amount<=0) return;
    const {w,h}=geometry;
    const a=Math.min(w*.34,h*.37), b=a*.285;
    ctx.save();
    ctx.translate(gx,gy);
    ctx.rotate(-.40);
    ctx.strokeStyle=ctx.fillStyle="#c4521f";
    ctx.lineWidth=1;
    for(let j=0;j<3;j++) {
      const size=.60+j*.31;
      ctx.globalAlpha=amount*(j===1?.91:.57);
      ctx.setLineDash(j===2?[3,6]:[]);
      ctx.beginPath();
      ctx.ellipse(0,0,a*size,b*size,0,0,tau);
      ctx.stroke();
      const angle=tau*(j/3+p*.42)+time*.00011;
      const x=a*size*Math.cos(angle),y=b*size*Math.sin(angle);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x,y,j===1?4:2.5,0,tau);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x,y,j===1?8:5,0,tau);
      ctx.stroke();
    }
    ctx.globalAlpha=.54*amount;
    ctx.rotate(.4);
    const radius=diameter*.64;
    ctx.beginPath();
    for(let i=0;i<72;i++) {
      const angle=tau*i/72+p*.65, c=Math.cos(angle), s=Math.sin(angle);
      const l=(i%6===0?8:3)+radius;
      ctx.moveTo(radius*c,radius*s);
      ctx.lineTo(l*c,l*s);
    }
    ctx.stroke();
    ctx.restore();
  }

  function plot(t,entry) {
    const {cx,cy,d}=geometry;
    const fade=1-smooth(p,.025,.45), spread=smooth(p,0,.56);
    const launch=smooth(entry,0,.55);
    const zoom=(.65+.35*launch)*(1+spread*1.76);
    ink(rails,launch*(1-smooth(p,.34,.77)),move(cx,cy)+' scale('+zoom+') rotate('+(spread*32-14*(1-launch))+'deg)');
    rings[0].style.transform='rotate('+t*.0016+'deg)';
    rings[1].style.transform='rotate('+(-t*.0021)+'deg)';
    ink(compass,launch*(1-smooth(p,.1,.41)),move(cx+dx*2,cy+dy*2)+' rotate('+(dx*1.75)+'deg) scale('+(1+spread*.32)+')');
    for(const [i,n] of nodes.entries()) {
      const show=smooth(entry,.29+i*.044,.64+i*.044);
      const reveal=smooth(entry,.13+i*.024,.49+i*.024);
      const hot=current===n.button;
      const pulse=hot?clamp((time-selectedAt)/640):((t/5600+i*.239)%1);
      const power=hot ? 1 : (current ? .34 : .76);
      const offset=.48*spread-.25*(1-show);
      ink(n.button,show*fade,move(n.x*offset,n.y*offset)+' scale('+(.68+.32*show)+')');
      n.path.style.strokeDashoffset=1-reveal;
      n.path.style.opacity=fade*power;
      n.path.style.transform='scale('+(1+.48*spread)+')';
      n.path.style.strokeWidth=hot?2:Math.max(.72,d/285);
      n.path.style.stroke=hot?"#b63012":"#b04f12";
      const u=mix(n.start,1,pulse)*(1+.48*spread);
      n.dot.setAttribute("r",hot?4.2:2.15);
      ink(n.dot,reduce.matches?0:fade*power*reveal*Math.sin(pulse*Math.PI),move(n.x*u,n.y*u));
    }
    const visible=smooth(entry,.55,1)*(1-smooth(p,0,.29));
    mapCopy.forEach(el=>ink(el,visible,move(0,13*(1-visible))));
  }

  function startTranscript() {
    const text=english()?caption.dataset.en:caption.dataset.zh;
    let at=0;
    speech=Array.from(text,letter=>{
      at+= (english()?42:116) + (letter===" "?64:0) + 17*Math.sin(at);
      return {at,letter};
    });
    caption.setAttribute("aria-label",text);
    printed=-1;
    spokenAt=time;
  }

  function listen() {
    startSize=expansion;
    active=!active;
    pill.setAttribute("aria-pressed",String(active));
    changedAt=time;
    if(active) startTranscript();
    if(!canAnimate()) draw();
  }
  pill.onclick=listen;
  find(".language").addEventListener("click",()=>{
    if (!dialog.open) return;
    if(active) startTranscript();
    if(current) {
      const data=systems[Number(current.dataset.index)];
      info.lastElementChild.textContent=data[0].slice(3)+" · "+data[english()?7:6];
    }
    updateRail(activeChapter < 0 ? 0 : activeChapter, true);
    measure();
  });

  function voice(t) {
    const elapsed=time-spokenAt;
    const count=reduce.matches?speech.length:speech.filter(s=>s.at<=elapsed).length;
    if(printed!==count) {
      printed=count;
      caption.textContent=speech.slice(0,count).map(s=>s.letter).join("");
    }
    const phase=t/235;
    let path="";
    for(let x=0;x<=80;x+=.8) {
      const a=Math.sin(Math.PI*x/80);
      const envelope=a*(7+3*Math.sin(phase+x*.1)+2*Math.cos(phase*2.1-x*.095));
      const y=18+envelope*(Math.sin(x*.72-phase*3)+.32*Math.sin(x*1.33+phase*2)+.22*Math.cos(x*.43+phase));
      path+=(x?"L":"M")+x.toFixed(1)+" "+y.toFixed(2);
    }
    wave.setAttribute("d",path);
    sheet.style.setProperty("--signal",String(.46+.27*Math.cos(phase*.7)));
  }

  // The globe stays in stage coordinates. Only the slot is empty in the capsule.
  function compose(t) {
    const {x,y,d,w,h,slot}=geometry;
    const flight=smooth(p,.12,.82), bend=Math.sin(Math.PI*flight);
    const unfold=smooth(p,.55,.9), paper=smooth(p,.55,.98);
    const age=clamp((time-changedAt)/500);
    const spring=age===1||reduce.matches?1:1-Math.exp(-6*age)*Math.cos(age*8.2);
    expansion=mix(startSize,Number(active),spring);
    const pin=bench.position(Math.min(p,3),geometry);
    const listenMix=mix(expansion,1,smooth(p,1,1.115));
    const handoff=smooth(p,1.105,1.17);
    const size=28+6*listenMix, width=148+96*listenMix;
    wave.parentNode.style.opacity=smooth(expansion,.59,.99);
    pill.style.width=width+"px";
    pill.style.height=(44+14*listenMix)+"px";
    mini.style.width=size+"px";
    const target=w/2-width/2+23+size/2;
    const gx=mix(mix(x,target,flight)+bend*w*.055,pin.x,handoff);
    const gy=mix(mix(y,slot,flight)+bend*h*.038,pin.y,handoff);
    const diameter=mix(mix(d,size,flight),pin.size,handoff);
    const scale=diameter/d;
    ephemeris(gx,gy,diameter);
    traveler.style.transform=move(gx-diameter/2,gy-diameter/2)+' scale('+scale+')';
    earth.style.transform='rotate('+(Math.sin(t*.00028)*4.2+flight*21)+'deg)';
    traveler.style.setProperty("--orbit",smooth(p,.19,.52)*(.89+.1*Math.sin(t*.0028)));
    traveler.style.setProperty("--tilt",(-44+flight*19+Math.sin(t*.001)*6)+"deg");
    traveler.style.setProperty("--orbit-width",Math.max(1,diameter*.006)/scale+"px");
    const landscape=smooth(p,.26,.81);
    ink(sky,landscape,'scale('+(1.28-.28*landscape)+') rotate('+(landscape-1)*4+'deg)');
    const retreat=smooth(p,1.14,1.92), fade=1-smooth(p,1.1,1.46);
    const rise=(1-paper);
    sheet.style.filter=retreat?'blur('+retreat*3+'px) brightness('+(1-.045*retreat)+')':'none';
    ink(sheet,paper*(1-.56*retreat)*(1-smooth(p,2,2.48)),move(0,h*.33*rise)+' scale('+(1-rise*.09-retreat*.04)+')');
    desk.style.opacity=p>.54?1:0;
    deskCopy.forEach(el=>ink(el,paper*fade,move(0,rise*16)));
    pill.style.transformOrigin=(target-w/2+width/2)+"px center";
    ink(pill,unfold*(1-handoff),'scale('+(.16+.84*unfold)+','+(.65+.35*unfold)+')');
    pill.style.borderColor='rgba(192,78,22,'+(.85+.13*Math.sin(t*.0028))+')';
    hint.style.opacity=smooth(p,.83,1)*fade;
    if(active && p>.54 && p<1.18) voice(t);
    else sheet.style.setProperty("--signal","0");
  }

  function draw() {
    if(!geometry || !dialog.open) return;
    const t=reduce.matches?0:time;
    const entry=reduce.matches?1:clamp((time-opening)/750);
    map.inert=p>=.52;
    desk.inert=p<.52 || p>=1.5;
    if (p<.78) plot(t,entry);
    map.style.visibility=p<.78?"visible":"hidden";
    dust(t);
    compose(t);
    finale.draw(p,geometry,t);
    updateRail(p);
    if(flightControl && p===flightControl.end) {
      if(p>=4) finale.focus(p);
      else if(p>=2) bench.focus(p);
      else (p?pill:find(".ga-back")).focus({preventScroll:true});
      flightControl=null;
    }
  }
  function animateGaia(now) {
    frame=0;
    if(!canAnimate()) return;
    const dt=last?Math.min(100,now-last):16;
    last=now;
    time+=dt;
    dx+=(mx-dx)*(1-Math.exp(-dt/145));
    dy+=(my-dy)*(1-Math.exp(-dt/145));
    if (flightControl) {
      const {from, end, began, duration} = flightControl;
      const u = smooth(time-began,0,duration);
      p = goal = mix(from,end,u);
      pages.scrollTop = p * geometry.travel;
    } else {
      p+=(goal-p)*(1-Math.exp(-dt/110));
      if(Math.abs(goal-p)<.0005) p=goal;
    }
    draw();
    if(canAnimate()) frame=requestAnimationFrame(animateGaia);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=frame=0;
    if(!dialog.open || document.hidden) return;
    if(reduce.matches) {
      p=flightControl?.end ?? Math.round(goal);
      if(flightControl) pages.scrollTop=p*geometry.travel;
      draw();
    } else frame=requestAnimationFrame(animateGaia);
  }
  document.addEventListener("visibilitychange",sync);
  reduce.addEventListener("change",sync);
  const observer=new ResizeObserver(measure);
  pages.addEventListener("scroll",()=>{
    if(!dialog.open || !geometry || flightControl) return;
    goal=Math.max(0,Math.min(5,pages.scrollTop/geometry.travel));
    if(Math.abs(goal-Math.round(goal))<.001) goal=Math.round(goal);
    if(reduce.matches) sync();
  },{passive:true});
  dialog.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse" || !geometry) return;
    mx=e.clientX/geometry.w*2-1; my=e.clientY/geometry.h*2-1;
  });

  function go(step) {
    const end=Math.max(0,Math.min(5,step));
    flightControl={from:p,end,began:time,duration:440+360*Math.abs(end-p)};
    if(reduce.matches) sync();
  }
  // Let wheel and finger input take over even midway through a button move.
  for (const event of ["wheel","touchstart"]) {
    pages.addEventListener(event,()=>{ flightControl=null; },{passive:true});
  }
  find(".ga-next").onclick=()=>go(1);
  find(".ga-chat-next").onclick=()=>go(2);
  find(".ga-prev").onclick=()=>go(0);
  dialog.addEventListener("keydown",e=>{
    if(e.target.matches("input[type=range]"))return;
    if(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if(["ArrowDown","ArrowUp","ArrowRight","ArrowLeft","PageUp","PageDown","Home","End"].includes(e.key)) {
      e.preventDefault();
      const from=flightControl?.end ?? Math.round(goal);
      const forward=["ArrowDown","ArrowRight","PageDown"].includes(e.key);
      go(e.key==="Home"?0:e.key==="End"?5:from+(forward?1:-1));
    }
  });

  let iris, anchor;
  function aperture(out) {
    const {w,h}=geometry;
    const ax=anchor.x*w, ay=anchor.y*h;
    const radius=Math.hypot(Math.max(ax,w-ax),Math.max(ay,h-ay));
    const clip=r=>'circle('+r+'px at '+ax+'px '+ay+'px)';
    const small={clipPath:clip(anchor.radius),transform:"scale(.86)",opacity:out?0:.45};
    const full={clipPath:clip(radius+2),transform:"scale(1)",opacity:1};
    dialog.style.transformOrigin=ax+'px '+ay+'px';
    iris?.cancel();
    iris=dialog.animate(out?[full,small]:[small,full],{
      duration:out?280:475, easing:out?"cubic-bezier(.46,.04,.79,.35)":"cubic-bezier(.2,.78,.2,1)",
      fill:out?"forwards":"none"
    });
  }

  dialog.showProject=(source, initialStep=0, covered=false)=>{
    if(dialog.open) {
      if(initialStep !== undefined) go(initialStep);
      return;
    }
    const step = Math.max(0, Math.min(5, Math.round(initialStep || 0)));
    prevHash = location.hash && !/^#gaia/i.test(location.hash) ? location.hash : "#catalog";
    const rect=source ? source.getBoundingClientRect() : {left:innerWidth/2,top:innerHeight/2,width:120,height:120};
    anchor={x:clamp((rect.left+rect.width/2)/innerWidth),y:clamp((rect.top+rect.height/2)/innerHeight),radius:Math.max(24,rect.height*.39)};
    origin=source || null;
    position={top:scrollY,left:scrollX,behavior:"instant"};
    closing=false;
    activeChapter=-1;
    current?.classList.remove("is-active");
    current=null;
    info.firstElementChild.hidden=false;
    info.lastElementChild.hidden=true;
    active=false;
    pill.setAttribute("aria-pressed","false");
    time=mx=my=dx=dy=0;
    goal=p=step;
    expansion=startSize=0;
    flightControl=null;
    changedAt=-1000;
    opening=(reduce.matches || step>0)?-750:(covered?340:185);
    bench.start(go);
    finale.start(go,leave);
    dialog.showModal();
    pages.scrollTop=sheet.scrollTop=0;
    desk.inert=step!==1;
    map.inert=step!==0;
    measure();
    if(step>0) {
      pages.scrollTop=step*geometry.travel;
      draw();
    }
    updateRail(step, true);
    observer.observe(stage);
    if(canAnimate() && source && !covered) aperture(false);
    sync();
  };
  function leave() {
    if(closing) return;
    closing=true;
    if(!canAnimate()) return dialog.close();
    aperture(true);
    iris.onfinish=()=>dialog.close();
  }
  find(".ga-back").onclick=leave;
  dialog.addEventListener("cancel",e=>{e.preventDefault(); leave();});
  dialog.addEventListener("close",()=>{
    sync();
    finale.close();
    observer.disconnect();
    iris?.cancel();
    iris=null;
    geometry=null;
    if(/^#gaia/i.test(location.hash)) history.replaceState(null, "", prevHash);
    origin?.focus({preventScroll:true});
    window.scrollTo(position);
  });
  function openFromHash() {
    const m = location.hash.match(/^#gaia(?:-0?([1-6]))?$/i);
    if (!m) return;
    const step = m[1] ? Number(m[1]) - 1 : 0;
    const trigger = [...document.querySelectorAll(".rows .entry")].find(b => b.textContent.includes("GAIA")) || null;
    dialog.showProject(trigger, step);
  }
  addEventListener("hashchange", openFromHash);
  requestAnimationFrame(() => requestAnimationFrame(openFromHash));
})();
