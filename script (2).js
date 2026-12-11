/* OSC Tracker v2.0.18 — read-only, Supabase-first, email-verified lookup. */
'use strict';
const API_URL = 'https://gqhgfhvljjvgvvjeeisz.supabase.co/functions/v1/osc-tracker';
const $ = id => document.getElementById(id);
const ridInput=$('tracking-input'),emailInput=$('email-input'),button=$('track-btn'),refreshButton=$('refresh-btn');
const loading=$('loading-state'),errorBox=$('error-state'),notFound=$('notfound-state'),result=$('result-card');
let lookup=null,busy=false;
const stageNames=['Submitted','Confirmation','Received','Production','Deliverables','Closed'];
const validRID=s=>/^RID\d{3,12}$/.test(s);
const dateTime=s=>{if(!s)return '—';const t=new Date(s);return isNaN(t)?'—':new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(t);};
const dateOnly=s=>{if(!s)return '—';if(/^\d{4}-\d{2}-\d{2}$/.test(s)){const d=new Date(s+'T12:00:00+08:00');return new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric'}).format(d);}return dateTime(s);};
const setText=(id,value)=>{const el=$(id);if(el)el.textContent=String(value??'').trim()||'—';};
function hideStates(){for(const e of [loading,errorBox,notFound,result])e.classList.add('hidden');}
function showError(msg){hideStates();setText('error-message',msg||'Unable to check the request. Please try again.');errorBox.classList.remove('hidden');}
function showNotFound(msg){hideStates();notFound.textContent=msg||'No matching request. Check the tracking ID and requester email.';notFound.classList.remove('hidden');}
function badgeClass(status){const s=String(status||'').toLowerCase();if(s.includes('archiv'))return'status-archived';if(s.includes('reject')||s.includes('declin'))return'status-rejected';if(s.includes('complet')||s.includes('clos'))return'status-completed';if(s.includes('hold'))return'status-hold';if(s.includes('review'))return'status-reviewing';if(s.includes('ongoing')||s.includes('production')||s.includes('received'))return'status-ongoing';return'status-open';}
function timelineHTML(stages){const list=$('status-timeline');list.replaceChildren();for(const s of stages){if(!stageNames.includes(s.key))continue;
 const li=document.createElement('li');li.className='timeline-step '+(['done','active','recorded','skipped','pending'].includes(s.state)?s.state:'pending');
 const marker=document.createElement('span');marker.className='timeline-marker';marker.setAttribute('aria-hidden','true');marker.textContent=s.state==='done'?'✓':s.state==='skipped'?'–':String(stageNames.indexOf(s.key)+1);
 const c=document.createElement('div');c.className='timeline-content';const head=document.createElement('div');head.className='timeline-heading';const strong=document.createElement('strong');strong.textContent=s.key;const time=document.createElement('time');time.textContent=s.when?( /^\d{4}-\d{2}-\d{2}$/.test(s.when)?dateOnly(s.when):dateTime(s.when) ):'';
 const p=document.createElement('p');p.textContent=s.note||'';head.append(strong,time);c.append(head,p);li.append(marker,c);list.append(li);
 }}
function showResult(data){hideStates();setText('res-tracking',data.tracking);setText('res-name',data.name);setText('res-type',data.type);setText('res-title',data.title);setText('res-assigned',data.assigned||'Not assigned yet');setText('res-date-submitted',dateTime(data.submitted_at));setText('res-date-needed',dateOnly(data.date_needed));setText('res-last-checked',dateTime(new Date().toISOString()));const badge=$('res-status-badge');badge.textContent=data.status||'Open';badge.className='status-badge '+badgeClass(data.status);
 const notice=$('res-archive-note');notice.classList.toggle('hidden',!data.archived);notice.textContent=data.archived?'This request is archived in the OSC Workspace. Its last recorded milestones appear below.':'';
 timelineHTML(Array.isArray(data.timeline)?data.timeline:[]);result.classList.remove('hidden');
}
async function trackApplication(silent=false){if(busy)return;const rid=ridInput.value.trim().toUpperCase(),email=emailInput.value.trim().toLowerCase();if(!validRID(rid)){if(!silent)showError('Enter a valid Request ID, for example RID0483.');return;}if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){if(!silent)showError('Enter the requester email address used on the OSC form.');return;}
 busy=true;button.disabled=true;refreshButton.disabled=true;loading.classList.toggle('hidden',silent);
 if(!silent)hideStates(),loading.classList.remove('hidden');
 try{const response=await fetch(API_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rid,email}),cache:'no-store'});const json=await response.json().catch(()=>({success:false,message:'The tracker returned an unexpected response.'}));
 if(response.status===429)throw Error('Too many checks for this request. Please try again in a few minutes.');
 if(!response.ok||json.success!==true)throw Error(json.message||'Unable to reach the OSC Tracker.');
 if(json.found&&json.data){lookup={rid,email};showResult(json.data);}else{lookup=null;showNotFound('No matching request. Check the tracking ID and requester email.');}
 }catch(e){if(!silent||result.classList.contains('hidden'))showError(e.message||'Request lookup failed.');else setText('res-last-checked','Unable to refresh');console.error('[OSC Tracker]',e);}
 finally{busy=false;button.disabled=false;refreshButton.disabled=false;loading.classList.add('hidden');}}
$('track-form').addEventListener('submit',e=>{e.preventDefault();trackApplication();});
refreshButton.addEventListener('click',()=>trackApplication());
const ridParam=new URLSearchParams(location.search).get('rid');if(ridParam&&validRID(ridParam.toUpperCase()))ridInput.value=ridParam.toUpperCase();
// Quiet refresh only when the page remains open. Does not write to Supabase.
setInterval(()=>{if(!document.hidden&&lookup&&!busy&&ridInput.value.trim().toUpperCase()===lookup.rid&&emailInput.value.trim().toLowerCase()===lookup.email)trackApplication(true);},120000);
