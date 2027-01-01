(()=>{
const side=document.querySelector('.sidebar'),nav=document.createElement('button');
nav.className='nav';nav.dataset.page='yt';nav.innerHTML='<i>▶</i> YouTube';
side.insertBefore(nav,side.querySelector('.sidebottom'));
const page=document.createElement('section');page.className='page';page.id='page-yt';
const b=(k,t)=>`<button class="bright" data-y="${k}">${t}</button>`;
page.innerHTML=`<div class="pageintro"><span class="eyebrow">YOUTUBE</span><h2>YouTube studio.</h2></div>
<div class="card formcard"><label>ఏ రకం?<select id="yType"><option value="shorts">Shorts</option><option value="long">Long Videos</option><option value="all">అన్నీ</option></select></label></div>
<div class="card formcard"><h3>Links analyze</h3><label>Channel / video links (ఒక్కో line కి ఒకటి, 5 వరకు)<textarea id="yLinks"></textarea></label>${b('links','Analyze')}</div>
<div class="card formcard"><h3>Related channels</h3><label>Niche<input id="yNiche"></label>${b('find','Find Viral Videos')}</div>
<div class="card formcard"><h3>Create</h3><label>Topic (editing కోసం script paste చేయండి)<textarea id="yTopic"></textarea></label>${b('script','Script')}${b('edit','Editing Process')}${b('title','Title')}${b('plan','30 Day Schedule')}</div>
<div class="card" id="yOut" style="white-space:pre-wrap;overflow-wrap:anywhere">ఫలితం ఇక్కడ కనిపిస్తుంది.</div>`;
document.querySelector('.main').insertBefore(page,document.querySelector('.chatdock'));
nav.onclick=()=>{document.querySelectorAll('.page,.nav').forEach(x=>x.classList.remove('active'));page.classList.add('active');nav.classList.add('active');$('pageTitle').textContent='YouTube';$('crumb').textContent='YOUTUBE'};
const all=page.querySelectorAll('[data-y]');
all.forEach(btn=>btn.onclick=async()=>{const k=btn.dataset.y,out=$('yOut');all.forEach(x=>x.disabled=true);out.textContent='పని చేస్తోంది…';out.scrollIntoView({behavior:'smooth'});
 try{if(k==='links'){const links=$('yLinks').value.split(/\s+/).filter(Boolean).slice(0,5);if(!links.length)throw Error('Link ఇవ్వండి');let text='';
   for(const url of links){try{text+=url+'\n'+(await api({action:'ytLink',url,type:$('yType').value})).result+'\n\n'}catch(e){text+=url+'\n'+e.message+'\n\n'}out.textContent=text}}
  else out.textContent=(await api(k==='find'?{action:'ytFind',niche:$('yNiche').value,type:$('yType').value}:{action:'ytMake',kind:k,topic:$('yTopic').value,type:$('yType').value})).result}
 catch(e){out.textContent=e.message}finally{all.forEach(x=>x.disabled=false)}});
})();
