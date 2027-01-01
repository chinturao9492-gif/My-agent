const DEFAULT_BACKEND='https://script.google.com/macros/s/AKfycbzXF15a_B1CCdH-0xcG4cxgMganAq6XXZAq4vdJVoSl7gRKWeN7D4_ZsVlc5IxbRAQv/exec';
const $=id=>document.getElementById(id);
const store={get:k=>localStorage.getItem('vm_'+k)||'',set:(k,v)=>localStorage.setItem('vm_'+k,v)};
let list=[];try{list=JSON.parse(store.get('chats')||'[]')}catch(e){}
let id=Date.now(),chat=[],tool='',files=[],rec=null;
for(const k of['backend','token','channel'])$(k).value=store.get(k)||(k==='backend'?DEFAULT_BACKEND:'');
const toast=s=>{$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
let ctl=null;
async function api(data,signal){
 const res=await fetch($('backend').value.trim()||DEFAULT_BACKEND,{method:'POST',signal,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,token:$('token').value.trim()})});
 const d=await res.json();if(!d.ok)throw Error(d.error||'Request failed');return d}
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok({mime:f.type.split(';')[0],data:r.result.split(',')[1]});r.onerror=no;r.readAsDataURL(f)});
function draw(){const box=$('chatLog');box.textContent='';if(!chat.length)box.append(el('div','హలో మామా! YouTube గురించి అడుగు.','welcomechat'));
 for(const m of chat){const b=el('div',m.text,'bubble '+(m.role==='user'?'user':'ai'));if(m.role==='ai'){const c=el('button','Copy');c.onclick=()=>navigator.clipboard.writeText(m.text);b.append(c)}box.append(b)}box.scrollTop=box.scrollHeight}
function drawList(){const box=$('chats');box.textContent='';for(const s of list){const row=el('div');row.style.display='flex';
 const o=el('button',s.title,'nav');o.style.cssText='flex:1;overflow:hidden;white-space:nowrap';o.onclick=()=>{if(ctl)return;id=s.id;chat=s.msgs.slice();draw();$('question').focus()};
 const x=el('button','🗑','nav');x.style.width='auto';x.onclick=e=>{e.stopPropagation();if(ctl||!confirm('ఈ chat delete చేయాలా?'))return;list=list.filter(c=>c.id!==s.id);store.set('chats',JSON.stringify(list));if(id===s.id){id=Date.now();chat=[];draw()}drawList()};
 row.append(o,x);box.append(row)}}
function save(){const s={id,title:chat[0].text.slice(0,30),msgs:chat.slice(-50)};list=[s,...list.filter(c=>c.id!==id)].slice(0,30);store.set('chats',JSON.stringify(list));drawList()}
async function ask(label){if(ctl)return;const q=$('question').value.trim();if(!q&&!files.length&&!label)return;
 const history=chat.slice(-8).map(m=>m.role+': '+m.text.slice(0,2000)).join('\n');
 chat.push({role:'user',text:[label,q].filter(Boolean).join(': ')||'(files)'});draw();save();$('question').value='';
 ctl=new AbortController();$('send').textContent='■';$('send').setAttribute('aria-label','Stop');$('info').textContent='';
 const wait=el('div','పని చేస్తోంది… ఆపడానికి ■ నొక్కండి','bubble ai');$('chatLog').append(wait);$('chatLog').scrollTop=$('chatLog').scrollHeight;document.querySelector('.chatdock').scrollIntoView({behavior:'smooth'});
 try{const d=await api({action:'chat',q,tool,history,files,type:$('type').value,channel:$('channel').value.trim()},ctl.signal);chat.push({role:'ai',text:d.result});files=[];$('file').value=''}
 catch(e){chat.push({role:'ai',text:e.name==='AbortError'?'ఆపేశారు.':'పూర్తి చేయలేకపోయాను: '+e.message})}
 tool='';$('question').placeholder='ప్రశ్న లేదా YouTube link...';$('info').textContent='';ctl=null;$('send').textContent='➤';$('send').setAttribute('aria-label','Send');draw();save()}
$('send').onclick=()=>ctl?ctl.abort():ask();
$('attach').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=[...$('file').files];files=[];if(f.reduce((t,x)=>t+x.size,0)>14*1048576){$('info').textContent='14MB లోపు పెట్టండి';return}files=await Promise.all(f.map(read));$('info').textContent=files.length+' file(s) సిద్ధం'};
$('mic').onclick=async()=>{if(rec){rec.stop();return}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];rec=new MediaRecorder(stream);
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=async()=>{const type=rec.mimeType;rec=null;stream.getTracks().forEach(t=>t.stop());$('info').textContent='Text గా మారుస్తోంది…';
   try{const d=await api({action:'voice',file:await read(new Blob(chunks,{type}))});$('question').value=($('question').value+' '+d.result).trim();$('info').textContent=''}catch(e){$('info').textContent=e.message}};
  rec.start();$('info').textContent='Record అవుతోంది… ఆపడానికి 🎤 నొక్కండి'}
 catch(e){rec=null;$('info').textContent='Mic పనిచేయలేదు ('+e.name+'). Chrome site settings లో Microphone Allow చేయండి.'}};
const show=(m,on)=>{$(m).classList.toggle('open',on);$('overlay').classList.toggle('show',on)};
$('plusBtn').onclick=()=>show('toolMenu',true);$('closeTools').onclick=()=>show('toolMenu',false);
$('settingsOpen').onclick=$('mobileSettings').onclick=()=>show('settings',true);$('settingsClose').onclick=()=>show('settings',false);
$('overlay').onclick=()=>{show('toolMenu',false);show('settings',false)};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{show('toolMenu',false);if(ctl)return;tool=b.dataset.tool;ask(b.querySelector('span').textContent)});
$('saveSettings').onclick=()=>{for(const k of['backend','token','channel'])store.set(k,$(k).value.trim());show('settings',false);toast('Saved');load()};
async function load(){if(!$('channel').value.trim())return;const box=$('dash');box.textContent='Loading…';
 try{const d=await api({action:'dashboard',channel:$('channel').value.trim()});box.textContent='';$('chName').textContent=d.name;
  const n=x=>Number(x||0).toLocaleString('en-IN'),m=el('div',null,'metrics');
  for(const[t,v]of[['Subscribers',d.stats.subscriberCount],['Total views',d.stats.viewCount],['Videos',d.stats.videoCount]]){const a=el('article',null,'metric');a.append(el('span',t),el('strong',n(v)));m.append(a)}box.append(m);
  const bars=(title,rows)=>{box.append(el('h3',title));const max=Math.max(1,...rows.map(r=>r[1]));for(const[label,v]of rows){const bar=el('div');bar.style.cssText=`height:8px;border-radius:8px;background:#7547f5;width:${Math.max(2,v/max*100)}%`;box.append(el('small',label+' — '+n(v)),bar)}};
  bars('Top videos',d.top.map(v=>[v.title.slice(0,40),v.views]));bars('Recent videos',d.recent.map(v=>[v.title.slice(0,40),v.views]));bars('Subscribers growth',d.history.map(r=>[r[0],r[1]]))}
 catch(e){box.textContent=e.message}}
$('refresh').onclick=load;
const side=document.querySelector('.sidebar');
$('menuBtn').onclick=e=>{e.stopPropagation();side.classList.toggle('open')};
document.addEventListener('click',e=>{if(!side.contains(e.target)||e.target.closest('.nav'))side.classList.remove('open')});
$('newChat').onclick=()=>{if(ctl)return;id=Date.now();chat=[];draw();$('question').focus()};
$('navHome').onclick=()=>window.scrollTo(0,0);$('chatJump').onclick=()=>$('question').focus();
draw();drawList();load();

