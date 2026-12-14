// The page visitors see while the site is switched OFF: countdown, auto-return, progress snapshot, a tiny game, owner login.
import { esc } from "./shared.js";

const safeJson = o => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function maintenancePage({ msg = "", until = 0, since = 0, progress = null, title = "We’ll be back soon", accent = "#5b8cff" }) {
  const state = { until, since, now: Date.now(), progress };
  const acc = /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#5b8cff";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Back soon</title>
<script>try{var T=localStorage.getItem("theme");if(T!=="light"&&T!=="dark")T=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=T}catch(e){document.documentElement.dataset.theme="dark"}</script>
<style>
:root{color-scheme:dark;--bg:#07090f;--text:#e8ecf5;--muted:#9aa4b8;--card:rgba(14,18,30,.66);--field:#0e1220;--line:rgba(255,255,255,.14);--ok:#2ee6a0;--accent:${acc};--track:rgba(255,255,255,.1)}
:root[data-theme=light]{color-scheme:light;--bg:#f3f5fb;--text:#141a2b;--muted:#566077;--card:rgba(255,255,255,.78);--field:#fff;--line:rgba(20,26,43,.16);--ok:#12b57f;--track:rgba(20,26,43,.1)}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;padding:22px;overflow-x:hidden;text-align:center}
.bg{position:fixed;inset:0;z-index:-1;overflow:hidden}.bg i{position:absolute;width:55vmax;height:55vmax;border-radius:50%;filter:blur(90px);opacity:.42;animation:drift 22s ease-in-out infinite alternate}
.bg i:nth-child(1){background:var(--accent);top:-20%;left:-10%}.bg i:nth-child(2){background:#12c48b;bottom:-25%;right:-10%;animation-duration:28s}.bg i:nth-child(3){background:#8a3cff;top:30%;left:35%;animation-duration:34s;opacity:.28}
@keyframes drift{to{transform:translate(12vmax,8vmax) scale(1.2)}}
.wrap{width:min(560px,100%);display:grid;gap:14px}
.card{background:var(--card);backdrop-filter:blur(14px);border:1px solid var(--line);border-radius:20px;padding:22px}
.chip{display:inline-flex;align-items:center;gap:8px;font-size:.78rem;font-weight:600;padding:5px 12px;border-radius:99px;border:1px solid var(--line);color:var(--muted)}
.chip i{width:9px;height:9px;border-radius:50%;background:#f5b942;animation:pulse 1.8s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(245,185,66,.7)}70%{box-shadow:0 0 0 10px rgba(245,185,66,0)}100%{box-shadow:0 0 0 0 rgba(245,185,66,0)}}
.wrench{font-size:3rem;display:inline-block;animation:wob 2.4s ease-in-out infinite;transform-origin:70% 70%}@keyframes wob{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(16deg)}}
h1{font-size:clamp(1.7rem,6vw,2.3rem);margin:8px 0 6px;letter-spacing:-.02em}
.why{font-size:1.1rem;max-width:34ch;margin:10px auto 0;overflow-wrap:anywhere}p.m{color:var(--muted)}
.cd{display:flex;justify-content:center;gap:10px;margin-top:16px}.cd div{min-width:68px;padding:10px 6px;border-radius:14px;background:color-mix(in srgb,var(--text) 6%,transparent);border:1px solid var(--line)}
.cd b{display:block;font-size:1.7rem;font-variant-numeric:tabular-nums}.cd small{color:var(--muted);font-size:.7rem;text-transform:uppercase;letter-spacing:.06em}
.row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:16px}
button,input{font:inherit;color:var(--text)}
.btn{cursor:pointer;padding:9px 16px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--text) 6%,transparent);transition:transform .2s,border-color .2s}.btn:hover{transform:translateY(-2px);border-color:var(--accent)}
.btn.on{border-color:var(--ok)}
input{padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--field)}
.bar{height:16px;border-radius:99px;background:var(--track);overflow:hidden;border:1px solid var(--line);margin-top:10px}.bar span{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--accent),var(--ok));transition:width 1.6s cubic-bezier(.2,.8,.2,1)}
.muted{color:var(--muted);font-size:.88rem}
#game{position:relative;height:210px;margin-top:12px;border-radius:16px;border:1px dashed var(--line);overflow:hidden;touch-action:manipulation;user-select:none}
.bub{position:absolute;border:0;border-radius:50%;cursor:pointer;background:radial-gradient(circle at 30% 30%,#fff9,var(--accent));box-shadow:0 0 14px color-mix(in srgb,var(--accent) 60%,transparent);animation:rise var(--d,3.2s) linear forwards}
.bub.g{background:radial-gradient(circle at 30% 30%,#fff9,var(--ok))}@keyframes rise{from{transform:translateY(0)}to{transform:translateY(-260px)}}
.pop{animation:none!important;transform:scale(1.6);opacity:0;transition:.18s}
details{color:var(--muted);font-size:.85rem}summary{cursor:pointer}
.back{position:fixed;inset:0;display:none;place-items:center;background:var(--bg);z-index:9;font-size:1.4rem}.back.show{display:grid}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head>
<body><div class="bg"><i></i><i></i><i></i></div>
<div class="wrap">
 <div class="card"><span class="chip"><i></i><span id="chip">Maintenance in progress</span></span>
  <div style="margin-top:14px"><span class="wrench" aria-hidden="true">🔧</span></div>
  <h1>${esc(title)}</h1>
  ${msg ? `<p class="why">${esc(msg)}</p>` : `<p class="m">The site is temporarily offline while we make some improvements.</p>`}
  <div class="cd" id="cd" hidden><div><b id="h">00</b><small>hours</small></div><div><b id="mi">00</b><small>min</small></div><div><b id="s">00</b><small>sec</small></div></div>
  <p class="muted" id="sub" style="margin-top:14px"></p>
  <div class="row"><button class="btn on" id="chk" type="button">Check now</button><button class="btn" id="cp" type="button">Copy link</button></div>
  <p class="muted" id="st" style="margin-top:10px" role="status"></p>
 </div>
 <div class="card" id="pc" hidden><b>While you wait: where things stand</b><p class="muted" id="pt" style="margin-top:4px"></p><div class="bar"><span id="pb"></span></div></div>
 <div class="card"><b>Pop the bubbles</b> <span class="muted">· 20 seconds, as many as you can</span>
  <div class="row" style="margin-top:8px"><button class="btn" id="go" type="button">Start</button><span class="muted" id="sc" style="align-self:center">Score 0 · Best 0</span></div>
  <div id="game" aria-label="Bubble game"></div></div>
 <div class="card"><details><summary>Owner login</summary><p style="margin-top:12px"><input id="p" type="password" placeholder="Admin password" autocomplete="current-password"> <button class="btn on" id="b" type="button">Turn site on</button></p><p class="muted" id="m"></p></details></div>
</div>
<div class="back" id="back">✅ We’re back! Loading…</div>
<script>
const S=${safeJson(state)},$=i=>document.getElementById(i),skew=S.now-Date.now();let until=S.until,since=S.since;
const rel=ms=>{const m=Math.round(ms/60000),h=Math.round(m/60);return m<2?"just now":m<60?m+" minutes ago":h<48?h+" hours ago":Math.round(h/24)+" days ago"};
function tick(){const now=Date.now()+skew;
 if(until){const r=until-now;$("cd").hidden=r<=0;if(r>0){const t=Math.floor(r/1000);$("h").textContent=String(Math.floor(t/3600)).padStart(2,"0");$("mi").textContent=String(Math.floor(t%3600/60)).padStart(2,"0");$("s").textContent=String(t%60).padStart(2,"0");$("sub").textContent="Expected back around "+new Date(until).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+(new Date(until).toDateString()!==new Date().toDateString()?" on "+new Date(until).toLocaleDateString([],{day:"numeric",month:"short"}):"")+".";}else $("sub").textContent="Any moment now… this page checks automatically."}
 else $("sub").textContent=since?"Offline since "+rel(now-since)+". This page checks automatically.":"This page checks automatically."}
async function check(manual){try{const r=await fetch("/api/site",{cache:"no-store"});const j=await r.json();if(j.on){$("back").classList.add("show");setTimeout(()=>location.reload(),1200);return}
 until=j.until||0;since=j.since||since;if(manual)$("st").textContent="Still offline. Checked just now.";tick()}catch(e){if(manual)$("st").textContent="Couldn’t reach the server. Will keep trying."}}
$("chk").onclick=()=>{$("st").textContent="Checking…";check(true)};
$("cp").onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$("st").textContent="Link copied."}catch(e){$("st").textContent="Couldn’t copy."}};
tick();setInterval(tick,1000);setInterval(()=>check(false),15000);
if(S.progress){const p=S.progress;$("pc").hidden=false;$("pt").textContent=p.title+" · "+p.overall+"% overall · "+p.done+"/"+p.total+" tasks done";requestAnimationFrame(()=>requestAnimationFrame(()=>$("pb").style.width=p.overall+"%"))}
/* game */
let score=0,best=+(localStorage.getItem("mbest")||0),run=false,tm=0,sp=0;const G=$("game"),rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const show=()=>$("sc").textContent="Score "+score+" · Best "+best;show();
function spawn(){if(!run)return;const b=document.createElement("button"),s=34+Math.random()*30;b.className="bub"+(Math.random()<.2?" g":"");b.setAttribute("aria-label","bubble");
 b.style.cssText="width:"+s+"px;height:"+s+"px;left:"+Math.random()*(G.clientWidth-s)+"px;bottom:-"+s+"px;--d:"+(rm?6:2.6+Math.random()*1.6)+"s";
 b.onclick=()=>{if(!run)return;score+=b.classList.contains("g")?3:1;show();b.classList.add("pop");setTimeout(()=>b.remove(),180)};
 G.appendChild(b);setTimeout(()=>b.remove(),rm?6000:4400);setTimeout(spawn,rm?700:380+Math.random()*320)}
$("go").onclick=()=>{if(run)return;score=0;run=true;tm=20;$("go").textContent="20s";G.innerHTML="";show();spawn();
 const iv=setInterval(()=>{tm--;$("go").textContent=tm+"s";if(tm<=0){clearInterval(iv);run=false;if(score>best){best=score;try{localStorage.setItem("mbest",best)}catch(e){}}show();$("go").textContent="Play again";G.innerHTML=""}},1000)};
/* owner */
$("b").onclick=async()=>{const m=$("m");m.textContent="Working...";const r=await fetch("/api/site",{method:"POST",headers:{"content-type":"application/json","x-admin-password":$("p").value},body:JSON.stringify({on:true})}).catch(()=>null);
 if(r&&r.ok){m.textContent="Site is back on. Reloading...";setTimeout(()=>location.reload(),6000)}else m.textContent=r?(r.status===401?"Wrong password.":r.status===429?"Too many attempts. Try again in 15 minutes.":"Error "+r.status):"Network error"};
</script></body></html>`;
}
