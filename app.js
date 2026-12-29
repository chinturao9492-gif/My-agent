const $ = id => document.getElementById(id);
const VIEWS = ["dashboard","full","profile","reel","competitor","research","ideas","script","editing","metrics","settings"];
const DEFAULT_BACKEND = "https://script.google.com/macros/s/AKfycbzXF15a_B1CCdH-0xcG4cxgMganAq6XXZAq4vdJVoSl7gRKWeN7D4_ZsVlc5IxbRAQv/exec";
let backend = localStorage.getItem("vm_backend_url_v2") || DEFAULT_BACKEND;
$("backendUrl").value = backend;
$("mDate").value = new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
$("appToken").value = localStorage.getItem("vm_app_token") || "";

function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000)}
function go(view){VIEWS.forEach(v=>$("view-"+v).classList.toggle("active",v===view));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));const names={full:"Full Analysis",dashboard:"Dashboard",profile:"My Page Analyzer",reel:"Reels Analyzer",competitor:"Competitor Analyzer",research:"Trend Research",ideas:"Content Ideas",script:"Telugu Script Writer",editing:"Video Editing Planner",metrics:"Growth Tracker",settings:"Setup & Settings"};$("pageTitle").textContent=names[view]||view;window.scrollTo(0,0);if(view==="dashboard")loadDashboard()}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
$("refreshBtn").addEventListener("click",()=>loadDashboard());
function saveSettings(){backend=$("backendUrl").value.trim()||DEFAULT_BACKEND;$("backendUrl").value=backend;localStorage.setItem("vm_backend_url_v2",backend);localStorage.setItem("vm_app_token",$("appToken").value.trim())}
$("saveUrl").addEventListener("click",()=>{saveSettings();toast("Settings saved in this browser.")});

// POST వాడుతున్నాం: పెద్ద transcript పంపినా URL limit సమస్య రాదు.
// text/plain వల్ల CORS preflight అవసరం ఉండదు.
async function api(params){
  if(!backend)throw new Error("First add your Apps Script Web App URL in Setup & Settings.");
  const ctl=new AbortController();
  const timer=setTimeout(()=>ctl.abort(),360000);
  try{
    const res=await fetch(backend,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({...params,token:localStorage.getItem("vm_app_token")||""}),signal:ctl.signal});
    if(!res.ok)throw new Error("Apps Script error "+res.status+". Check the deployment.");
    return await res.json();
  }catch(e){
    if(e.name==="AbortError")throw new Error("Request timed out. Please try again.");
    if(e instanceof TypeError||e instanceof SyntaxError)throw new Error("Could not reach Apps Script. Check the /exec URL and set access to Anyone.");
    throw e;
  }finally{clearTimeout(timer)}
}
async function call(action,params={},resultId){
  const target=resultId?$(resultId):null;
  if(target){target.classList.add("show");target.innerHTML="<h3>Working…</h3>Researching and generating your result. Please wait."}
  try{
    const data=await api({action,...params});
    if(!data.ok)throw new Error(data.error||"Request failed");
    if(target)renderResult(target,data);
    toast("Completed successfully.");
    return data;
  }catch(e){if(target){target.classList.add("show");target.innerHTML="<h3>Could not complete</h3>"+esc(e.message)}toast(e.message);throw e}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderResult(el,data){
  let html="";
  if(data.items&&data.items.length){html+="<h3>Research sources</h3><div class='source-list'>"+data.items.map(x=>`<p><b>${esc(x.title)}</b><br><small>${esc(x.date||"")}</small><br><a href="${esc(x.url)}" target="_blank" rel="noopener">Open source ↗</a><br><span>${esc(x.snippet||"")}</span></p>`).join("")+"</div><hr style='border-color:#30405e;margin:18px 0'>"}
  if(data.result)html+="<h3>AI Analysis</h3>"+esc(data.result);
  if(data.report)html+="<h3>Research report</h3>"+esc(data.report);
  if(data.databaseUrl)html+=`<p>Database created: <a href="${esc(data.databaseUrl)}" target="_blank">Open Google Sheet ↗</a></p>`;
  if(data.message)html+="<p>"+esc(data.message)+"</p>";
  if(data.notice)html+="<p><small>"+esc(data.notice)+"</small></p>";
  if(data.counts)html+="<p>Saved ideas: "+data.counts.ideas+" · Scripts: "+data.counts.scripts+" · Reports: "+data.counts.reports+" · Metrics: "+data.counts.metrics+"</p>";
  if(data.reply)html+="<p>"+esc(data.reply)+"</p>";
  el.innerHTML=html||"<h3>Done</h3>";
}
async function loadDashboard(){try{const d=await api({action:"getDashboard"});if(d.ok){$("countIdeas").textContent=d.counts.ideas;$("countScripts").textContent=d.counts.scripts;$("countReports").textContent=d.counts.reports;$("countMetrics").textContent=d.counts.metrics}}catch(e){$("countIdeas").textContent="—";$("countScripts").textContent="—";$("countReports").textContent="—";$("countMetrics").textContent="—"}}
$("testBackend").addEventListener("click",async()=>{saveSettings();$("connectionStatus").textContent="Testing…";try{const d=await api({action:"health"});$("connectionStatus").textContent=d.ok?`Connected: ${d.app} v${d.version} · Database ${d.database?"ready":"not set up"}`:"Backend error";}catch(e){$("connectionStatus").textContent=e.message}});
["fMine","fOthers","fMyReels","fOtherReels","fTopic"].forEach(id=>{const v=localStorage.getItem("vm_"+id);if(v!==null)$(id).value=v;$(id).addEventListener("input",()=>localStorage.setItem("vm_"+id,$(id).value))});
async function shrink(file,owner){
  const bmp=await createImageBitmap(file);
  const k=Math.min(1,1280/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");c.width=bmp.width*k;c.height=bmp.height*k;
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return {owner,data:c.toDataURL("image/jpeg",0.8).split(",")[1]};
}
async function fullAnalysis(){
  const mine=[...$("fMyShots").files],others=[...$("fOtherShots").files];
  if(mine.length+others.length>12){toast("మొత్తం 12 screenshots వరకే.");return}
  const images=await Promise.all([...mine.map(f=>shrink(f,"mine")),...others.map(f=>shrink(f,"other"))]);
  return call("fullAnalysis",{myProfile:$("fMine").value,otherProfiles:$("fOthers").value,myReels:$("fMyReels").value,otherReels:$("fOtherReels").value,topic:$("fTopic").value,images},"fullResult");
}
const actions={
fullAnalysis,
igAnalysis:()=>call("igAnalysis",{usernames:$("igUsers").value},"igResult"),
analyzeProfile:()=>call("analyzeProfile",{username:$("pUsername").value,profileUrl:$("pUrl").value,bio:$("pBio").value,niche:$("pNiche").value,followers:$("pFollowers").value,recentReels:$("pReels").value,insights:$("pInsights").value,goals:$("pGoals").value},"profileResult"),
analyzeReel:()=>call("analyzeReel",{url:$("rUrl").value,topic:$("rTopic").value,hook:$("rHook").value,transcript:$("rTranscript").value,duration:$("rDuration").value,views:$("rViews").value,likes:$("rLikes").value,comments:$("rComments").value,shares:$("rShares").value,notes:$("rNotes").value},"reelResult"),
analyzeCompetitor:()=>call("analyzeCompetitor",{username:$("cUsername").value,url:$("cUrl").value,bio:$("cBio").value,reelExamples:$("cReels").value,observations:$("cNotes").value},"competitorResult"),
research:()=>call("research",{query:$("researchQuery").value,category:$("researchCategory").value},"researchResult"),
generateIdeas:()=>call("generateIdeas",{topic:$("ideaTopic").value,audience:$("ideaAudience").value,count:$("ideaCount").value},"ideasResult"),
generateScript:()=>call("generateScript",{topic:$("scriptTopic").value,duration:$("scriptDuration").value,tone:$("scriptTone").value},"scriptResult"),
editingPlan:()=>call("editingPlan",{topic:$("editTopic").value,duration:$("editDuration").value},"editingResult"),
saveMetrics:()=>call("saveMetrics",{date:$("mDate").value,followers:$("mFollowers").value,reach:$("mReach").value,views:$("mViews").value,likes:$("mLikes").value,comments:$("mComments").value,shares:$("mShares").value,saves:$("mSaves").value,profileVisits:$("mVisits").value,notes:$("mNotes").value},"metricsResult")
};
document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{const fn=actions[b.dataset.action];if(!fn)return;b.disabled=true;fn().catch(()=>{}).finally(()=>{b.disabled=false})}));
loadDashboard();