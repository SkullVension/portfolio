/* Interactive terminal feature */
(()=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const {P,GL,SRC,MAIL}=window.SITE_DATA;
/* ---------- Interactive terminal ---------- */
const tout=$("#tout"),tcmd=$("#tcmd"),hist=[];let hi=0;
const esc=x=>String(x??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const su=u=>{const s=String(u||"");return /^https:\/\//i.test(s)||/^mailto:[^<>"\s]+$/i.test(s)?s:"#";};
const out=(h,c)=>{const d=document.createElement("div");if(c)d.className=c;d.innerHTML=h;tout.append(d);tout.scrollTop=1e9;};
const lk=(u,t)=>`<a href="${esc(su(u))}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,"");
const proj=a=>a&&P.find(p=>norm(p[0])===norm(a));
const SK=window.SKULL_ASCII||[];

/* ---------- Secret: pretend file system, one-time sudo token, root ---------- */
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){}return null;};
const cy=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return String(4294967296*(2097151&b)+(a>>>0));};
const PW="5434986081455186";
const HOME="/home/visitor";
let root=ss("sv_root")==="1",tok=0,cwd=HOME,pwMode=0,wiping=false,aborted=false;
const F={},D=(p,k,r)=>{F[p]={d:k,r};},T=(p,t,r)=>{F[p]={t,r};};
D("/",["home","var","etc","vault"]);D("/home",["visitor"]);D(HOME,["about.txt","projects.txt",".profile"]);
T(HOME+"/about.txt","SkullVension, a full-stack developer building creative web projects and automation tools. Into cybersecurity — not an expert, but a curious script kiddie.");
T(HOME+"/projects.txt",P.map(p=>p[0]).join("\n"));
T(HOME+"/.profile","# you are not root. yet.\n# the way up is: cd ..");
D("/var",["log"]);D("/var/log",["boot.log","auth.log"]);
T("/var/log/boot.log","[ ok ] Started live-build.service\n[ ok ] Reached target agents.target (Layout, Copy, Motion, Color)\n[ ok ] Mounted /vault (root only)\n[ ok ] Reached target the-site.target");
T("/var/log/auth.log","sshd: Failed password for invalid user admin\nsshd: Failed password for invalid user root\nsudo: visitor : user NOT in sudoers\nbackup: rotated key fragment [rot13] tbg\nsshd: Connection closed by authenticating user");
D("/etc",["motd","shadow"]);
T("/etc/motd","Welcome to skullvension.\nOld arcade cheats still work on this machine.");
T("/etc/shadow","root:*:19000:0:99999:7:::\nvisitor:*:19000:0:99999:7:::\n# nothing useful here. the password is not stored in plain text.",true);
D("/vault",["key.txt"],true);
T("/vault/key.txt","== VAULT / key.txt ==\nThe root password has three parts, joined with dashes, in this order.\npart 1 : dmlzaXRvcg==\npart 2 : not here. the backup left it in the logs, rotated.\npart 3 : 59 33 4a 68 59 32 74 6c 5a 41 3d 3d   (it has layers)\nWhen you have it, run: su",true);
const res=p=>{p=(p||"").trim();if(p===""||p==="~")p=HOME;else if(p.startsWith("~/"))p=HOME+p.slice(1);if(!p.startsWith("/"))p=cwd+"/"+p;const o=[];p.split("/").forEach(s=>{if(!s||s===".")return;if(s==="..")o.pop();else o.push(s);});return "/"+o.join("/");};
const sym=()=>root?"#":"$";
const short=p=>p===HOME?"~":p;
const promptUI=()=>{const l=$(".tin"),p=$(".tin .ps");if(p)p.textContent=sym();if(l)l.classList.toggle("root",root);};
const perm=n=>(n.d?"d":"-")+(n.r?(n.d?"rwx------":"r--------"):(n.d?"rwxr-xr-x":"rw-r--r--"));
const owner=p=>(p===HOME||p.startsWith(HOME+"/")||p==="/home")?"visitor":"root";
const sleepw=ms=>new Promise(r=>setTimeout(r,ms));
function lsCmd(args,elev){
 const fl=args.filter(x=>/^-[a-z]+$/i.test(x)).join(""),ps=args.filter(x=>!/^-/.test(x)),all=/a/.test(fl),lg=/l/.test(fl);
 (ps.length?ps:[cwd]).forEach(a=>{
  const p=res(a),n=F[p];
  if(!n)return out(`ls: cannot access '${esc(a)}': No such file or directory`,"er");
  if(n.r&&!elev&&!root)return out(`ls: cannot open '${esc(a)}': Permission denied`,"er");
  const names=n.d?n.d.filter(x=>all||x[0]!=="."):[p.split("/").pop()],base=n.d?p:p.slice(0,p.lastIndexOf("/"))||"/";
  const line=x=>{const q=(base==="/"?"":base)+"/"+x,m=F[q]||{};return lg?`${perm(m)} ${owner(q)} ${esc(x)}${m.d?"/":""}`:esc(x)+(m.d?"/":"");};
  out("<pre>"+names.map(line).join(lg?"\n":"  ")+"</pre>");
 });
}
function catCmd(args,elev){
 if(!args.length)return out("usage: cat &lt;file&gt;","er");
 args.forEach(a=>{
  const n=F[res(a)];
  if(!n)return out(`cat: ${esc(a)}: No such file or directory`,"er");
  if(n.d)return out(`cat: ${esc(a)}: Is a directory`,"er");
  if(n.r&&!elev&&!root)return out(`cat: ${esc(a)}: Permission denied`,"er");
  out("<pre>"+esc(n.t)+"</pre>");
 });
}
/* The wipe: all on screen, nothing is touched. Only possible as root. */
async function wipe(){
 if(wiping)return;wiping=true;aborted=false;tcmd.disabled=true;
 const ab=e=>{if(e.ctrlKey&&e.key.toLowerCase()==="c"){aborted=true;}};document.addEventListener("keydown",ab);
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const files=["/index.html","/404.html","/robots.txt","/sitemap.xml","/rss.xml","/_headers","/vercel.json","/package.json","/README.md","/css/base/base.css","/css/components/terminal.css","/css/effects/fun.css","/js/app.js","/js/features/terminal.js","/js/features/effects.js","/js/features/palette.js","/js/pages/projects.js","/js/data/projects.js","/js/data/blog.js","/assets/img/og.png","/assets/img/projects/promptnest.webp","/assets/img/projects/visualhook.webp","/content/projects.json","/content/blog/pbkdf2-password-hashing.md","/content/blog/sqlite-for-a-discord-bot.md","/projects/index.html","/blog/index.html","/functions/api/[[path]].js","/home/visitor/about.txt","/etc/motd","/var/log/auth.log","/vault/key.txt"];
 out("rm: removing everything under /","er");
 let n=0;
 for(const f of files){if(aborted)break;out(`removed '${f}'`,"mu");n++;await sleepw(n%7===0?rnd(380,720):rnd(35,150));}
 document.removeEventListener("keydown",ab);
 if(aborted){out("^C","er");out("rm: interrupted. phew.");tcmd.disabled=false;wiping=false;tcmd.focus();return;}
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(reduced){out("kernel panic: / is empty","er");out("restoring from backup... done. nothing was really deleted.");tcmd.disabled=false;wiping=false;return;}
 const secs=["hero","about","stack","projects","blog","contact","terminal"].map(i=>document.getElementById(i)).filter(Boolean),prev=document.getElementById("prev");
 const errs=["kernel: EXT4-fs error (device sda1): ext4_lookup: inode not found","systemd: live-build.service: main process exited, status=137","agent[Layout]: lost connection to the page, exiting","agent[Copy]: nothing left to type, exiting","agent[Motion] and agent[Color]: killed"];
 let ov=null,ok=false;const cleanups=[];
 try{
 await sleepw(rnd(500,800));
 if(prev)prev.classList.add("wipe-glitch");
 let ei=0;
 for(const s of secs){
  s.classList.add("dead");
  if(ei<errs.length&&s.id!=="terminal")out(errs[ei++],"er");
  if(ei>=3&&prev)prev.classList.add("hard");
  await sleepw(rnd(600,950));
 }
 await sleepw(rnd(500,800));
 ov=document.createElement("div");ov.className="fx-wipe";ov.setAttribute("role","dialog");ov.setAttribute("aria-label","SKULL OS recovery");document.body.append(ov);
 requestAnimationFrame(()=>ov.classList.add("on"));
 const H=h=>{ov.innerHTML=h;};
 const sk=(window.SKULL_ASCII||[]).join("\n");
 const logo=sub=>`<div class="sp"><pre class="lg">${esc(sk)}</pre><div class="nm">SKULL OS</div>${sub||""}</div>`;
 await sleepw(900);
 /* long failing boot log */
 H('<pre class="log"></pre>');const log=ov.querySelector(".log");let tm=11.2;
 const line=(t,c)=>{const d=document.createElement("div");if(c)d.className=c;d.textContent=t;log.append(d);while(log.children.length>70)log.firstChild.remove();};
 const st=()=>{tm+=rnd(.02,.9);return "["+tm.toFixed(3).padStart(10," ")+"] ";};
 const bad=[["EXT4-fs error (device sda1): ext4_find_entry:1455: inode #2: reading directory lblock 0"],["blk_update_request: I/O error, dev sda, sector 2048 op 0x0:(READ)"],["Buffer I/O error on dev sda1, logical block 0, async page read"],["Failed to mount /home.","f"],["systemd[1]: live-build.service: Failed with result 'exit-code'."],["agent[Layout]: heartbeat lost"],["agent[Copy]: heartbeat lost"],["Failed to start Load Kernel Modules.","f"],["EXT4-fs (sda1): I/O error while writing superblock"],["ata1.00: exception Emask 0x0 SAct 0x0 SErr 0x0 action 0x6 frozen"],["ata1.00: failed command: READ DMA"],["ata1: hard resetting link"],["Failed to mount /var.","f"],["Failed to start Journal Service.","f"],["systemd[1]: journald.service: Main process exited, code=killed, status=9/KILL"],["agent[Motion]: heartbeat lost"],["agent[Color]: heartbeat lost"],["Failed to mount /etc.","f"],["Dependency failed for Local File Systems.","f"],["Dependency failed for the-site.target.","f"],["EXT4-fs error (device sda1): ext4_journal_check_start:83: Detected aborted journal"],["Aborting journal on device sda1-8."],["Failed to mount /vault.","f"],["INFO: task init:1 blocked for more than 120 seconds."],["watchdog: BUG: soft lockup - CPU#0 stuck for 22s! [init:1]"],["Failed to start Network Service.","f"],["systemd[1]: Failed to start default.target."],["Out of memory: Killed process 412 (node) total-vm:1204816kB"],["sd 0:0:0:0: [sda] tag#4 timing out command, waited 180s"],["Failed to start Restore Backup Service.","f"],["systemd[1]: Freezing execution."]];
 for(const [t,c] of bad){line(c==="f"?"[FAILED] "+t:st()+t,c==="f"?"e":"");await sleepw(Math.random()<.14?rnd(550,950):rnd(130,430));}
 const panic=["Kernel panic - not syncing: VFS: Unable to mount root fs on unknown-block(0,0)","CPU: 0 PID: 1 Comm: init Not tainted","Call Trace:"," dump_stack+0x4a/0x66"," panic+0x105/0x2f3"," mount_block_root+0x1e7/0x28b","---[ end Kernel panic - not syncing: VFS: Unable to mount root fs ]---"];
 for(let i=0;i<panic.length;i++){line(panic[i],i===0||i===panic.length-1?"e":"");await sleepw(rnd(220,520));}
 const cur=document.createElement("span");cur.className="cur";log.append(cur);
 await sleepw(2800);
 H('<pre class="log"><div>Restarting system.</div></pre>');await sleepw(1200);H("");await sleepw(1500);
 /* boot splash, then the recovery menu */
 const opts=[["restore","Restore from backup"],["check","Run disk check"],["off","Power off"]];
 const menu=()=>new Promise(res=>{
  let sel=0,left=25,stopped=false;
  H('<div class="mn"><div class="mt">SKULL OS recovery</div><div class="md">The system failed to start. Choose an option to continue.</div><div class="mo" role="listbox"></div><div class="mh">Use the arrow keys and Enter, or tap an option. Esc restores from backup.</div><div class="mc"></div></div>');
  const mo=ov.querySelector(".mo"),mc=ov.querySelector(".mc");
  const draw=()=>{mo.innerHTML=opts.map((o,i)=>`<div class="op${i===sel?" on":""}" role="option" aria-selected="${i===sel}" data-i="${i}">${i===sel?"&#9656;":"&nbsp;"} ${o[1]}</div>`).join("");mc.textContent=stopped?"":`Restoring automatically in ${left}s. Press any key to stop.`;};
  const done=v=>{clearInterval(iv);document.removeEventListener("keydown",kd);ov.removeEventListener("click",ck);res(v);};
  const kd=e=>{if(["ArrowUp","ArrowDown","Enter","Escape"].includes(e.key))e.preventDefault();stopped=true;if(e.key==="ArrowUp")sel=(sel+2)%3;else if(e.key==="ArrowDown")sel=(sel+1)%3;else if(e.key==="Enter")return done(opts[sel][0]);else if(e.key==="Escape")return done("restore");draw();};
  const ck=e=>{const t=e.target.closest&&e.target.closest(".op");if(t){sel=+t.dataset.i;return done(opts[sel][0]);}stopped=true;draw();};
  const iv=setInterval(()=>{if(stopped)return;left--;if(left<=0)return done("restore");draw();},1000);
  document.addEventListener("keydown",kd);ov.addEventListener("click",ck);cleanups.push(()=>{clearInterval(iv);document.removeEventListener("keydown",kd);});draw();
 });
 const check=async()=>{
  H('<pre class="log"></pre>');const l=ov.querySelector(".log"),w=(t,c)=>{const d=document.createElement("div");if(c)d.className=c;d.textContent=t;l.append(d);return d;};
  w("SKULL OS disk check 1.0");w("Checking /dev/sda1 ...");await sleepw(900);
  const pr=w("");let p=0,shown=false;
  while(p<100){p=Math.min(100,p+Math.ceil(rnd(2,9)));pr.textContent="scanning blocks... "+p+"%";if(p>60&&!shown){shown=true;w("error: 3 bad blocks in /vault (unrecoverable)","e");}await sleepw(rnd(110,300));}
  await sleepw(500);w("Check finished: 1 problem found, 0 fixed.");w("Try restoring from backup.");await sleepw(2600);
 };
 const off=async()=>{
  H("");await sleepw(1800);H('<div class="pw">it is not really off.<br>press any key or tap to power on.</div>');
  await new Promise(r=>{const g=()=>{document.removeEventListener("keydown",g);ov.removeEventListener("click",g);r();};document.addEventListener("keydown",g);ov.addEventListener("click",g);cleanups.push(()=>document.removeEventListener("keydown",g));setTimeout(g,15000);});
 };
 let choice="",needSplash=true;
 while(choice!=="restore"){
  if(needSplash){H(logo('<div class="spin"></div>'));await sleepw(2800);needSplash=false;}
  choice=await menu();
  if(choice==="check")await check();
  else if(choice==="off"){await off();needSplash=true;}
 }
 /* restore, with the logo on screen */
 H(logo('<div class="bar"><i></i></div><div class="pct"></div><div class="cf"></div>'));
 const bi=ov.querySelector(".bar i"),pc=ov.querySelector(".pct"),cf=ov.querySelector(".cf");
 let p=0;
 while(p<100){p=Math.min(100,p+(Math.random()<.2?0:Math.ceil(rnd(1,4))));bi.style.width=p+"%";pc.textContent="Restoring from backup... "+p+"%";cf.textContent=files[Math.min(files.length-1,Math.floor(p/100*files.length))];await sleepw(Math.random()<.1?rnd(500,1000):rnd(90,220));}
 pc.textContent="Restore complete.";cf.textContent="";await sleepw(1000);
 H(logo('<div class="sb">Starting SKULL OS...</div><div class="spin"></div>'));await sleepw(1900);
 ov.classList.remove("on");await sleepw(900);
 ok=true;
 }catch(e){ok=false;}
 finally{
  cleanups.forEach(f=>{try{f();}catch(_){}});
  secs.forEach(s=>s.classList.remove("dead"));if(prev)prev.classList.remove("wipe-glitch","hard");if(ov)ov.remove();
  tcmd.disabled=false;wiping=false;
 }
 tout.innerHTML="";
 if(!ok)return out("something went wrong during the wipe. the page was put back.","er");
 out("backup restored. nothing was really deleted. you are still root.");
 const rp=document.getElementById("replay");if(rp)rp.click();
}
function pwSubmit(v){
 tcmd.type="text";pwMode=0;
 if(cy(v)===PW){root=true;ss("sv_root","1");promptUI();out("su: authentication successful.");out("You are root now. Nothing here is protected anymore.");}
 else out("su: Authentication failure","er");
}
const HID={
 su:()=>{if(root)return out("you are already root.");pwMode=1;out("Password:");tcmd.type="password";tcmd.value="";},
 exit:()=>{if(root){root=false;ss("sv_root","0");promptUI();out("logout");}else out("there is nowhere to go.","er");}
};
HID.logout=HID.exit;
const CMD={
 help:()=>out("Commands: "+Object.keys(CMD).map(k=>"<b>"+esc(k)+"</b>").join(", ")+". Alias: <b>whoami</b> = about. Try the fun ones too."),
 about:()=>out("SkullVension, a full-stack developer building creative web projects and automation tools. Into cybersecurity — not an expert, just a curious script kiddie. Available for projects."),
 stack:()=>out("Node.js, Discord.js, SQLite, GitHub, Cloudflare Pages, Vercel"),
 projects:()=>{P.forEach(p=>out(`${lk(p[1],p[0])} <span class="mu">${esc(GL[p[2]])}</span>`));out('<span class="mu">Use <b>open &lt;name&gt;</b> or <b>source &lt;name&gt;</b>.</span>');},
 contact:()=>{out(`Email: ${lk("mailto:"+MAIL,MAIL)}`);out(`GitHub: ${lk("https://github.com/skullvension","github.com/skullvension")}`);out(`Instagram: ${lk("https://www.instagram.com/skullvension/","instagram.com/skullvension")}`);out(`X: ${lk("https://x.com/skullvension","x.com/skullvension")}`);},
 discord:()=>out(lk("https://discord.com/invite/7tSPQjtkhz","Join the Discord")),
 email:()=>{out("Opening your email app...");location.href="mailto:"+MAIL;},
 open:a=>{const p=proj(a);if(!p)return out("Usage: open &lt;project name&gt;. Type <b>projects</b> for the list.","er");out("Opening "+esc(p[0])+"...");window.open(p[1],"_blank","noopener,noreferrer");},
 source:a=>{const p=proj(a);if(!p)return out("Usage: source &lt;project name&gt;.","er");SRC[p[0]]?(out("Opening source for "+esc(p[0])+"..."),window.open(SRC[p[0]],"_blank","noopener,noreferrer")):out(esc(p[0])+" has no public source link.","er");},
 neofetch:()=>{
   const info=["<b>visitor</b>@<b>skullvension</b>","-----------------","Role: Full Stack Developer","Stack: Node.js, Discord.js, SQLite","Hosting: Cloudflare Pages, Vercel","Projects: "+P.length];
  const art=SK.length?'<pre class="sk">'+esc(SK.join("\n"))+"</pre>":"";
  out('<div class="nf">'+art+"<pre>"+info.join("\n")+"</pre></div>");
 },
 skull:()=>{if(!SK.length)return out("Skull art is not loaded.","er");out('<pre class="sk">'+esc(SK.join("\n"))+"</pre>");},
 palette:()=>{if(window.PAL)window.PAL.open();},
 sudo:a=>{
  const t=a.trim(),l=t.toLowerCase();
  if(l==="hire-me"||l==="hire me"){out("[sudo] password for visitor: ********");out("Access granted. Opening your email...");setTimeout(()=>{location.href="mailto:"+MAIL+"?subject=Project%20enquiry";},900);return;}
  if(!t)return out("usage: sudo &lt;command&gt;","er");
  if(!root&&!tok)return out("visitor is not in the sudoers file. This incident will be reported.","er");
  if(!root){tok=0;out('<span class="mu">[sudo] one-time token used</span>');}
  const [c,...r]=t.split(/\s+/),k=c.toLowerCase();
  if(k==="ls")return lsCmd(r,true);
  if(k==="cat")return catCmd(r,true);
  if(root){const f=CMD[k];if(f&&k!=="sudo")return f(r.join(" "));if(HID[k])return HID[k]();return out(`sudo: ${esc(c)}: command not found`,"er");}
  if(k==="cd")return out("sudo: cd: command not found","er");
  if(k==="rm"||k==="su"||k==="-i"||k==="-s"||k==="sh"||k==="bash")return out("sudo: a one-time token cannot open a root shell or remove things. The real password is needed.","er");
  out(`sudo: ${esc(c)}: not allowed with a one-time token`,"er");
 },
 hack:()=>{if(window.FX&&window.FX.rain()){out("Accessing the mainframe...");setTimeout(()=>out("Done. 0 files stolen, 1 skull collected."),4100);}else out("Hacking is disabled while reduced motion is on.","er");},
 skulls:()=>{if(!(window.FX&&window.FX.skulls()))out("Skulls are disabled while reduced motion is on.","er");},
 rm:a=>{
  if(!root)return out("Nice try. Permission denied.","er");
  const r=a.trim().split(/\s+/).filter(Boolean),sh=r.filter(x=>/^-[a-z]+$/i.test(x)).join(""),lo=r.filter(x=>x.startsWith("--")),tg=r.filter(x=>!x.startsWith("-"));
  const rf=(/r/i.test(sh)||lo.includes("--recursive"))&&(/f/.test(sh)||lo.includes("--force"));
  if(rf&&tg.includes("/*"))return wipe();
  if(rf&&tg.includes("/")){if(lo.includes("--no-preserve-root"))return wipe();out("rm: it is dangerous to operate recursively on '/'","er");return out("rm: use --no-preserve-root to override this failsafe","er");}
  out("rm: nothing was removed.","er");
 },
 ls:a=>lsCmd(a.split(/\s+/).filter(Boolean),false),
 cd:a=>{const p=res(a),n=F[p];if(!n||!n.d)return out(`cd: ${esc(a)}: No such directory`,"er");if(n.r&&!root)return out(`cd: ${esc(a)}: Permission denied`,"er");cwd=p;},
 pwd:()=>out(esc(cwd)),
 cat:a=>catCmd(a.split(/\s+/).filter(Boolean),false),
 clear:()=>{tout.innerHTML="";}
};
CMD.matrix=CMD.hack;CMD.whoami=CMD.about;
function exec(line){
 if(wiping)return;
 if(pwMode)return pwSubmit(line);
 const raw=line.trim();if(!raw)return;
 out(`<span class="mu">${esc(short(cwd))}</span> <span class="ps">${sym()}</span> ${esc(raw)}`,"cmd");
 const [c,...r]=raw.split(/\s+/),f=CMD[c.toLowerCase()]||HID[c.toLowerCase()];
 f?f(r.join(" ")):out(`command not found: ${esc(c)}. Type <b>help</b>.`,"er");
}
promptUI();
window.TERM={run:exec,token:()=>{if(root)return;tok=1;out('<span class="mu">[sudo] cheat code accepted: one-time token issued. It works for 1 sudo command.</span>');}};
tcmd.addEventListener("keydown",e=>{
 if(e.key==="Enter"){const v=tcmd.value;if(!pwMode&&v.trim())hist.push(v);hi=hist.length;exec(v);tcmd.value="";}
 else if(pwMode&&e.key==="Escape"){tcmd.type="text";tcmd.value="";pwMode=0;out("su: cancelled","er");}
 else if(pwMode&&(e.key==="ArrowUp"||e.key==="ArrowDown")){e.preventDefault();}
 else if(e.key==="ArrowUp"){e.preventDefault();if(hi>0)tcmd.value=hist[--hi];}
 else if(e.key==="ArrowDown"){e.preventDefault();hi=Math.min(hist.length,hi+1);tcmd.value=hist[hi]||"";}
 else if(e.key==="Tab"){e.preventDefault();const m=Object.keys(CMD).filter(k=>k.startsWith(tcmd.value.toLowerCase()));if(m.length===1)tcmd.value=m[0];}
});
$$(".tc").forEach(b=>b.addEventListener("click",()=>exec(b.dataset.q)));
$(".term").addEventListener("click",e=>{if(!e.target.closest("a"))tcmd.focus();});
})();
