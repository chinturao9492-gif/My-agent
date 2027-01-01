const $ = id => document.getElementById(id);
const store = {
  get:k=>{try{return localStorage.getItem('vm_'+k)||''}catch(e){return ''}},
  set:(k,v)=>{try{localStorage.setItem('vm_'+k,v)}catch(e){}}
};
const DEFAULT_BACKEND='https://script.google.com/macros/s/AKfycbzFlqYnANimYaoCMzyEBZS35jlVBjZwPbZ_NT7pwOkqV1UZZ3bxIzb_C_LjRo_M7Gsk/exec';
$('backendUrl').value = store.get('backend')||DEFAULT_BACKEND;
$('appToken').value = store.get('token');

function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

async function api(data){
  const base=$('backendUrl').value.trim()||DEFAULT_BACKEND;
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),300000);
  try{
    const res=await fetch(base,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...data,token:$('appToken').value.trim()}),signal:ctl.signal});
    const d=await res.json();
    if(!d.ok)throw Error(d.error||'Request failed');
    return d;
  }catch(e){
    if(e.name==='AbortError')throw Error('సమయం ముగిసింది. మళ్లీ ప్రయత్నించండి.');
    if(e instanceof TypeError||e instanceof SyntaxError)throw Error('Backendతో కనెక్ట్ కాలేదు. Deployment access Anyone ఉందో చూడండి.');
    throw e;
  }finally{clearTimeout(timer)}
}

// Settings
function closeSettings(){$('settings').classList.remove('open');$('overlay').classList.remove('show')}
$('settingsOpen').onclick=()=>{$('settings').classList.add('open');$('overlay').classList.add('show')};
$('settingsClose').onclick=closeSettings;
$('overlay').onclick=closeSettings;
$('saveSettings').onclick=()=>{store.set('backend',$('backendUrl').value.trim());store.set('token',$('appToken').value.trim());$('settingsStatus').textContent='Settings saved on this device.';toast('Settings saved')};
$('mobileSettings').onclick=()=>$('settingsOpen').click();

// Mobile sidebar
const side=document.querySelector('.sidebar');
$('menuBtn').onclick=e=>{e.stopPropagation();side.classList.toggle('open')};
document.addEventListener('click',e=>{if(!side.contains(e.target)||e.target.closest('.nav'))side.classList.remove('open')});
