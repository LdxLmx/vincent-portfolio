// One local prototype session shared by Prism and Workbench. No filesystem or shell calls.
(() => {
  const dialog=document.querySelector("#gaia");
  const root=dialog.querySelector(".wb");
  const q=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const en=()=>document.documentElement.lang==="en";
  const tr=(zh,eng)=>en()?eng:zh;
  const agenda=[
    ["回顾写作中断的场景","Review interruptions while writing"],
    ["演示语音记录与光标保持","Test dictation and caret position"],
    ["确定字幕避让规则与验收标准","Agree on caption placement rules"]
  ];
  const plan=[
    ["记录切回文稿后的停顿时长","Time the return to writing"],
    ["对比口述前后的光标位置","Compare caret positions"],
    ["检查窄屏与长字幕的遮挡情况","Check long captions on narrow screens"]
  ];
  const queue=[
    ["补充测试","Add tests","覆盖长字幕与窗口缩放。","Cover long captions and resizing."],
    ["更新文档","Update docs","记录 Prism 的焦点与避让规则。","Document focus and caption rules."]
  ];
  const patch=[
    "@@ -18,1 +18,3 @@",
    "- panel.makeKeyAndOrderFront(nil)",
    "+ panel.becomesKeyOnlyIfNeeded = true",
    "+ panel.orderFrontRegardless()",
    "+ placeCaption(avoiding: caretRect)"
  ];
  const status={
    wait:["等待批准","Awaiting approval"], once:["已允许一次 · 测试通过","Allowed once · Tests passed"],
    trust:["会话内已信任 · 测试通过","Trusted for session · Tests passed"],
    deny:["已拒绝 · 测试未执行","Denied · Tests skipped"],
    undone:["改动已撤销","Changes undone"]
  };
  let state, timer, goto, lastWide, page, lastProgress, modeExit;
  const modeBtns=all("[data-mode]");
  function mark(key,value){
    all("button[data-"+key+"]").forEach(b=>b.setAttribute("aria-pressed",b.dataset[key]===String(value)));
  }
  function enter(el,x=0) {
    if(reduced.matches || !dialog.open || !el) return;
    el.animate([{opacity:.16,transform:"translate("+x+"px,7px)"},{opacity:1,transform:"none"}],
      {duration:350,easing:"cubic-bezier(.19,.75,.27,1)"});
  }
  function rows(list,lang) {
    return list.map((pair,i)=>'<li data-n="0'+(i+1)+'">'+pair[+lang]+'</li>').join("");
  }
  function artifact(){
    mark("art",state.art);
    const test=state.art==="plan";
    q(".wb-paper b").textContent=test?tr("验证方案","Test plan"):state.lang?"Tomorrow’s agenda":"明日会议提纲";
    q(".wb-paper ol").innerHTML=rows(test?plan:agenda,test?en():state.lang);
  }
  function outline() {
    q(".wb-answer b").textContent=state.lang?"Tomorrow’s agenda":"明日会议提纲";
    q(".wb-list").innerHTML=rows(agenda,state.lang);
    q('[data-preset="language"]').textContent=state.lang?tr("切换中文提纲","Chinese outline"):tr("切换英文提纲","English outline");
    artifact();
  }
  function response(){
    if(state.reply==="actions") return tr("行动项：设计组核对字幕位置，工程组验证光标保持。明天会上对照录屏复查。","Actions: Design checks captions. Engineering verifies focus. Review both recordings tomorrow.");
    if(state.reply==="language") return state.lang? "Agenda ready in English. Three items, 15 minutes.":"中文提纲已整理好，共三项，预计 15 分钟。";
    return "";
  }
  function preset(action){
    clearInterval(timer);
    if(action==="code") {
      if(lastWide) switchMode("engineering");
      else { state.mode="engineering"; state.pane="chat"; goto(3); }
      return;
    }
    if(action==="language") state.lang=!state.lang;
    state.reply=action;
    state.art=action==="actions"?"plan":"agenda";
    outline();
    const el=q(".wb-reply"), flow=q(".wb-flow.wb-k");
    enter(q(".wb-read"));enter(q(".wb-answer"));enter(q(".wb-paper"),14);
    const text=response();
    let index=reduced.matches?text.length:0;
    function type(){
      el.textContent=text.slice(0,++index);
      flow.scrollTop=flow.scrollHeight;
      if(index>=text.length) clearInterval(timer);
    }
    if(index===0) timer=setInterval(type,en()?22:40);
    type();
  }
  function diff(){
    return state.undone?tr("无待审改动","No pending changes"):patch.map((line,i)=>i===0?line:'<span class="wb-'+(i===1?"minus":"plus")+'">'+line+'</span>').join("");
  }
  function context(){
    mark("source",state.source);
    mark("monitor",state.monitor);
    const dir=["GAIA","Studio_Workspace",tr("未关联对话","Unlinked")][state.project];
    q(".wb-source").innerHTML=state.source==="diff"?'<pre class="wb-patch">'+diff()+'</pre>':
      "⌄ "+dir+"/\n  ├─ Sources/\n  │  └─ Prism/\n  │     └─ PrismPanel.swift"+(state.undone?"":"  M")+"\n  ├─ Tests/\n  │  └─ PrismPanelTests.swift\n  └─ Package.swift";
    const monitor=q(".wb-monitor");
    if(state.monitor==="terminal") {
      monitor.textContent="$ swift test --filter PrismPanelTests\n"+tr(...status[state.gate])+
        (["once","trust"].includes(state.gate)?"\n✓ focusRetention\n✓ captionPlacement\n2 tests · 0 failures":"");
    } else {
      monitor.innerHTML=["VAD","ASR","Router","TTFT","Tool","TTS"].map((name,i)=>{
        const ms=[74,182,26,286,400,148][i];
        return '<div class="wb-meter"><span>'+name+'</span><i style="--v:'+ms/4+'%"></i>'+ms+' ms</div>';
      }).join("");
    }
  }
  function engineering(){
    const undone=state.undone;
    q(".wb-tool-status").textContent=undone?tr(...status.undone):tr("已完成 · 0.8s","Done · 0.8s");
    q(".wb-count").hidden=undone;
    q(".wb-undo").textContent=undone?tr("恢复改动","Restore"):tr("撤销改动","Undo");
    q(".wb-patch").innerHTML=diff();
    q(".wb-decisions").hidden=state.gate!=="wait";
    q(".wb-result").innerHTML=state.gate==="wait"?"":tr(...status[state.gate])+
      (undone?"":'<button data-gate="wait">'+tr("重新演示","Replay")+"</button>");
    context();
  }
  function pending(){
    const items=q(".wb-items"), detail=q(".wb-queue-detail");
    items.innerHTML=state.items.map((n,i)=>'<button data-item="'+n+'">'+(i+1)+'　'+tr(...queue[n])+'</button>').join("")||
      '<button data-queue="reset">'+tr("恢复示例队列","Reset queue")+"</button>";
    mark("item",state.selected);
    detail.innerHTML=state.selected===null?"":tr(...queue[state.selected].slice(2))+
      '<button data-queue="first">'+tr("插队","Move first")+'</button><button data-queue="remove">'+tr("移除","Remove")+"</button>";
  }
  function project(){
    mark("project",state.project);
    q(".wb-scope").textContent=[tr("项目记忆 · GAIA","Memory · GAIA"),tr("项目记忆 · Studio","Memory · Studio"),tr("仅当前会话","This session only")][state.project];
    context();
  }
  function pane(){
    root.dataset.pane=state.pane;
    mark("pane",state.pane);
  }
  function showMode(animate=true){
    const next=lastWide?state.mode:"knowledge";
    root.dataset.mode=next;
    mark("mode",next);
    pane();
    if(animate) {
      enter(q(".wb-center"),-12);
      enter(q(next==="knowledge"?".wb-art":".wb-dev"),28);
    }
  }
  function switchMode(mode) {
    modeExit?.cancel();
    if(state.mode===mode && state.pane==="chat")return;
    const apply=()=>{
      state.mode=mode;
      state.pane="chat";
      showMode();
      modeExit=null;
    };
    if(reduced.matches)return apply();
    modeExit=q(".wb-body").animate([{opacity:1},{opacity:.32,transform:"translateY(3px)"}],{duration:125,easing:"ease-in"});
    modeExit.onfinish=apply;
  }
  function reset(){
    clearInterval(timer);
    state={lang:en(),reply:"",art:"agenda",project:0,mode:"knowledge",pane:"chat",undone:false,
      gate:"wait",items:[0,1],selected:null,source:"tree",monitor:"terminal"};
    q(".wb-read").open=false;
    q(".wb-tool").open=true;
    q(".wb-reply").textContent="";
    all(".wb-scroll").forEach(el=>el.scrollTop=0);
    lastWide=false; lastProgress=-1; page=-1;
    root.classList.add("quick");
    root.classList.remove("wide");
    showMode(false); outline(); pending(); engineering(); project();
  }
  root.addEventListener("click",event=>{
    const b=event.target.closest("button");
    if(!b) return;
    const d=b.dataset;
    if(b.matches(".wb-expand")){ state.mode="knowledge"; state.pane="chat"; goto(3); }
    if(d.preset) preset(d.preset);
    if(d.mode){
      switchMode(d.mode);
    }
    if(d.pane){
      state.pane=d.pane; pane();
      enter(q({projects:".wb-side",chat:".wb-center",context:".wb-context"}[state.pane]),10);
    }
    if(d.project){ state.project=+d.project; project();enter(q(".wb-session")); }
    if(d.art){ state.art=d.art;artifact();enter(q(".wb-paper"),12); }
    if(d.source){ state.source=d.source;context();enter(q(".wb-source")); }
    if(d.monitor){ state.monitor=d.monitor;context();enter(q(".wb-monitor")); }
    if(d.gate){
      state.gate=d.gate; engineering();enter(q(".wb-monitor"));
      q(d.gate==="wait"?".wb-decisions button":".wb-result button").focus({preventScroll:true});
    }
    if(b.matches(".wb-undo")){
      state.undone=!state.undone;
      state.gate=state.undone?"undone":"wait";
      engineering();enter(q(".wb-patch"));
    }
    if(d.item || d.queue){
      if(d.item) state.selected=state.selected===+d.item?null:+d.item;
      else {
        const n=state.selected;
        state.items=state.items.filter(i=>i!==n);
        if(d.queue==="first")state.items.unshift(n);
        if(d.queue==="reset")state.items=[0,1];
        state.selected=null;
      }
      pending();
      (q('.wb-items [aria-pressed="true"]')||q(".wb-items button")).focus({preventScroll:true});
      enter(q(".wb-queue-detail"));
    }
  });
  all("details").forEach(el=>el.ontoggle=()=>{ if(el.open)enter(el.querySelector("p,pre")); });
  dialog.querySelector(".language").addEventListener("click",()=>{
    if(!dialog.open)return;
    clearInterval(timer);
    state.lang=en();
    outline();project();pending();engineering();updateNav();
    q(".wb-reply").textContent=response();
  });
  dialog.addEventListener("close",()=>{ clearInterval(timer); modeExit?.cancel(); });

  const head=q(".wb-head"), body=q(".wb-body");
  const title=dialog.querySelector(".wb-title"), end=dialog.querySelector(".wb-end");
  const label=dialog.querySelector(".wb-demo");
  const [prev,next]=end.querySelectorAll("button");
  function updateNav(){
    prev.textContent=page===3?tr("↑ 03　快捷对话","↑ 03　Quick Chat"):"↑ 02　Prism";
    next.textContent=page===3?"05　ARTEMIS ↓":"04　Workbench ↓";
  }
  prev.onclick=()=>goto(page===3?2:1);
  next.onclick=()=>goto(page===3?4:3);
  const mix=(a,b,u)=>a+(b-a)*u;
  const ease=(v,lo,hi)=>{
    const n=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));
    return n*n*(3-2*n);
  };

  // The shell inherits the capsule's centre line and then opens around the same stream.
  function layout(p,{w,h,slot},force=false){
    if(!force && lastProgress===p) return;
    lastProgress=p;
    const mobile=w<=600, compact=w<1000;
    const open=ease(p,1.15,1.94), spread=ease(p,2,3);
    const overshoot=1.9*Math.sin(Math.PI*open)*open*open*(1-open);
    const grow=open+overshoot;
    const reveal=ease(spread,.21,.78);
    root.style.setProperty("--follow",ease(spread,.64,.93));
    const quickW=Math.min(w-32,448), quickH=Math.min(h-145,382);
    const fullW=Math.min(1510,w*(mobile?.91:.90));
    const margin=mobile?65:Math.max(78,h*.106);
    const fullH=Math.min(930,h-margin*2);
    const width=mix(mix(244,quickW,grow),fullW,spread);
    const height=mix(mix(58,quickH,grow),fullH,spread);
    const top=mix(mix(slot-29,Math.min(h-quickH-82,Math.max(slot-29,h*.18)),open),(h-fullH)/2,spread);
    const wide=spread>.29;
    if(lastWide!==wide){
      modeExit?.cancel();
      root.classList.toggle("wide",wide);
      root.classList.toggle("quick",!wide);
      lastWide=wide;
      showMode(false);
    }
    const nextPage=Math.round(p);
    if(page!==nextPage) {
      page=nextPage;
      root.inert=end.inert=page<2;
      updateNav();
      if(page===2) enter(q(".wb-read"));
    }
    const side=compact?0:Math.min(252,Math.max(190,fullW*.19));
    const panel=compact?0:Math.min(470,fullW*.32);
    Object.assign(root.style,{
      width:width+"px",height:height+"px",top:top+"px",
      borderRadius:mix(29,15,open)+"px", opacity:ease(p,1.11,1.18),
      visibility:p>1.1?"visible":"hidden"
    });
    root.style.setProperty("--side",side+"px");
    root.style.setProperty("--context",panel+"px");
    const enterSides=ease(spread,.16,.81);
    root.style.setProperty("--l",side*enterSides+"px");
    root.style.setProperty("--r",panel*enterSides+"px");
    root.style.setProperty("--reveal",reveal);
    head.style.opacity=ease(open,.04,.44);
    // Reveal the stream from its upper edge; the shortcuts follow the reply.
    body.style.bottom=Math.min(0,height-quickH)+"px";
    body.style.opacity=ease(open,.14,.66);
    body.style.transform="translateY("+((1-open)*14)+"px)";
    title.style.opacity=open*(1-ease(spread,0,.42));
    title.style.transform="translateY("+((1-open)*14)+"px)";
    end.style.opacity=ease(p,1.55,1.95);
    label.style.opacity=ease(p,.82,1);
    const small=w<=360?27:mobile?31:36;
    return {x:w/2-width/2+mix(40,small,open),y:top+(compact&&wide?24:29),size:mix(34,mobile?26:31,open)};
  }

  let pin;
  dialog.workbench={
    start(go){goto=go;reset();},
    position(p,g,resize){
      const changed=layout(p,g,resize);
      if(changed)pin=changed;
      return pin;
    },
    focus(n){
      (n===2?q(".wb-expand"):modeBtns[Number(state.mode==="engineering")]).focus({preventScroll:true});
    }
  };
})();
