(() => {
  const dialog=document.querySelector("#gaia"), q=s=>dialog.querySelector(".gf-"+s);
  const art=q("art"), system=q("system"), shell=dialog.querySelector(".wb"), bottom=q("bottom");
  const end=dialog.querySelector(".wb-end"), traveler=dialog.querySelector(".ga-traveler");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const en=()=>document.documentElement.lang==="en";
  const L=s=>s.split("|")[Number(en())]||s.split("|")[0];
  const clamp=n=>Math.min(1,Math.max(0,n));
  const smooth=(n,a,b)=>{const x=clamp((n-a)/(b-a));return x*x*(3-2*x)};
  const icon=name=>'<img alt="" loading="lazy" src="assets/gaia/mac/'+name.toLowerCase()+'.png">';
  const button=(cmd,label)=>'<button data-cmd="'+cmd+'">'+L(label)+'</button>';
  const clock=ms=>"00:"+String(Math.floor(ms/1000)).padStart(2,"0");
  const data=[
    {app:"Keynote",cmd:"把会议提纲做成三页演示文稿，打开播放模式。|Turn the agenda into three slides and start presenting.",
      steps:["读取会议提纲|Read the agenda","选择星图母版|Select the atlas theme","排版三页内容|Lay out three slides","点击「播放」|Click Play","检查演示模式|Verify slideshow"],
      agent:"DEMETER",gate:"在 Keynote 中开始播放？|Start the Keynote slideshow?",done:"3 页文稿已就绪，可翻页查看。|Three slides ready. Browse the deck.",
      result:"演示文稿 · 3 页|Slide deck · 3 pages",work:"将会议提纲拆成背景、方案与验证。|Divide the agenda into context, design and validation."},
    {app:"Finder",cmd:"把下载项按类型归档，保留所有原件。|Sort Downloads by type without deleting anything.",
      steps:["扫描下载项|Scan Downloads","按类型分组|Group by type","检查重名文件|Check for duplicates","移动 6 个文件|Move six files","核对数量与路径|Verify files and paths"],
      agent:"HEPHAESTUS",gate:"将 6 个文件移入三个文件夹，不覆盖同名文件？|Move six files into three folders without overwriting?",done:"6 项已归档，未覆盖原件。|Six items filed. No overwrites.",
      result:"归档清单 · 6 项|Filing manifest · 6 items",work:"生成可逆移动清单，对重名项追加编号。|Build a reversible move list and number duplicate names."},
    {app:"Safari",cmd:"对比三款桌面助手的离线能力，整理来源。|Compare three desktop assistants’ offline features and cite the sources.",
      steps:["拟定比较维度|Set criteria","筛选三份资料|Select three sources","提取离线能力|Extract offline features","打开对照报告|Open comparison","核对引用|Check citations"],
      agent:"APOLLO",gate:"在 Safari 中打开本地对照报告？|Open the local report in Safari?",done:"3 项结论均可回查示例原文。|Three findings linked to their sample sources.",
      result:"对照报告 · 3 个来源|Comparison · 3 sources",work:"从三份离线示例资料中提取结论并保留出处。|Extract claims and references from three local sample pages."},
    {app:"Xcode",cmd:"修复 Prism 字幕遮挡光标的问题，运行回归测试。|Fix caption overlap in Prism and run regression tests.",
      steps:["定位 PrismPanel.swift|Locate PrismPanel.swift","复现光标遮挡|Reproduce overlap","应用定位补丁|Apply positioning patch","运行回归测试|Run regression tests","核对焦点与避让|Verify focus and clearance"],
      agent:"HEPHAESTUS",gate:"在 Xcode 中点击运行 PrismPanelTests？|Run PrismPanelTests in Xcode?",done:"焦点与遮挡测试均通过。|Focus and clearance tests passed.",
      result:"测试通过 · 2/2|Tests passed · 2/2",work:"补充字幕避让逻辑，准备两项回归测试。|Prepare a placement patch and two regression tests."}
  ];
  const decks=[
    ["写作时的无打扰交互|Writing without interruption","让灵感留在当前段落。|Keep ideas in the flow of a paragraph."],
    ["光标留在原处|Keep the caret in place","语音记下想法，不切换窗口。|Dictate a thought without switching windows."],
    ["怎样衡量改善？|How do we measure it?","恢复写作耗时　/　遮挡率　/　焦点保持|Resume time　/　Overlap　/　Focus retention"]
  ];
  const files=[["Prism.png","Atlas.jpg"],["Notes.txt","Notes (2).txt"],["Voice.m4a","Demo.mov"]];
  const folders=["图像|Images","文档|Documents","影音|Media"];
  const sources=[
    ["Aster","完全离线|Fully offline","识别和索引均在本机完成。|Recognition and indexing both run on device."],
    ["Cove","部分离线|Partial","本地可检索；生成摘要需联网。|Search works locally. Summaries require a connection."],
    ["Mica","仅云端|Cloud only","语音转写依赖远程服务。|Transcription depends on a remote service."]
  ];
  let task,ms,playing,auth,privacy,detail,undone,scene,lastTime,lastP,nav,exit,lastStep;
  let sys,run,policy,request,stopped,finished,phase,angle,stepNow;
  const timeline=art.querySelector("input"), scrub=system.querySelector("input");
  const step=()=>Math.min(4,Math.floor(ms/3600));
  const selected=()=>data[task];
  const mark=(buttons,index)=>Array.from(buttons).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  const target=(n,html)=>'<span class="gf-hit" data-hit="'+n+'">'+html+'</span>';
  const gateTime=12200;
  const waiting=()=>ms>=gateTime&&!auth;
  const blocked=()=>auth==="deny";
  const done=()=>step()===4&&!blocked()&&!undone;
  const replay=()=>{finished=false;sys=0;run=!reduce.matches;ms=detail=0;auth=null;privacy=false;undone=false;playing=!reduce.matches;refresh()};
  function select(index){
    task=index;resetTrace();replay();
  }
  function deck(i){
    const n=i<2?0:i===2?1:i===3?2:detail;
    const slide=i===0?'<div class="gf-slide gf-outline"><div><small>PRISM / 01</small><b>'+L("会议提纲|Agenda")+'</b>'+decks.map(v=>'<p>· '+L(v[0])+'</p>').join("")+'</div><i></i></div>':'<div class="gf-slide"><div><small>PRISM　/　0'+(n+1)+'</small><b>'+L(decks[n][0])+'</b><p>'+L(decks[n][1])+'</p></div><i></i></div>';
    if(i===4)return slide+'<div class="gf-browse">'+button("back","‹")+'　'+target(4,(n+1)+' / 3')+'　'+button("next","›")+'</div>';
    return '<div class="gf-toolbar">'+target(0,L("会议提纲.key|Agenda.key"))+target(1,L("主题 · 星图|Theme · Atlas"))+target(3,L("▶　播放|▶　Play"))+'</div><div class="gf-slides"><div>'+[0,1,2].slice(0,i===0?1:i===1?2:3).map(k=>'<span class="'+(k===n?'chosen':'')+'">'+(k+1)+'<i></i></span>').join("")+'</div>'+target(2,slide)+'</div>';
  }
  function finder(i){
    const filed=i===4&&!undone;
    const names=files.flat().map(f=>f==="Notes (2).txt"&&i<2?"Notes.txt":f);
    if(i===0)names.splice(0,6,...[names[3],names[4],names[1],names[5],names[0],names[2]]);
    return '<div class="gf-toolbar">'+target(0,L("下载项|Downloads"))+target(1,L("分组：种类|Group by kind"))+(i<4?target(3,L("移动 6 项|Move 6")):button("undo",undone?"重做|Redo":"撤销|Undo"))+'</div>'+
    (filed?'<div class="gf-folders">'+folders.map((s,k)=>'<button data-cmd="pick'+k+'" aria-pressed="'+(detail===k)+'">'+icon("folder")+L(s)+' · 2</button>').join("")+'</div>'+target(4,'<div class="gf-manifest">'+files[detail].map(f=>"↳　"+L(folders[detail])+" / "+f).join("<br>")+'</div>'):
    '<div class="gf-files">'+names.map((f,k)=>target(k===3?2:9,'<i>'+f.split('.')[1].toUpperCase()+'</i>'+f)).join("")+'</div>')+
    '<div class="gf-strip">'+L(i<2?(i===0?"6 项 · 只读预览|6 items · Read only":"图像 2　文档 2　影音 2|2 images · 2 docs · 2 media"):"Notes.txt → Notes (2).txt　·　保留两份|Notes.txt → Notes (2).txt　·　Keep both")+'</div>';
  }
  function web(i){
    return '<div class="gf-toolbar">‹　› '+target(0,'research.example / '+(i<4?'offline':'report'))+target(3,L("对照表 ↗|Report ↗"))+'</div><div class="gf-web">'+
      '<small>'+L("离线样本库　/　虚构产品|LOCAL CORPUS　/　FICTIONAL PRODUCTS")+'</small><b>'+L("没有网络时，还能做什么？|What works offline?")+'</b>'+
      target(1,'<div class="gf-sources">'+sources.map(([app,info],k)=>i===4?button("pick"+k,app+' ['+(k+1)+'] · '+L(info)):'<span>'+app+'<br>'+L(i<2?"产品手册|Manual":info)+'</span>').join("")+'</div>')+
      target(i===4?4:2,'<p>['+(detail+1)+'] '+sources[detail][0]+'　·　'+L(i<2?"检查本地检索、生成与语音能力。|Check search, generation and speech.":sources[detail][2])+'</p>')+'</div>';
  }
  function code(i){
    return '<div class="gf-toolbar">'+target(3,"▶　PrismPanelTests")+target(0,"PrismPanel.swift")+'<span>main</span></div><div class="gf-code"><pre><em>func</em> showCaption() {\n'+
      target(1,"−  placeCaption(below: caret)")+'\n'+target(2,i>=2?'+  placeCaption(avoiding: caret)\n+  panel.orderFrontRegardless()':'   // TODO: avoid caret')+'\n}</pre>'+
      target(4,i===4?'<div class="gf-tests">'+button("pick0","✓ focusRetention")+button("pick1","✓ captionPlacement")+'</div>'+L(detail?"字幕与光标间距 12 pt|12 pt clearance":"输入焦点保持在编辑器|Editor kept focus"):L("×　字幕覆盖光标　·　原始测试|×　Caption overlaps caret · Baseline"))+'</div>';
  }
  function updateWindow(){
    const d=selected(),i=step();
    if(i!==lastStep)detail=0;
    q("window").innerHTML=[deck,finder,web,code][task](i);
    q("window").dataset.app=d.app;
    q("window").dataset.step=i;
    q("window").classList.toggle("presenting",task===0&&i===4);
    q("menu").innerHTML='<b>　'+d.app+'</b>　'+L("文件　编辑　显示|File　Edit　View")+'<span>◉　09:41</span>';
    q("island").textContent=waiting()?"HADES　·　R2":i===4?L("GAIA　·　已验证|GAIA　·　Verified"):"✧　GAIA";
    q("dock").innerHTML=data.map((entry,k)=>'<span class="'+(task===k?'chosen':'')+'">'+icon(entry.app)+'</span>').join("");
    const items=q("steps").children;
    mark(items,i);
    Array.from(items).forEach((b,k)=>b.classList.toggle("passed",k<i||ms===18000));
    q("count").textContent='0'+(i+1)+' / 05';
    q("notice").innerHTML=waiting()?
      '<b>HADES　/　R2</b><p>'+L(d.gate)+'</p>'+button("allow","允许一次|Allow once")+button("trust","会话内允许|Trust session")+button("deny","拒绝|Deny"):
      blocked()?L("已拒绝 · 操作未执行|Denied · Action not performed")+" "+button("retry","重新审批|Review"):
      undone?L("已撤销 · 6 项已还原|Undone · Six items restored"):
      i===4?L(d.done):["AX　/　Native","Vision　/　OCR","ARTEMIS GUIDE　/　VLM",auth==="trust"?"HADES　/　Session":"HADES　/　R2"][i];
    q("notice").classList.toggle("gate",waiting());
    lastStep=i;
    const box=q("window");
    if(!reduce.matches&&dialog.open&&scene===4) {
      box.querySelectorAll(".gf-slides .gf-hit,.gf-files .gf-hit,.gf-folders button,.gf-sources>*,.gf-code .gf-hit,.gf-slide b").forEach((el,j)=>{
        el.animate([{opacity:.2,translate:"0 9px"},{opacity:1,translate:"0 0"}],{duration:450,delay:j*60,easing:"ease-out",fill:"backwards"});
      });
    }
    if(!reduce.matches&&dialog.open)box.animate([{opacity:.76},{opacity:1}],{duration:280});
    locate();
  }
  let point,prior;
  function locate(){
    const el=q("window").querySelector('[data-hit="'+step()+'"]');
    if(!el)return;
    const rect=el.getBoundingClientRect(),r=q("mac").getBoundingClientRect();
    if(!r.width)return;
    const a=q("mac").offsetWidth/r.width;
    const x=(rect.x-r.x)*a-1,y=(rect.y-r.y)*a-1,w=a*rect.width,h=a*rect.height;
    Object.assign(q("guide").style,{left:x-4+"px",top:y-4+"px",width:w+8+"px",height:h+8+"px"});
    prior=point||[r.width*.42,r.height*.56];point=[x+w*.7,y+h*.62];
    q("pointer").classList.toggle("reverse",point[0]>r.width*a*.78);
    q("trail path").setAttribute("d","M"+prior.join(" ")+" Q"+((prior[0]+point[0])/2)+" "+((prior[1]+point[1])/2-32)+" "+point.join(" "));
  }
  function renderArt(){
    if(lastStep!==step())updateWindow();
    const u=reduce.matches?1:smooth(ms-step()*3600,0,1100);
    if(point){
      const [x,y]=point.map((v,i)=>prior[i]+(v-prior[i])*u);
      q("pointer").style.transform="translate("+x+"px,"+(y-16*Math.sin(u*Math.PI))+"px)";
    }
    q("guide").style.opacity=String(.14+.86*u);
    q("trail path").style.strokeDashoffset=1-u;
    q("trail").style.opacity=reduce.matches?0:Math.sin(u*Math.PI);
    timeline.value=ms;
    const text=L(ms===18000?"↻ 再演示|↻ Replay":playing?"Ⅱ 暂停|Ⅱ Pause":"▷ 播放|▷ Play");
    if(q("toggle").textContent!==text)q("toggle").textContent=text;
    q("toggle").disabled=waiting()||blocked()||privacy;
  }
  function seek(value){
    const was=waiting();
    if(value!==ms&&scene===4&&(finished||sys>0)){finished=false;sys=0;run=!reduce.matches;updateTrace()}
    if(!auth||blocked())value=Math.min(gateTime,value);
    ms=value;
    if(ms===18000||waiting()||blocked())playing=false;
    if(was!==waiting())updateWindow();
    renderArt();
  }
  function refresh(){
    const d=selected();
    q("apps").innerHTML=data.map((a,i)=>'<button data-cmd="task'+i+'">'+icon(a.app)+a.app+'</button>').join("");
    mark(q("apps").children,task);
    q("steps").innerHTML=d.steps.map((s,k)=>'<button data-cmd="jump'+k+'"><i>0'+(k+1)+'</i>'+L(s)+'</button>').join("");
    q("command").textContent=L(d.cmd);
    q("shield").textContent=L(privacy?"← 返回演示|← Back to demo":"◇ 查看感知范围|◇ Inspect privacy mask");
    q("privacy").hidden=!privacy;
    q("privacy").innerHTML='<b>AETHER　/　PRIVACY SHIELD</b><p>'+L("单窗锁定 · 仅感知|Window lock · Only")+' '+d.app+'</p><div>▧　'+L("密码管理器 · 已排除|Password manager · Excluded")+'</div><div>▧　.env　·　'+L("OCR 命中，已丢弃|OCR match, frame discarded")+'</div><p>'+L("示例敏感帧未提交给模型|Sensitive sample frame withheld")+'</p>'+button("shield","返回|Back");
    updateWindow();renderArt();
  }
  art.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    const c=b.dataset.cmd||"", n=Number(c.slice(-1));
    if(stopped){nav(5);return}
    if(c.startsWith("task")){select(n);q("apps").children[n].focus({preventScroll:true});return}
    if(c.startsWith("jump")){playing=false;seek(n*3600+1360);return}
    if(c==="shield"||b===q("shield")){privacy=!privacy;playing=false;refresh();q("shield").focus({preventScroll:true});return}
    if(b===q("replay")||b===q("toggle")&&ms===18000){replay();playing=true;}
    else if(b===q("toggle"))playing=!playing;
    else if(["allow","trust","deny","retry"].includes(c)){
      if(c==="retry")ms=gateTime;auth=c==="retry"?null:c;playing=!!auth&&!blocked()&&!reduce.matches;
      if(reduce.matches&&playing===false&&auth&&!blocked())ms=18000;
      updateWindow();q("steps").children[step()].focus({preventScroll:true});
    }else {
      if(c==="undo")undone=!undone;
      if(c==="next"||c==="back")detail=(detail+(c==="next"?1:2))%3;
      if(c.startsWith("pick"))detail=n;
      updateWindow();
      q("window").querySelector('[data-cmd="'+c+'"]')?.focus({preventScroll:true});
    }
    renderArt();
  });
  timeline.oninput=()=>{if(stopped)return;playing=false;seek(+timeline.value)};

  // Engraved clockwork. Each wheel has its own teeth, graduation and rotation.
  const names=["MINERVA","HEPHAESTUS","AETHER","POSEIDON","DEMETER","ARTEMIS","ELEUTHIA","APOLLO","HADES"];
  const svg=q("orrery"),tau=Math.PI*2;
  function cog(radius,count){
    let teeth="",ticks="";
    for(let i=0;i<count;i++){
      for(const [u,h] of [[0,0],[.14,6],[.56,6],[.7,0]]){
        const a=(i+u)*tau/count;
        teeth+=(teeth?" L":"M")+((radius+h)*Math.cos(a)).toFixed(2)+" "+((radius+h)*Math.sin(a)).toFixed(2);
      }
      ticks+='<path transform="rotate('+i*360/count+')" d="M0 -'+(radius-4)+'v'+(i%4===0?13:5)+'"/>';
    }
    return '<g class="gf-cog"><path d="'+teeth+'Z"/><circle r="'+(radius-4)+'"/><circle r="'+(radius-19)+'"/>'+ticks+'</g>';
  }
  const coords=names.map((name,i)=>{
    const a=tau*i/9-Math.PI/2;
    return [Math.cos(a)*262,Math.sin(a)*262];
  });
  svg.innerHTML=cog(327,108)+cog(203,72)+cog(148,54)+
    '<circle r="262" stroke-dasharray="2 5"/><circle r="112"/><circle r="102"/>'+
    Array.from({length:12},(_,i)=>'<path transform="rotate('+30*i+')" d="M0 -113V-306 M-4 -119 L0 -144 4 -119 Z"/>').join("")+
    coords.map(([x,y],i)=>'<g class="gf-ray"><path d="M0 0L'+x+' '+y+'"/><circle r="4" fill="currentColor"/></g>').join("");
  q("satellites").innerHTML=names.map((s,i)=>'<button style="left:'+(50+coords[i][0]/7)+'%;top:'+(50+coords[i][1]/7)+'%"><img alt="" loading="lazy" src="assets/gaia/0'+(i+1)+'_'+s+'.png"><span>'+s+'</span></button>').join("");
  const satellites=[...q("satellites").children], rays=[...svg.querySelectorAll(".gf-ray")];
  const wheels=[...svg.querySelectorAll(".gf-cog")];
  function pages(){
    const d=selected();
    const outcome=blocked()?"已拒绝，未执行|Denied, nothing executed":undone?"已撤销归档|Filing undone":done()?d.result:"尚未完成 · 路径预演|Incomplete · Path preview";
    return [
      ["AETHER","接收请求|Capture",d.cmd],
      ["ELEUTHIA","项目记忆|Context","仅召回当前项目的相关记录。|Retrieve only relevant memories from this project."],
      ["GAIA","任务拆解|Plan",d.steps.slice(0,3).map(L).join(" → ")],
      ["ModelRouter","选择模型|Route",policy===0?"本机 oMLX 推理，不自动转云。|Local oMLX inference. No silent cloud fallback.":policy===1?"本机分类，仅将脱敏摘要交给云端推理。|Classify locally and route only a sanitized summary to cloud.":"经授权向选定的远端模型提交脱敏上下文。|Send sanitized context to the approved endpoint."],
      [d.agent,"准备工具|Prepare tools",d.work],
      ["HEPHAESTUS","编排工具|Orchestrate","校验参数并生成可检查的操作计划。|Validate arguments and stage an inspectable plan."],
      ["HADES","权限裁决|Gate",blocked()?"R2 已拒绝，阻止桌面动作。|R2 denied. Desktop action blocked.":auth?"R2 已获授权，允许本次操作。|R2 approved for this operation.":"R2 等待人工授权。|R2 requires approval."],
      ["ARTEMIS","桌面动作|Desktop action",blocked()?"已跳过，未点击目标。|Skipped. No click was sent.":done()?d.steps[4]:"待执行 · "+L(d.steps[3])+"|Pending · "+L(d.steps[3])],
      ["GAIA","回收结果|Report",outcome]
    ];
  }
  function updateTrace(){
    const index=Math.min(8,Math.floor(sys/2000));
    const [name,stageLabel,description]=pages()[index];
    stepNow=index;
    const id=phase!==null?phase:names.indexOf(name);
    q("hub").classList.toggle("routed",id<0);
    satellites.forEach((b,i)=>{
      b.classList.toggle("lit",id===i);
      rays[i].classList.toggle("lit",id===i);
    });
    q("trace").textContent=selected().app+"　/　"+L("路径推演|Trace preview");
    mark(q("router").children,policy);
    q("policy").textContent=L(["本机处理 · oMLX","本地分类 + 授权云端","已授权远端推理"][policy]+"|"+["On-device · oMLX","Local classifier + authorized cloud","Authorized cloud inference"][policy]);
    const other=["规划中 · 跨设备协同|Planned · Cross-device","工具编排|Tool orchestration","语音与视觉|Voice and vision","影音处理|Media processing","文档创作|Writing","桌面动作|Desktop actions","项目记忆|Project memory","信息检索|Retrieval","权限与急停|Permissions and stop"];
    let html='<small>0'+(index+1)+' / 09　·　'+L(stageLabel)+'</small><b>'+name+'</b><p>'+L(description)+'</p>';
    if(phase!==null)html='<small>'+L("子系统档案|Subsystem profile")+'</small><b>'+names[id]+'</b><p>'+L(other[id])+'</p>';
    if(request!==null)html='<b>HADES　·　R2</b><p>'+L("允许本次模拟远端推理？|Allow simulated remote inference?")+'</p>'+button("grant","允许一次|Allow once")+button("cancel","取消|Cancel");
    if(stopped)html='<b>HADES　·　STOP</b><p>'+L("演示已锁定。手动解除后才能继续。|Simulation locked. Release manually to continue.")+'</p>';
    q("event").innerHTML=html;
    q("cycle").textContent=L(sys>=18000?"↻ 重播|↻ Replay":run?"Ⅱ 暂停|Ⅱ Pause":"▷ 继续|▷ Resume");
    q("stop").textContent=L(stopped?"解除急停|Release stop":"HADES · 急停|HADES · Stop");
    system.classList.toggle("stopped",stopped);
    system.classList.toggle("finished",finished);
    q("system .gf-head b").textContent=finished?"GAIA":L("系统协作|Orchestration");
    q("live").hidden=finished;
    q("outro").hidden=!finished;
    for(const b of [...satellites,...q("router").children,q("finish"),scrub,q("cycle")]) b.disabled=stopped||request!==null;
  }
  function resetNotes(){
    const btn=q("notes-btn"), box=q("notes");
    if(btn) btn.setAttribute("aria-expanded","false");
    if(box) box.hidden=true;
  }
  function resetTrace(){
    sys=angle=policy=0;run=!reduce.matches;stopped=finished=false;
    request=phase=null;resetNotes();updateTrace();spin(0);
  }
  function spin(dt){
    if(!stopped&&run&&request===null){
      sys=Math.min(18000,sys+dt);
      angle+=dt*.004;
      if(sys>=18000){run=false;finished=true}
    }
    const idx=Math.min(8,Math.floor(sys/2000));
    if(idx!==stepNow || finished&&!q("live").hidden)updateTrace();
    scrub.value=sys;
    const label=clock(sys)+" / 00:18";
    if(q("play output").textContent!==label)q("play output").textContent=label;
    wheels.forEach((g,i)=>g.setAttribute("transform","rotate("+angle*[.44,-.86,1.25][i]+")"));
    const t=(sys%2000)/2000;
    q("hub").style.setProperty("--angle",(t*360)+"deg");
    rays.forEach((g,i)=>{
      const f=(idx===0||idx===8?1-t:t);
      g.lastChild.setAttribute("cx",coords[i][0]*f);
      g.lastChild.setAttribute("cy",coords[i][1]*f);
    });
  }
  satellites.forEach((b,i)=>b.onclick=()=>{
    phase=i;run=false;const k=pages().findIndex(s=>s[0]===names[i]);
    if(k!==-1){sys=k*2000+890;phase=null}
    updateTrace();spin(0);
  });
  Array.from(q("router").children).forEach((b,i)=>b.onclick=()=>{
    phase=null;run=false;
    if(i!==0){request=i;updateTrace();q("event button").focus({preventScroll:true})}
    else {policy=0;sys=6800;updateTrace();spin(0)}
  });
  q("event").onclick=e=>{
    const cmd=e.target.dataset.cmd;if(!cmd)return;
    if(cmd==="grant"){policy=request;sys=6800}
    request=null;updateTrace();spin(0);q("router").children[policy].focus({preventScroll:true});
  };
  scrub.oninput=()=>{sys=+scrub.value;phase=null;run=false;updateTrace();spin(0)};
  q("stop").onclick=()=>{stopped=!stopped;request=null;run=false;playing=false;updateTrace()};
  q("cycle").onclick=()=>{
    if(sys>=18000)sys=0;
    phase=null;run=!run;updateTrace();spin(0);
  };
  q("finish").onclick=()=>{finished=true;run=false;updateTrace();q("start").focus({preventScroll:true})};
  q("start").onclick=()=>{resetTrace();nav(0)};
  q("exit").onclick=()=>exit();
  q("again").onclick=()=>{resetTrace();q("cycle").focus({preventScroll:true})};
  q("notes-btn").onclick=()=>{
    const box=q("notes"), open=box.hidden;
    box.hidden=!open;
    q("notes-btn").setAttribute("aria-expanded",String(open));
  };
  // A sheet flies from the document preview to the desktop. On the second
  // passage the pointer track is redrawn as a bearing on the mechanical dial.
  const stage=dialog.querySelector(".ga-stage");
  const folio=document.createElement("div");
  folio.className="gf-flight";
  folio.setAttribute("aria-hidden","true");
  const thread=document.createElementNS(svg.namespaceURI,"svg");
  thread.classList.add("gf-thread");
  thread.setAttribute("aria-hidden","true");
  thread.innerHTML='<path pathLength="1"/><circle r="5"/><circle r="10"/>';
  stage.append(folio,thread);
  let takeoff=null;
  function passages(p,g){
    const w=g.w,h=g.h;
    const carry=p>3&&p<4, wire=p>4&&p<5;
    folio.hidden=!carry;
    thread.style.display=wire?"block":"none";
    if(carry){
      if(!takeoff){
        const paper=shell.querySelector(".wb-paper");
        const rect=paper.getBoundingClientRect();
        const card=rect.width?paper.cloneNode(true):null;
        folio.replaceChildren();
        if(card)folio.append(card);
        else folio.innerHTML='<div class="gf-flight-icon">'+icon(selected().app)+'</div>';
        takeoff={x:card?rect.left+rect.width/2:w/2,y:card?rect.top+rect.height/2:h/2,w:card?rect.width:98,h:card?rect.height:98};
      }
      const m=smooth(p,3.01,3.91),curve=Math.sin(m*Math.PI);
      const mac=q("mac");
      const x=art.offsetLeft+mac.parentElement.offsetLeft+mac.offsetLeft+mac.offsetWidth*.55;
      const y=art.offsetTop+mac.offsetTop+mac.offsetHeight*.5;
      Object.assign(folio.style,{left:(takeoff.x+(x-takeoff.x)*m)+"px",top:(takeoff.y+(y-takeoff.y)*m-h*.085*curve)+"px",
        width:takeoff.w+"px",height:takeoff.h+"px",transform:"translate(-50%,-50%) rotate("+(curve*-8)+"deg) scale("+(1-.72*m)+")",
        opacity:smooth(p,3,3.11)*(1-smooth(p,3.67,3.94))});
    }else if(p<=3){takeoff=null}
    if(wire){
      const t=smooth(p,4.02,4.96);
      const mac=q("mac"), hub=q("machine");
      const sx=art.offsetLeft+mac.offsetLeft+(point?.[0]||mac.offsetWidth/2);
      const sy=art.offsetTop+mac.offsetTop+(point?.[1]||mac.offsetHeight/2);
      const ex=system.offsetLeft+hub.offsetLeft+hub.offsetWidth/2;
      const ey=system.offsetTop+hub.offsetTop+hub.offsetHeight/2;
      const midX=w*.82,midY=h*.16;
      const path=thread.firstChild;
      path.setAttribute("d",`M${sx} ${sy} Q${midX} ${midY} ${ex} ${ey}`);
      path.style.strokeDashoffset=1-t;
      thread.style.opacity=Math.sin(Math.PI*t);
      for(const dot of thread.querySelectorAll("circle")){
        dot.setAttribute("cx",(1-t)**2*sx+2*(1-t)*t*midX+t*t*ex);
        dot.setAttribute("cy",(1-t)**2*sy+2*(1-t)*t*midY+t*t*ey);
      }
    }
  }

  function draw(p,g,t){
    const dt=lastTime?Math.max(0,Math.min(100,t-lastTime)):0;
    lastTime=t;
    const nextScene=Math.round(p);
    if(nextScene!==scene){
      scene=nextScene;
      art.inert=scene!==4;system.inert=scene!==5;bottom.inert=scene<4;
      if(scene===5)updateTrace();
      if(scene===4){refresh();prior=point}
      bottom.firstChild.textContent=scene===4?"↑ 04　Workbench":"↑ 05　ARTEMIS";
      bottom.lastChild.textContent=scene===4?L("06　系统协作 ↓|06　Systems ↓"):L("返回 Work ↗|Back to Work ↗");
    }
    if(lastP!==p){
      passages(p,g);
      shell.classList.toggle("gf-away",p>=3.44);
      const a=smooth(p,3,4), b=smooth(p,4,5), fade=smooth(p,3.04,3.44);
      const mask=1-fade;
      shell.style.transform="translateY("+(-g.h*.08*a)+"px) scale("+(1-.62*a)+")";
      shell.style.filter=fade>0&&fade<1?"opacity("+mask+")":"";
      if(p<3.44 && p>1.1)shell.style.visibility="visible";
      if(p>=3) shell.inert=end.inert=p>3.45;
      shell.querySelector(".wb-paper").style.opacity=String(1-smooth(p,3,3.13));
      end.style.visibility=p>3.45?"hidden":"";
      traveler.style.opacity=mask;
      const show=smooth(p,3.43,3.88)*(1-smooth(p,4.03,4.46));
      art.style.opacity=show;
      art.style.visibility=show===0?"hidden":"visible";
      art.style.transform="translateY("+(1-a)*g.h*.15+"px) scale("+(1-.28*(1-a)-.56*b)+")";
      system.style.opacity=smooth(p,4.39,4.65);
      q("console").style.opacity=smooth(p,4.56,4.95);
      q("console").style.transform="translateX("+(1-smooth(p,4.56,4.95))*35+"px)";
      q("machine").style.transform="translateX("+((1-smooth(p,4.44,4.96))*(g.w<1000?0:g.w*.18))+"px)";
      system.style.visibility=p<4.2?"hidden":"visible";
      system.style.transform="scale("+(.66+.34*b)+")";
      q("orrery").style.transform="rotate("+((b-1)*88)+"deg)";
      bottom.style.opacity=smooth(p,3.55,3.95);
      if(p>=3.6&&p<=4.6)locate();
      lastP=p;
    }
    if(p>3.89&&p<4.09&&playing&&!stopped&&!privacy)seek(Math.min(18000,ms+dt));
    if(p>4.91&&!stopped)spin(dt);
  }
  dialog.querySelector(".language").addEventListener("click",()=>{
    if(!dialog.open)return;
    refresh();updateTrace();scene=-1;draw(lastP,{w:innerWidth,h:innerHeight},lastTime);
  });
  bottom.firstChild.onclick=()=>nav(scene===4?3:4);
  bottom.lastChild.onclick=()=>scene===4?nav(5):exit();
  let interval;
  function coarseClock(){
    clearInterval(interval);
    if(reduce.matches&&dialog.open&&!document.hidden){
      interval=setInterval(()=>{
        if(scene===4&&playing&&!stopped&&!privacy)seek(Math.min(18000,ms+1000));
        if(scene===5&&run&&!stopped)spin(1000);
      },1000);
    }
  }
  document.addEventListener("visibilitychange",coarseClock);
  reduce.addEventListener("change",coarseClock);
  dialog.addEventListener("toggle",coarseClock);
  const observer=new ResizeObserver(()=>{if(dialog.open)locate()});
  dialog.finale={
    start(go,leave){takeoff=null;nav=go;exit=leave;lastTime=0;lastP=scene=-1;point=null;select(0);observer.observe(q("mac"));coarseClock()},
    draw,focus(n){(n===4?q("apps").children[task]:finished?q("start"):stopped?q("stop"):q("cycle")).focus({preventScroll:true})},
    close(){clearInterval(interval);observer.disconnect();resetNotes();playing=run=false}
  };
})();
