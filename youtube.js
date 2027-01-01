(()=>{
const side=document.querySelector('.sidebar'),nav=document.createElement('button');
nav.className='nav';nav.dataset.page='yt';nav.innerHTML='<i>▶</i> YouTube';
side.insertBefore(nav,side.querySelector('.sidebottom'));
const page=document.createElement('section');page.className='page';page.id='page-yt';
const b=(k,t)=>`<button class="bright" data-y="${k}">${t}</button>`;
const f=n=>n==null||n===''?'—':Number(n).toLocaleString('en-IN');
page.innerHTML=`<div class="pageintro"><span class="eyebrow">YOUTUBE</span><h2>YouTube studio.</h2></div>
<div class="card formcard"><h3>App URL</h3><p class="muted tiny" id="yUrl" style="word-break:break-all"></p><p class="hint" id="yConn">Connection check చేయండి.</p>${b('ping','Connection check')}</div>
<div class="card formcard"><label>ఏ రకం?<select id="yType"><option value="shorts">Shorts</option><option value="long">Long Videos</option><option value="all">అన్నీ</option></select></label></div>
<div class="card formcard"><h3>నా Channel</h3><label>నా YouTube channel link లేదా @name<input id="yMine" placeholder="https://www.youtube.com/@yourchannel"></label>${b('growth','Growth Intelligence')}<p class="hint">ప్రతి రోజు ఒక snapshot సేవ్ అవుతుంది. Growth chart అప్పటి నుంచే కనిపిస్తుంది.</p></div>
<div class="metrics" id="yStats"></div>
<div class="card" style="margin-top:14px"><h3>Subscribers growth</h3><div class="chart" id="yChart"><div class="emptychart">Growth Intelligence నొక్కండి.</div></div><h3>Views growth</h3><div class="chart" id="yChart2"><div class="emptychart">—</div></div><p class="muted tiny" id="yChartNote"></p></div>
<div class="card" id="yGrowthOut" style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:14px">Growth ఫలితం ఇక్కడ కనిపిస్తుంది.</div>
<div class="card formcard"><h3>Related channels (5–10)</h3><label>Niche (ఐచ్ఛికం)<input id="yNiche" placeholder="channel link లేకపోతే niche రాయండి"></label>${b('related','Related channels వెతుకు')}</div>
<div id="yRel"></div>
<div class="card" id="yRelOut" style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:14px"></div>
<div class="card formcard"><h3>Links analyze</h3><label>Channel / video links (ఒక్కో line కి ఒకటి, 5 వరకు)<textarea id="yLinks"></textarea></label>${b('links','Analyze')}</div>
<div class="card formcard"><h3>Find viral videos</h3><label>Niche<input id="yNicheV"></label>${b('find','Find Viral Videos')}</div>
<div class="card formcard"><h3>Create</h3><label>నిడివి (నిమిషాలు, 0.5 నుంచి 10 వరకు)<input id="yMin" type="number" min="0.5" max="10" step="0.5" value="1"></label><label>Topic (editing కోసం script paste చేయండి)<textarea id="yTopic"></textarea></label>${b('script','Script')}${b('edit','Editing Process')}${b('title','Title')}${b('plan','30 Day Schedule')}</div>
<div class="card" id="yOut" style="white-space:pre-wrap;overflow-wrap:anywhere">ఫలితం ఇక్కడ కనిపిస్తుంది.</div>`;
document.querySelector('.main').appendChild(page);
nav.onclick=()=>{document.querySelectorAll('.page,.nav').forEach(x=>x.classList.remove('active'));page.classList.add('active');nav.classList.add('active');$('pageTitle').textContent='YouTube';$('crumb').textContent='YOUTUBE'};

$('yMine').value=store.get('mine');
$('yMine').onchange=()=>store.set('mine',$('yMine').value.trim());
$('yUrl').textContent=$('backendUrl').value||DEFAULT_BACKEND;

const all=page.querySelectorAll('[data-y]');
const busy=on=>all.forEach(x=>x.disabled=on);

function renderStats(d){
  const g=x=>x?((x.pct==null?'':(x.pct>=0?'+':'')+x.pct+'% ')+'('+(x.subs>=0?'+':'')+f(x.subs)+')')+(x.fromDate?' '+x.fromDate+' నుంచి':''):'History కావాలి';
  const c=d.channel||{};
  $('yStats').innerHTML=[['Subscribers',f(c.subs)],['Total views',f(c.views)],['Videos',f(c.videoCount)],['7 రోజుల growth',g(d.growth7)],['30 రోజుల growth',g(d.growth30)]]
    .map(([k,v])=>`<article class="metric"><div class="metric-top"><span>${esc(k)}</span></div><strong style="font-size:18px">${esc(v)}</strong></article>`).join('');
}
function line(host,rows,key,color){
  if(!rows||rows.length<2){host.innerHTML='<div class="emptychart">కనీసం 2 రోజుల snapshot కావాలి. రోజూ Growth Intelligence నొక్కండి.</div>';return}
  const vals=rows.map(r=>Number(r[key])||0), max=Math.max(...vals,1), min=Math.min(...vals), w=620, h=155, pad=14;
  const X=i=>pad+i*(w-2*pad)/(vals.length-1), Y=v=>h-pad-(v-min)/(max-min||1)*(h-2*pad);
  const pts=vals.map((v,i)=>X(i)+','+Y(v)).join(' ');
  host.innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polygon points="${pad},${h-pad} ${pts} ${w-pad},${h-pad}" fill="${color}" fill-opacity=".15"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${vals.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${color}"/>`).join('')}</svg>`;
}

async function growth(){
  const mine=$('yMine').value.trim(), out=$('yGrowthOut');
  if(!mine){toast('ముందు మీ channel link ఇవ్వండి');return}
  store.set('mine',mine);
  busy(true); out.textContent='Growth data తెస్తున్నాం…'; out.scrollIntoView({behavior:'smooth'});
  try{
    const d=await api({action:'ytMyChannel',myChannel:mine});
    out.textContent=d.result;
    renderStats(d);
    line($('yChart'),d.history,'subs','#7840f5');
    line($('yChart2'),d.history,'views','#08a9d6');
    $('yChartNote').textContent=d.history.length?('Snapshot: '+d.history[0].date+' → '+d.history[d.history.length-1].date+' ('+d.history.length+' రోజులు)'):'';
  }catch(e){out.textContent=e.message}finally{busy(false)}
}

async function related(){
  const mine=$('yMine').value.trim(), niche=$('yNiche').value.trim(), out=$('yRelOut'), rel=$('yRel');
  if(!mine&&!niche){toast('Channel link లేదా niche ఇవ్వండి');return}
  if(mine) store.set('mine',mine);
  busy(true); out.textContent='Related channels వెతుకుతోంది… (1–2 నిమిషాలు పట్టవచ్చు)'; rel.innerHTML=''; out.scrollIntoView({behavior:'smooth'});
  try{
    const d=await api({action:'ytRelated',myChannel:mine,niche:niche});
    out.textContent=(d.notice?d.notice+'\n\n':'')+d.result;
    rel.innerHTML=d.channels.map((c,i)=>`<div class="card" style="margin-top:10px"><b>${i+1}. ${esc(c.name)}</b><div class="muted tiny">${f(c.subs)} subscribers · ${f(c.views)} views · ${f(c.videos)} videos · ${c.hits} search hits</div><a href="${esc(c.url)}" target="_blank" rel="noopener" style="color:var(--cyan);font-size:12px">Channel ↗</a><ul class="tiny">${(c.recent||[]).map(v=>`<li>${esc(v.title)} — ${f(v.views)} views</li>`).join('')}</ul></div>`).join('');
  }catch(e){out.textContent=e.message}finally{busy(false)}
}

async function ping(){
  const c=$('yConn'); busy(true); c.textContent='Check చేస్తోంది…';
  try{
    const d=await api({action:'health'});
    c.textContent='✓ Connected · YouTube API key: '+(d.youtubeApi?'ఉంది':'లేదు')+' · Gemini key: '+(d.geminiApi?'ఉంది':'లేదు')+' · Database: '+(d.database?'ఉంది':'లేదు');
  }catch(e){c.textContent=e.message}finally{busy(false)}
}

all.forEach(btn=>btn.onclick=async()=>{
  const k=btn.dataset.y;
  if(k==='growth')return growth();
  if(k==='related')return related();
  if(k==='ping')return ping();
  const out=$('yOut');busy(true);out.textContent='పని చేస్తోంది…';out.scrollIntoView({behavior:'smooth'});
  try{
    if(k==='links'){
      const links=$('yLinks').value.split(/\s+/).filter(Boolean).slice(0,5);if(!links.length)throw Error('Link ఇవ్వండి');let text='';
      for(const url of links){try{text+=url+'\n'+(await api({action:'ytLink',url,type:$('yType').value})).result+'\n\n'}catch(e){text+=url+'\n'+e.message+'\n\n'}out.textContent=text}
    }
    else out.textContent=(await api(k==='find'
      ?{action:'ytFind',niche:$('yNicheV').value,type:$('yType').value}
      :{action:'ytMake',kind:k,topic:$('yTopic').value,type:$('yType').value,minutes:Number($('yMin').value)})).result;
  }
  catch(e){out.textContent=e.message}finally{busy(false)}
});
})();
