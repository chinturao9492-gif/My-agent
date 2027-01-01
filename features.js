(()=>{
const side=document.querySelector('.sidebar');
const nav=document.createElement('button');nav.className='nav';nav.dataset.page='pro';nav.innerHTML='<i>★</i> Pro Tools';
side.insertBefore(nav,side.querySelector('.sidebottom'));
const page=document.createElement('section');page.className='page';page.id='page-pro';
const btn=(a,t)=>`<button class="bright" data-x="${a}">${t}</button>`;
page.innerHTML=`<div class="pageintro"><span class="eyebrow">PRO TOOLS</span><h2>Deep analysis.</h2></div>
<div class="card formcard"><h3>Reel Analyzer &amp; Editing Guide</h3><label>Reel link<input id="xUrl"></label><label>Video లేదా screenshots (మొత్తం 14MB లోపు)<input id="xFiles" type="file" accept="video/*,image/*" multiple></label><label>Script / వివరాలు<textarea id="xNotes"></textarea></label>${btn('reel','Analyze Reel')}${btn('edit','Editing Guide')}</div>
<div class="card formcard"><h3>Reports &amp; Competitors</h3>${btn('r7','Weekly Report')}${btn('r30','30 Days Report')}<label>Competitor usernames (గరిష్టం 5)<input id="xPages"></label>${btn('pages','Save Competitors')}${btn('compare','Compare')}<label>Niche<input id="xNiche"></label>${btn('discover','Find Similar Accounts')}</div>
<div class="card formcard"><h3>Insights</h3>${btn('insights','Posting Time, History, Prediction')}${btn('saved','Saved Analysis')}${btn('daily','Daily Agent ON')}</div>
<div class="card" id="xOut" style="white-space:pre-wrap;overflow-wrap:anywhere">ఫలితం ఇక్కడ కనిపిస్తుంది.</div>`;
document.querySelector('.main').insertBefore(page,document.querySelector('.chatdock'));
nav.onclick=()=>{document.querySelectorAll('.page,.nav').forEach(x=>x.classList.remove('active'));page.classList.add('active');nav.classList.add('active');window.scrollTo(0,0);$('pageTitle').textContent='Pro Tools';$('crumb').textContent='PRO TOOLS'};
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok({mime:f.type,data:r.result.split(',')[1]});r.onerror=no;r.readAsDataURL(f)});
async function reel(mode){const list=[...$('xFiles').files];if(list.reduce((t,f)=>t+f.size,0)>14*1024*1024)throw Error('Files 14MB కంటే ఎక్కువ. Video compress చేయండి.');return{action:'deepReel',mode,url:$('xUrl').value,notes:$('xNotes').value,files:await Promise.all(list.map(read))}}
const make={reel:()=>reel('analyze'),edit:()=>reel('edit'),r7:()=>({action:'report',days:7}),r30:()=>({action:'report',days:30}),pages:()=>({action:'savePages',pages:$('xPages').value}),compare:()=>({action:'compare'}),discover:()=>({action:'discover',niche:$('xNiche').value}),insights:()=>({action:'insights'}),saved:()=>({action:'saved'}),daily:()=>({action:'dailyAgentOn'})};
const all=page.querySelectorAll('[data-x]');
all.forEach(b=>b.onclick=async()=>{const out=$('xOut');all.forEach(x=>x.disabled=true);out.textContent='పని చేస్తోంది…';out.scrollIntoView({behavior:'smooth'});try{const d=await api(await make[b.dataset.x]());out.textContent=d.result||d.message}catch(e){out.textContent=e.message}finally{all.forEach(x=>x.disabled=false)}});
})();

// Chat: file upload + mic
(()=>{
const comp=document.querySelector('.composer'),bar=document.createElement('div');
bar.style.cssText='display:flex;gap:8px;align-items:center;margin:6px 0';
bar.innerHTML='<button type="button" class="plus" id="cAttach" aria-label="Upload">📎</button><button type="button" class="plus" id="cMic" aria-label="Mic">🎤</button><small id="cInfo"></small><input type="file" id="cFile" accept="image/*,video/*,audio/*" multiple hidden>';
comp.before(bar);
let pending=[];
$('cAttach').onclick=()=>$('cFile').click();
$('cFile').onchange=async()=>{const list=[...$('cFile').files];pending=[];
 if(list.reduce((t,f)=>t+f.size,0)>14*1024*1024){$('cInfo').textContent='14MB లోపు files పెట్టండి';return}
 pending=await Promise.all(list.map(f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok({mime:f.type,data:r.result.split(',')[1]});r.onerror=no;r.readAsDataURL(f)})));
 $('cInfo').textContent=pending.length+' file(s) సిద్ధం. ప్రశ్న రాసి పంపండి.'};
const send=api;
api=async data=>{if(data.action!=='chat'||!pending.length)return send(data);const d=await send({...data,files:pending});pending=[];$('cFile').value='';$('cInfo').textContent='';return d};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec;
$('cMic').onclick=()=>{if(!SR){$('cInfo').textContent='ఈ browser లో mic typing లేదు. Chrome వాడండి.';return}
 if(rec){rec.stop();return}
 rec=new SR();rec.lang='te-IN';rec.continuous=true;const base=$('question').value;
 rec.onresult=e=>{$('question').value=(base+' '+[...e.results].map(r=>r[0].transcript).join(' ')).trim()};
 rec.onerror=e=>{$('cInfo').textContent='Mic error: '+e.error};
 rec.onend=()=>{rec=null;$('cInfo').textContent=''};
 rec.start();$('cInfo').textContent='వింటున్నాను… ఆపడానికి 🎤 నొక్కండి'};
})();

// Dashboard: Instagram error చూపించు; data రాకపోతే నకిలీ 0 వద్దు
(()=>{
const note=document.createElement('div');note.className='card';note.hidden=true;$('followers').closest('.page').prepend(note);
const send=api;
api=async data=>{const d=await send(data);if(data.action==='dashboard'){note.hidden=!d.igError;
 if(d.igError){note.textContent='Instagram data రాలేదు: '+d.igError;for(const k of['followers','posts','views'])if(!d[k])d[k]=null}}return d};
loadDashboard();
})();

// Account లోని 15 reels analyze
(()=>{
const card=document.createElement('div');card.className='card formcard';
card.innerHTML='<h3>Full Account Analysis</h3><label>Account link లేదా @username<input id="aUser"></label><label>ఎన్ని reels?<select id="aN"><option>15</option><option>20</option><option>25</option></select></label><button class="bright" id="aGo">Analyze Reels</button>';
$('page-pro').querySelector('.pageintro').after(card);
$('aGo').onclick=async()=>{const out=$('xOut'),btn=$('aGo');
 const user=$('aUser').value.trim().replace(/^.*instagram\.com\//,'').replace(/^@/,'').split(/[/?]/)[0];
 if(!user){out.textContent='Account link ఇవ్వండి';return}
 btn.disabled=true;out.textContent='Reels list తెస్తున్నాం…';out.scrollIntoView({behavior:'smooth'});let failed=0;
 try{const {links}=await api({action:'accList',user,n:Number($('aN').value)});
  for(let i=0;i<links.length;i++){out.textContent=`Reel ${i+1}/${links.length} చూస్తోంది… ఈ page మూసేయకండి.`;
   try{await api({action:'accReel',user,link:links[i]})}catch(e){failed++;if(failed>=3)break}}
  out.textContent='Report తయారవుతోంది…';
  const d=await api({action:'accSummary',user});out.textContent=(failed?failed+' reels fail అయ్యాయి. మళ్లీ నొక్కితే మిగతావి చూస్తుంది.\n\n':'')+d.result;
 }catch(e){out.textContent=e.message}finally{btn.disabled=false}};
})();

// Chats: sidebar లో save / delete (ఈ browser లోనే)
(()=>{
let list=[];try{list=JSON.parse(store.get('sessions')||'[]')}catch(e){}
let id=store.get('sessionId')||String(Date.now());
const side=document.querySelector('.sidebar'),box=document.createElement('div');
box.style.cssText='max-height:35vh;overflow:auto;margin:10px 0';
side.insertBefore(box,side.querySelector('.sidebottom'));
const save=()=>{store.set('sessions',JSON.stringify(list));store.set('sessionId',id);store.set('chat',JSON.stringify(chat))};
const draw=drawChat;
const btn=(text,fn)=>{const b=document.createElement('button');b.type='button';b.className='nav';b.textContent=text;b.onclick=e=>{e.stopPropagation();if($('send').disabled){toast('Reply వచ్చేవరకు ఆగండి');return}fn()};return b};
const show=()=>{box.textContent='';box.append(btn('＋ New chat',()=>{id=String(Date.now());chat=[];drawChat()}));
 for(const s of list){const row=document.createElement('div');row.style.display='flex';
  const open=btn((s.id===id?'• ':'')+s.title,()=>{id=s.id;chat=s.msgs.slice();drawChat();$('chatJump').click()});open.style.cssText='flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
  const del=btn('🗑',()=>{if(!confirm('ఈ chat delete చేయాలా?'))return;list=list.filter(x=>x.id!==s.id);if(s.id===id){id=String(Date.now());chat=[];draw()}save();show()});del.style.width='auto';
  row.append(open,del);box.append(row)}};
drawChat=()=>{draw();const i=list.findIndex(x=>x.id===id);
 if(chat.length){const s={id,title:(chat.find(m=>m.role==='user')||chat[0]).text.slice(0,30),msgs:chat.slice()};if(i<0)list.unshift(s);else list[i]=s;list=list.slice(0,30)}
 else if(i>=0)list.splice(i,1);
 save();show()};
drawChat();
})();
