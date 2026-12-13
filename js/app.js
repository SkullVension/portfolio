/* Core: live build engine, code viewer, filters, contact actions */
/* SkullVension portfolio: live build, project data, code viewer, terminal */
(()=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const {GL,P:ALL,SRC,BOTS,MAIL,FEATURED}=window.SITE_DATA;
const P=ALL.filter(p=>FEATURED.includes(p[0]));
const he=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const su=u=>/^https:\/\//i.test(String(u||""))?he(u):"#";
const card=p=>`<div class="card b" data-g="${he(p[2])}">${/^assets\/img\/[\w./-]+$/.test(p[5]||"")?`<div class="thumb has"><img src="/${he(p[5])}" alt="${he(p[6])}" width="1200" height="675" loading="lazy"></div>`:""}<a class="cl" href="${su(p[1])}" target="_blank" rel="noopener noreferrer" aria-label="${he(p[0])} (opens in a new tab)"><span class="gl">${he(GL[p[2]])}</span><h3>${he(p[0])}</h3><p>${he(p[3])}</p></a><span class="tg">${p[4].map(t=>`<span>${he(t)}</span>`).join("")}</span>${SRC[p[0]]?`<a class="src" href="${su(SRC[p[0]])}" target="_blank" rel="noopener noreferrer" aria-label="${he(p[0])} source code on GitHub (opens in a new tab)">Source on GitHub ↗</a>`:""}</div>`;
$("#cg").innerHTML=P.map(card).join("");
const BL=(window.BLOG||[]).slice(0,3);
$("#bg").innerHTML=BL.length?BL.map(b=>`<a class="card b" href="blog/${encodeURIComponent(b.slug)}/"><span class="gl">${he(b.date)}</span><h3>${he(b.title)}</h3><p>${he(b.summary)}</p></a>`).join(""):'<p class="sub b">No posts yet.</p>';
$$("#cg .card").forEach((c,i)=>{c.classList.add("feat");if(SRC[P[i][0]]){c.dataset.os=1;if(!P[i][4].includes("Public code")){const t=document.createElement("span");t.textContent="Public code";c.querySelector(".tg").append(t);}}if(BOTS.includes(P[i][0]))c.dataset.bot=1;});
/* Filter counts come from the featured projects shown on this page */
const cnt={all:P.length,bot:P.filter(p=>BOTS.includes(p[0])).length};cnt.os=P.filter(p=>SRC[p[0]]).length;["site","tool"].forEach(g=>cnt[g]=P.filter(p=>p[2]===g).length);
$$("#flt button").forEach(b=>b.textContent+=` (${cnt[b.dataset.f]})`);
/* Hero title: outlined word + red name block, letters slide up one by one */
$("#ttl").innerHTML=[["SKULL",""],["VENSION.","blk"]].map(([w,c],r)=>`<span class="row" aria-hidden="true"><span class="${c}">${[...w].map((ch,i)=>`<span class="l" style="--i:${i+r*5}">${ch}</span>`).join("")}</span></span>`).join("");
/* ---------- Typing prep: wrap own text nodes so layout never shifts ---------- */
const els=$$(".b"),shell=els.filter(e=>e.classList.contains("sh")),rest=els.filter(e=>!e.classList.contains("sh"));
els.forEach(el=>{
 el._n=[];
 if(el.hasAttribute("data-nt"))return;
 const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),list=[];
 for(let n;n=w.nextNode();)if(n.nodeValue.trim()&&n.parentElement.closest(".b")===el&&!n.parentElement.closest(".nt,pre,.ty"))list.push(n);
 list.forEach(n=>{const t=n.nodeValue,s=document.createElement("span");s.className="ty";
  s.innerHTML='<span class="v"></span><span class="h"></span>';n.replaceWith(s);
  el._n.push({t,v:s.firstChild,h:s.lastChild});});
});
const paint=(n,i)=>{for(const x of n){const k=Math.max(0,Math.min(x.t.length,i));x.v.textContent=x.t.slice(0,k);x.h.textContent=x.t.slice(k);i-=x.t.length;}};
els.forEach(e=>paint(e._n,0));
/* ---------- Cursors ---------- */
const ov=$("#ov"),NM=[["Layout","#4dabff"],["Copy","#ffb020"],["Motion","#b36bff"],["Color","#2ee6a6"]];
const cur=NM.map(([n,c])=>{const d=document.createElement("div");d.className="cur";
 d.innerHTML=`<svg viewBox="0 0 18 18"><path d="M1 1l6 15 2.4-6.2L16 7.4z" fill="${c}" stroke="#fff" stroke-width="1"/></svg><span style="background:${c}">${n}</span>`;ov.append(d);return d;});
$(".agt").textContent=cur.length+" agents";
const park=()=>cur.forEach((c,i)=>{c.style.transition="none";c.style.opacity=1;c.style.transform=`translate(${i%2?innerWidth+60:-80}px,${40+i*(innerHeight-80)/cur.length}px)`;});
/* ---------- Helpers ---------- */
let run=0;
let paused=false,pausedTotal=0,pauseAt=0,spd=1,snd=(()=>{try{return sessionStorage.getItem("sv_mute")==="0";}catch(e){return false;}})(),ac=null;
const ICO={pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>',on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 010 6M19 7a7 7 0 010 10"/></svg>',off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'};
ICO.tune='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>';ICO.x='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const tnow=()=>performance.now()-pausedTotal;
const gate=async()=>{while(paused)await new Promise(r=>setTimeout(r,60));};
const sleep=async ms=>{await new Promise(r=>setTimeout(r,ms/spd));await gate();},fr=async()=>{await new Promise(r=>requestAnimationFrame(r));await gate();};
const tone=(f,d,v=.04,t="sine")=>{if(!snd||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=t;o.frequency.value=f;g.gain.setValueAtTime(Math.min(1,v*2.5),n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d);}catch(e){}};
function syncUI(){const b=$("#pause");b.disabled=!building;b.innerHTML=paused?ICO.play:ICO.pause;b.dataset.tip=paused?"Resume build":"Pause build";b.setAttribute("aria-label",b.dataset.tip);const s=$("#state");s.textContent=building?(paused?"Paused":"Assembling"):"Complete";s.className="pill "+(building&&!paused?"run":building?"":"done");const cb=$("#code-btn"),open=$("#drawer").classList.contains("open");cb.disabled=building;cb.dataset.tip=building?"Available after the build":open?"Hide code":"Show code";cb.setAttribute("aria-label",cb.dataset.tip);}
function showDone(t){$("#dnt").textContent=t;$("#ctl").classList.add("done");}
function closeCode(){$("#drawer").classList.remove("open");document.body.classList.remove("dr");$("#code-btn").setAttribute("aria-expanded","false");}
const prog=n=>{$("#cnt").textContent=`${n} / ${els.length} elements`;$("#pgf").style.width=n/els.length*100+"%";};
const code=$("#code"),tl=$("#tl"),lines=[];
const hl=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;")
 .replace(/ ([\w-]+)=(?=")/g,' <i class=a>$1</i>=').replace(/"[^"]*"/g,m=>`<i class=s>${m}</i>`).replace(/&lt;\/?[\w-]+/g,m=>`<i class=k>${m}</i>`);
const T=["$ npm install","✔ dependencies ready","$ npm run build","✔ layout compiled","✔ copy compiled","✔ motion compiled","✔ colors compiled","✔ build successful","$ wrangler pages deploy","✔ deployed to Cloudflare Pages"];
let tn=0;const term=n=>{while(tn<T.length&&tn<=n){const d=document.createElement("div");d.textContent=T[tn];if(T[tn][0]==="✔")d.className="ok";tl.append(d);tn++;}$("#term").scrollTop=1e9;};
async function typeEl(el,id){
 const tot=el._n.reduce((a,x)=>a+x.t.length,0),k=Math.max(1,Math.ceil(tot/36*spd));
 for(let i=0;i<tot;i+=k){if(id!==run)return;paint(el._n,i);if(snd&&(i/k)%3===0)tone(1400+Math.random()*300,.02,.025,"square");await fr();}
 paint(el._n,tot);
}
const lbl=e=>{const c=[...e.classList].find(x=>!["b","on","sw","feat","pri","sm"].includes(x));return e.tagName.toLowerCase()+(e.id?"#"+e.id:c?"."+c:"");};
const fx=r=>{const d=document.createElement("div");d.className="fx";Object.assign(d.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});ov.append(d);setTimeout(()=>d.remove(),650);};
const ripple=(x,y)=>{const d=document.createElement("div");d.className="rp";d.style.left=x+"px";d.style.top=y+"px";ov.append(d);setTimeout(()=>d.remove(),550);};
function mkBox(lb){
 const mk=(c,h)=>{const d=document.createElement("div");d.className=c;if(h)d.innerHTML=h;return d;};
 const bx=mk("bx","<s></s><s></s><s></s><s></s><u></u><em></em>"),g=[mk("gv"),mk("gv"),mk("gh"),mk("gh")];
 ov.append(bx,...g);bx.querySelector("u").textContent=lb;
 return{set(l,t,w,h){Object.assign(bx.style,{left:l+"px",top:t+"px",width:w+"px",height:h+"px"});
  bx.lastChild.textContent=`${Math.round(w)} × ${Math.round(h)}`;
  g[0].style.left=l+"px";g[1].style.left=l+w+"px";g[2].style.top=t+"px";g[3].style.top=t+h+"px";},
  rm(){bx.remove();g.forEach(x=>x.remove());}};
}
/* One cursor builds one element: fly in, drag a box, pop, type */
async function build(el,ci,id){const a=$$(".av")[ci];if(a)a.classList.add("act");try{await buildInner(el,ci,id);}finally{if(a)a.classList.remove("act");}}
async function buildInner(el,ci,id){
 const c=cur[ci];
 el.scrollIntoView({block:"nearest",inline:"nearest"});
 let r=el.getBoundingClientRect();
 c.style.transition=`transform ${.6/spd}s cubic-bezier(.3,.7,.3,1)`;
 c.style.transform=`translate(${r.left}px,${r.top}px)`;
 await sleep(520);if(id!==run)return;
 const tag=c.lastChild,nm=NM[ci][0],bx=mkBox(lbl(el));c.style.transition="none";tag.textContent=nm+" · drawing";ripple(r.left,r.top);tone(520,.05,.03);
 const t0=tnow(),D=560;
 for(;;){
  if(id!==run){bx.rm();return;}
  const p=Math.min(1,(tnow()-t0)*spd/D),e=1-Math.pow(1-p,3);
  r=el.getBoundingClientRect();
  bx.set(r.left,r.top,r.width*e,r.height*e);
  c.style.transform=`translate(${r.left+r.width*e}px,${r.top+r.height*e}px)`;
  if(p>=1)break;await fr();
 }
 await sleep(130);bx.rm();if(id!==run)return;
 fx(el.getBoundingClientRect());el.classList.add("on");tone(760,.1,.04,"triangle");tag.textContent=nm+" · typing";await typeEl(el,id);tag.textContent=nm;
}
async function pool(list,id,onDone){
 let i=0;
 await Promise.all(cur.map(async(_,ci)=>{while(i<list.length&&id===run){const el=list[i++];await build(el,ci,id);if(id===run)onDone();}}));
}
/* ---------- Real source: read from this very file ---------- */
const FILES=[["html","index.html","h"],["c0","css/base/base.css","c"],["c1","css/layout/window.css","c"],["c2","css/sections/hero.css","c"],["c3","css/sections/content.css","c"],["c4","css/components/buttons.css","c"],["c5","css/components/cards.css","c"],["c6","css/components/tags.css","c"],["c7","css/components/terminal.css","c"],["c8","css/components/forms.css","c"],["c9","css/components/code-viewer.css","c"],["c10","css/components/palette.css","c"],["c11","css/effects/build.css","c"],["c12","css/effects/fun.css","c"],["c13","css/responsive/responsive.css","c"],["j0","js/data/projects.js","j"],["j1","js/data/skull.js","j"],["j2","js/features/effects.js","j"],["j3","js/features/terminal.js","j"],["j4","js/features/palette.js","j"],["j5","js/app.js","j"]];
const V={},LG={};
FILES.forEach(([k,p,l])=>{V[k]={t:[],l:[]};LG[k]=l;});
let view="html",shown=0,target=0,building=false;
$("#files").innerHTML=FILES.map(([k,p],i)=>`<button data-v="${k}"${i?"":' aria-current="true"'}>${p.replace("assets/","")}</button>`).join("");
const ready=Promise.all(FILES.map(async([k,p])=>{
 let t="";
 try{const r=await fetch(p,{cache:"no-store"});if(r.ok)t=await r.text();}catch(e){}
 if(!t)t=(window.SOURCE_FILES||{})[p]||"Source unavailable here. Serve the site over http to read "+p+".";
 t.split("\n").forEach(x=>{V[k].t.push(x.replace(/\r$/,""));V[k].l.push(LG[k]);});
}));
const RJ=/(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(?:const|let|var|function|return|if|else|for|while|await|async|new|of|in|true|false|null|try|catch|class)\b/g;
const RC=/(\/\*.*?\*\/)|("[^"]*"|'[^']*')|([\w-]+)(?=\s*:)/g;
const cj=(t,l)=>{const h=t.replace(/&/g,"&amp;").replace(/</g,"&lt;");
 return h.replace(l==="j"?RJ:RC,(m,c,s)=>c?`<i class=c>${m}</i>`:s?`<i class=s>${m}</i>`:`<i class=${l==="j"?"k":"a"}>${m}</i>`);};
const range=(v,a,b)=>{let h="";for(let i=a;i<b;i++){const l=V[v].l[i],t=V[v].t[i];h+=`<div>${(l==="h"?hl(t):cj(t,l))||" "}</div>`;}return h;};
function setView(v){view=v;code.innerHTML=range(v,0,v==="html"?shown:V[v].t.length);code.scrollTop=v==="html"?1e9:0;}
/* Real code streams into the editor as the page gets built */
async function streamer(id){
 while(id===run&&(building||shown<target)){
  if(shown<target){const n=Math.min(target,shown+4);if(view==="html"){code.insertAdjacentHTML("beforeend",range("html",shown,n));code.scrollTop=1e9;}shown=n;}
  await fr();
 }
}
/* ---------- Run, skip, replay ---------- */
function clearBoxes(){$$(".bx,.gv,.gh,.fx,.rp",ov).forEach(x=>x.remove());}
function finish(){
 run++;clearBoxes();building=false;paused=false;syncUI();
 els.forEach(e=>{e.classList.add("on");paint(e._n,1e9);});
 shown=target=V.html.t.length;setView(view);
 tn=0;tl.innerHTML="";term(T.length);
 cur.forEach(c=>{c.style.transition="opacity .3s";c.style.opacity=0;});
 prog(els.length);showDone("Site ready");$("#pg").style.opacity=0;markSeen();
}
const SEEN="sv_built";
const seen=()=>{try{return sessionStorage.getItem(SEEN)==="1";}catch(e){return false;}};
const markSeen=()=>{try{sessionStorage.setItem(SEEN,"1");}catch(e){}};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
async function start(){
 if(reduced){finish();return;}
 const id=++run;paused=false;closeCode();const t0b=tnow();$("#ctl").classList.remove("done","gone");$("#cbk").hidden=true;clearBoxes();
 els.forEach(e=>{e.classList.remove("on");paint(e._n,0);});
 code.innerHTML="";tl.innerHTML="";tn=0;shown=target=0;view="html";$$("#files button").forEach((b,k)=>k?b.removeAttribute("aria-current"):b.setAttribute("aria-current","true"));$("#tab").textContent="index.html";$("#pg").style.cssText="width:0%;opacity:1";prog(0);
 $("#prev").scrollTop=0;scrollTo(0,0);park();building=true;syncUI();streamer(id);
 const N=els.length;let done=0;
 const tick=()=>{done++;term(Math.floor(done*T.length/N)-1);target=Math.ceil(done/N*V.html.t.length);$("#pg").style.width=done/N*100+"%";prog(done);};
 await pool(shell,id,tick);if(id!==run)return;
 await pool(rest,id,tick);if(id!==run)return;
 term(T.length);building=false;syncUI();tone(880,.12,.04);setTimeout(()=>tone(1320,.2,.04),120);target=V.html.t.length;prog(els.length);showDone("Built by "+cur.length+" agents in "+((tnow()-t0b)/1000).toFixed(1)+"s");markSeen();setTimeout(()=>{$("#pg").style.opacity=0},800);
 cur.forEach(c=>{c.style.transition="opacity .6s";c.style.opacity=0;});
}
$("#skip").onclick=finish;
$("#pause").onclick=()=>{if(!building)return;paused=!paused;if(paused)pauseAt=performance.now();else pausedTotal+=performance.now()-pauseAt;syncUI();};
$("#min").onclick=function(){const m=$("#ctl").classList.toggle("min");this.innerHTML=m?ICO.tune:ICO.x;this.dataset.tip=m?"Show controls":"Minimize";this.setAttribute("aria-label",m?"Show controls":"Minimize controls");this.setAttribute("aria-expanded",!m);};
$("#golive").onclick=()=>{closeCode();$("#ctl").classList.add("gone");const c=$("#cbk");c.hidden=false;c.focus();};
$("#cbk").onclick=function(){$("#ctl").classList.remove("gone");this.hidden=true;$("#golive").focus();};
const SP=[.5,1,2,4];
$("#speed").onclick=function(){spd=SP[(SP.indexOf(spd)+1)%SP.length];this.textContent=spd+"×";};
const sndUI=()=>{const b=$("#snd");b.setAttribute("aria-pressed",snd);b.innerHTML=(snd?ICO.on:ICO.off)+`<span>${snd?"Sound on":"Enable sound"}</span>`;};
const wake=()=>{if(!snd)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}};
["pointerdown","keydown"].forEach(ev=>addEventListener(ev,wake,{passive:true}));
sndUI();
$("#snd").onclick=function(){snd=!snd;try{sessionStorage.setItem("sv_mute",snd?"0":"1");}catch(e){}sndUI();if(snd){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){}tone(660,.08);}};
$("#code-btn").onclick=function(){const o=$("#drawer").classList.toggle("open");document.body.classList.toggle("dr",o);this.dataset.tip=o?"Hide code":"Show code";this.setAttribute("aria-label",this.dataset.tip);this.setAttribute("aria-expanded",o);};
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").classList.contains("open"))$("#code-btn").click();});
$("#replay").onclick=start;
/* ---------- Interactivity ---------- */
$$("[data-t]").forEach(b=>b.addEventListener("click",()=>$("#"+b.dataset.t).scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"})));
$$("#files button").forEach(b=>b.addEventListener("click",()=>{
 $$("#files button").forEach(x=>x.removeAttribute("aria-current"));b.setAttribute("aria-current","true");
 $("#tab").textContent=b.textContent;setView(b.dataset.v);
}));
$$("#flt button").forEach(b=>b.addEventListener("click",()=>{
 $$("#flt button").forEach(x=>x.setAttribute("aria-pressed",x===b));
 const f=b.dataset.f;$("#cg").classList.toggle("f",f!=="all");
  $$("#cg .card").forEach(c=>{const m=f==="all"||(f==="os"?c.dataset.os:f==="bot"?c.dataset.bot:c.dataset.g===f);c.hidden=!m;if(m){c.classList.remove("sw");void c.offsetWidth;c.classList.add("sw");}});
}));
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),2200);};
window.UI={toast};
$$("[data-mail]").forEach(a=>{const u="mailto:"+MAIL;a.href=a.getAttribute("href").includes("subject=")?u+"?subject=Project%20enquiry":u;});
$("#cp").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(MAIL);toast("Email copied");}
 catch(e){const a=document.createElement("textarea");a.value=MAIL;document.body.append(a);a.select();let ok=false;try{ok=document.execCommand("copy");}catch(_){}a.remove();toast(ok?"Email copied":"Copy failed: "+MAIL);}
});
$("#cf").addEventListener("submit",e=>{
 e.preventDefault();
 const n=$("#fn").value.trim(),m=$("#fe").value.trim(),b=$("#fm").value.trim();
  location.href="mailto:"+MAIL+"?subject="+encodeURIComponent("Message from "+n)+"&body="+encodeURIComponent(b+"\n\n"+n+" ("+m+")");
});
const clock=()=>{$("#clk").textContent=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});};
clock();setInterval(clock,1000);
ready.then(()=>{if(seen()){finish();$("#ctl").classList.add("gone");$("#cbk").hidden=false;}else start();});
})();
