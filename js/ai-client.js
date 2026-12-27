// js/ai-client.js - AI client: calls through the shared edu-gateway (js/edu-gateway.js), retries, cost, recorded replies.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// ─── AI client ───
class AiError extends Error{constructor(kind,detail){super(kind);this.kind=kind;this.detail=detail||''}}
const AI_FATAL=new Set(['example','nocode','bad_code','sessions','rate_limited','replay_miss','budget','network','not_configured','no_embed','aborted']);
const usd=x=>'$'+num(x,x<1?4:2);
// An earlier build of this copy could keep an own OpenRouter key in the browser; that option is gone, so drop any stored key.
try{localStorage.removeItem('rybex.orKey');sessionStorage.removeItem('rybex.orKey')}catch(e){}
function hashStr(s){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^h1>>>16,2246822507)^Math.imul(h2^h2>>>13,3266489909);h2=Math.imul(h2^h2>>>16,2246822507)^Math.imul(h1^h1>>>13,3266489909);return(4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
// Models sometimes wrap JSON in code fences or add a sentence around it: take the outermost {...}.
function parseJsonLoose(t){if(typeof t!=='string')return null;const s=t.replace(/```(?:json)?/gi,''),a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<=a)return null;try{const o=JSON.parse(s.slice(a,b+1));return isObj(o)?o:null}catch(e){return null}}
const aiModel=k=>AI_MODELS[k]||AI_MODELS[S.ai.model]||AI_MODELS.deepseek;
const aiModelName=id=>(Object.values(AI_MODELS).find(m=>m.id===id)||{name:id}).name;
const aiErrText=k=>({example:T('W podglądzie przykładu model nie działa: nic nie zostanie wysłane ani doliczone do budżetu. Wróćcie do swojej pracy, aby uruchomić model.'),nocode:T('Wpiszcie kod zajęć, aby korzystać z modelu.'),bad_code:T('Nieprawidłowy kod zajęć. Kod zajęć dostaniecie od prowadzącego. Nie macie kodu? Pracujcie dalej na nagranych odpowiedziach – zobaczycie wszystkie stacje, ale działają tylko ustawienia domyślne.','Wrong class code. You get the class code from the trainer. No code? Carry on with recorded answers – you will see every station, but only the default settings work.'),replay_miss:T('Bez kodu zajęć działają tylko nagrane odpowiedzi dla ustawień domyślnych, a dla tego przebiegu nagrania nie ma. Jeśli coś zmieniliście (polecenie, liczbę przykładów, pulę, model), wróćcie do ustawień domyślnych. Jeśli nic nie zmienialiście, to nie wasz błąd – poproście prowadzącego o kod zajęć.','Without the class code only the recorded answers for the default settings work, and this run has no recording. If you changed something (the instruction, the number of examples, the pool, the model), go back to the default settings. If you changed nothing, it is not your fault – ask the trainer for the class code.'),budget:T('Wyczerpano dzienny budżet na wywołania modelu. Nowych przebiegów modelu nie da się teraz uruchomić; zapisane wyniki zostają. Powiedzcie o tym prowadzącemu.'),sessions:T('Ten kod zajęć ma już komplet aktywnych sesji. Powiedzcie o tym prowadzącemu.','This class code has all its sessions in use. Tell the trainer.'),rate_limited:T('Serwer modelu chwilowo odpowiada zbyt wolno z powodu liczby zapytań. Spróbujcie ponownie za chwilę.','The model server is limiting requests for a moment. Try again shortly.'),network:T('Brak połączenia z serwerem modelu. Bez niego laboratorium pokazuje tylko nagrane odpowiedzi dla ustawień domyślnych, a dla tego przebiegu nagrania nie ma.'),not_configured:T('Serwer modelu nie jest jeszcze skonfigurowany (brak klucza API lub kodu zajęć).'),upstream:T('Dostawca modelu zwrócił błąd. Spróbujcie ponownie za chwilę.'),bad_request:T('Serwer odrzucił zapytanie (zbyt duże lub nieprawidłowe).'),parse:T('Model nie zwrócił poprawnego JSON.'),partial:T('Zbyt wiele wywołań nie powiodło się (zwykle limit zapytań u dostawcy). Przebieg nie został zapisany: spróbujcie ponownie za chwilę.'),no_embed:T('Serwer zajęć nie ma jeszcze funkcji zamiany tekstu na wektory (wymaga aktualizacji). Powiedzcie o tym prowadzącemu.'),aborted:T('Przerwano.'),timeout:T('Model nie odpowiedział w czasie. Spróbujcie ponownie.')})[k]||k;
// One shared load of replay.json: parallel calls in a batch all wait for the same fetch.
// A failed load (offline for a moment, a 5xx) is not kept for good: the next lookup after 5 s fetches again.
async function aiReplay(key){if(AIS.replay===undefined||AIS.replayFailAt&&Date.now()-AIS.replayFailAt>5000){AIS.replayFailAt=0;AIS.replay=(async()=>{try{const r=await fetch('replay.json',{cache:'no-store'});if(r.ok){const o=await r.json();if(isObj(o))return o}}catch(e){}AIS.replayFailAt=Date.now();return null})()}const rp=await AIS.replay;return rp&&isObj(rp[key])?rp[key]:null}
// A recorded answer is the model's reply only: the gateway's per-call info (team spend, code usage) does not belong in replay.json.
const aiRecorded=j=>{const{gateway,...r}=j;return r};
const aiRecordedJSON=()=>JSON.stringify(Object.fromEntries(AIS.rec));
// Without a class code a team can go on with the recorded answers only (replay.json); the mode is stored (S.ai.replay) and lasts until a code connects.
function aiReplayOnly(on){AIS.replayOnly=on;if(on)S.ai.replay=true;else delete S.ai.replay;save();if(on){AIS.state='ready';AIS.err='';AIS.replayed=true}renderAiState()}
function aiReplayMiss(){AIS.err='replay_miss';renderAiState()}
function aiSetErr(k){AIS.state=k==='network'?'offline':k==='nocode'?'nocode':'error';AIS.err=k;AIS.replayed=false;renderAiState()}
function aiTally(u,j){AIS.calls++;AIS.inTok+=u.in;AIS.outTok+=u.out;AIS.cost+=u.paid;const t=j&&isObj(j.gateway)&&isObj(j.gateway.team)?j.gateway.team:null;if(t){AIS.teamSpend=numOr(t.spendUsd,AIS.teamSpend);if(typeof t.limitUsd==='number')AIS.limits={team:t.limitUsd}}renderAiStats()}
// ─── Gateway session ───
// The class code is exchanged for a session at the shared gateway (activate); every call then carries the session token and X-Team.
// The token lives in localStorage (the client keeps it), next to a tag naming the gateway and code it was made for: a reload tries restore()
// first and activates only when no live session is left, so a page load does not use up one of the code's sessions. A new code, or a
// session the gateway no longer knows, logs the old session out before activating again.
const GW=EduGateway.create({base:AI_URL,app:'rybex'});
const AI_SESS_KEY='rybex.gwSess';
const aiSessGet=()=>{try{return localStorage.getItem(AI_SESS_KEY)}catch(e){return null}};
const aiSessSet=v=>{try{if(v)localStorage.setItem(AI_SESS_KEY,v);else localStorage.removeItem(AI_SESS_KEY)}catch(e){}};
// Gateway error kinds -> the kinds the UI knows. A spent code, team, app or class budget all read as 'budget'.
// A session that is gone is never shown as "type the class code" (the code is filled in): it is a retryable 'upstream' error.
const AI_KIND={nocode:'upstream',bad_code:'bad_code',expired:'bad_code',quota_code:'budget',quota_team:'budget',quota_app:'budget',quota_global:'budget',app_not_allowed:'not_configured',rate_limited:'rate_limited',network:'network',bad_request:'bad_request',upstream:'upstream'};
const aiKind=k=>AI_KIND[k]||'upstream';
const aiErrKind=e=>e instanceof AiError?e.kind:e instanceof GatewayError?aiKind(e.kind):'upstream';
const aiErrDetail=e=>e instanceof GatewayError?e.kind+(e.status?' '+e.status:''):e&&e.detail||'';
// The client clears its stored token only on a definitive 401, so a token still stored after a failed restore() means a transient failure.
const AI_TOKEN_KEY='eduGateway.rybex.token';
const aiHasToken=()=>{try{return!!localStorage.getItem(AI_TOKEN_KEY)}catch(e){return false}};
let aiEnsuring=null;
// Makes sure a live session exists for this code. Resolves null, or the UI error kind of the failed activation.
// verify: ask the gateway even when this page already holds a session (the Connect button). force: the session is known to be gone.
// One activation at a time per code: parallel callers share the same promise, so a batch makes one session, not four. A forced caller
// joins only another forced activation: a plain one in flight may just put back the dead session, so it waits and then forces its own.
// A transient restore failure (network, 5xx, 429) keeps the stored session: Connect says 'network', a call just tries with the stored token.
function aiEnsure(code,{verify=false,force=false}={}){const tag=AI_URL+'|'+code;
 if(!force&&!verify&&AIS.gw===tag)return Promise.resolve(null);
 if(aiEnsuring&&aiEnsuring.tag===tag&&(aiEnsuring.force||!force))return aiEnsuring.p;
 const before=aiEnsuring&&aiEnsuring.tag===tag?aiEnsuring.p:null;
 const p=(async()=>{if(before)await before.catch(()=>{});
  if(!force&&(AIS.gw===tag||aiSessGet()===tag)){
   if(await GW.restore()){AIS.gw=tag;aiSessSet(tag);return null}
   if(aiHasToken()){if(verify)return'network';AIS.gw=tag;return null}}
  AIS.gw='';aiSessSet(null);await GW.logout();
  const r=await GW.activate(code);
  if(!r.ok)return r.body&&r.body.error&&r.body.error.code==='too_many_sessions'?'sessions':aiKind(r.kind);
  AIS.gwGen=(AIS.gwGen||0)+1;AIS.gw=tag;aiSessSet(tag);return null})();
 const cur={tag,p,force};aiEnsuring=cur;p.then(()=>{if(aiEnsuring===cur)aiEnsuring=null});return p}
// Waits ms (abortable by the run's signal); resolves early on abort, the caller checks the signal.
const aiWait=(ms,signal)=>new Promise(r=>{if(signal&&signal.aborted)return r();const t=setTimeout(done,ms);function done(){clearTimeout(t);if(signal)signal.removeEventListener('abort',done);r()}if(signal)signal.addEventListener('abort',done,{once:true})});
const AI_RATE_TRIES=8;
// One chat or embeddings call through the gateway. Rejects with GatewayError, a raw AbortError, or AiError for a failed activation.
// rate_limited: every parallel caller waits for the gateway's retry-after (2 s if unknown, at most 20 s, one shared pause) and tries again.
// nocode (session gone): activated again once, silently, with the stored code; a caller whose session was replaced meanwhile just retries.
async function aiGw(op,body,signal){const code=S.ai.code;let n=0;
 for(;;){
  const wait=(AIS.rlUntil||0)-Date.now();if(wait>0){await aiWait(wait,signal);if(signal&&signal.aborted)throw new DOMException('Aborted','AbortError')}
  const k=await aiEnsure(code);if(k)throw new AiError(k);
  const gen=AIS.gwGen||0,go=()=>GW[op](body,{team:S.team,signal});
  try{return await go()}catch(e){
   if(e instanceof GatewayError&&e.kind==='rate_limited'&&++n<AI_RATE_TRIES){const sec=Math.min(20,Math.max(1,numOr(e.retryAfter,2)));AIS.rlUntil=Math.max(AIS.rlUntil||0,Date.now()+sec*1000+Math.random()*400);continue}
   if(!(e instanceof GatewayError&&e.kind==='nocode'))throw e;
   if((AIS.gwGen||0)===gen){const k2=await aiEnsure(code,{force:true});if(k2)throw new AiError(k2)}
   try{return await GW[op](body,{team:S.team,signal})}catch(e2){if(e2 instanceof GatewayError&&e2.kind==='nocode'){const k3=await aiEnsure(code,{force:true});if(k3)throw new AiError(k3);return await GW[op](body,{team:S.team,signal})}throw e2}}}}
function aiResult(j,m,ms,key,json,replayed){const msg=j.choices&&j.choices[0]&&j.choices[0].message,text=msg&&typeof msg.content==='string'?msg.content:'',u=isObj(j.usage)?j.usage:{},cached=replayed||!!(isObj(j.gateway)&&j.gateway.cached),tin=numOr(u.prompt_tokens,0),tout=numOr(u.completion_tokens,0);
 const cost=numOr(u.cost,(tin*m.pin+tout*m.pout)/1e6);return{text,data:json?parseJsonLoose(text):null,usage:{in:tin,out:tout,cost,paid:cached?0:cost},ms,cached,replayed,model:m.id,key}}
// One model call. Resolves {text,data,usage:{in,out,cost},ms,cached,replayed,model}; rejects with AiError.
async function callModel({messages,maxTokens=300,json=true,signal,model}={}){if(S.example)throw new AiError('example');
 const m=aiModel(model),body={model:m.id,messages,max_tokens:maxTokens};if(json)body.response_format={type:'json_object'};
 const key=hashStr(JSON.stringify(body));
 if(AIS.replayOnly){const rp=await aiReplay(key);if(!rp){aiReplayMiss();throw new AiError('replay_miss')}const out=aiResult(rp,m,0,key,json,true);aiTally(out.usage);if(AIS.err==='replay_miss'){AIS.err='';renderAiState()}return out}
 if(!S.ai.code){aiSetErr('nocode');throw new AiError('nocode')}
 if(signal&&signal.aborted)throw new AiError('aborted');
 let timedOut=false;const ctl=new AbortController(),onAbort=()=>ctl.abort(),timer=setTimeout(()=>{timedOut=true;ctl.abort()},AIS.timeoutMs),t0=performance.now();
 if(signal)signal.addEventListener('abort',onAbort,{once:true});
 let j=null,stopped=()=>{if(signal&&signal.aborted)throw new AiError('aborted');if(timedOut)throw new AiError('timeout')};
 try{try{j=await aiGw('chat',body,ctl.signal)}
  catch(e){stopped();const k=aiErrKind(e);
   if(k==='network'){const rp=await aiReplay(key);if(!rp&&AIS.replayed&&AIS.skipNoRec)throw new AiError('network','norec');if(rp){const out=aiResult(rp,m,0,key,json,true);aiTally(out.usage);if(!AIS.replayed){AIS.replayed=true;renderAiState()}return out}}
   if(AI_FATAL.has(k))aiSetErr(k);throw new AiError(k,aiErrDetail(e))}}
 finally{clearTimeout(timer);if(signal)signal.removeEventListener('abort',onAbort)}
 if(!isObj(j)||!Array.isArray(j.choices))throw new AiError('upstream');
 const out=aiResult(j,m,Math.round(performance.now()-t0),key,json,false);AIS.rec.set(key,aiRecorded(j));aiTally(out.usage,j);
 if(AIS.state!=='ready'||AIS.replayed){AIS.state='ready';AIS.err='';AIS.replayed=false;renderAiState()}
 return out}
// ─── Embeddings: texts to vectors (the knowledge assistant's search) ───
// The ready embedding model behind the class server: one fixed model and vector size (the gateway accepts no other for this app). pin: USD per 1M tokens.
const AI_EMBED={id:'openai/text-embedding-3-small',name:'text-embedding-3-small',dim:256,pin:.02,batch:16};
// One embeddings call for up to AI_EMBED.batch texts. Resolves {vecs:[Float32Array],usage:{in,out:0,cost,paid},ms,cached,replayed,model,key};
// rejects with AiError exactly as callModel does (code, budget, network with the replay lookup, timeout, cancel).
async function embedTexts(texts,{signal}={}){if(S.example)throw new AiError('example');
 const m=AI_EMBED,body={model:m.id,input:texts,dimensions:m.dim},key=hashStr(JSON.stringify(body));
 if(!S.ai.code&&!AIS.replayOnly){aiSetErr('nocode');throw new AiError('nocode')}
 if(signal&&signal.aborted)throw new AiError('aborted');
 const read=(j,ms,replayed)=>{const rows=isObj(j)&&Array.isArray(j.data)?[...j.data].sort((a,b)=>(a.index||0)-(b.index||0)):[];
  if(rows.length!==texts.length||rows.some(r=>!isObj(r)||!Array.isArray(r.embedding)||r.embedding.length!==m.dim))throw new AiError('upstream','embedding_shape');
  const u=isObj(j.usage)?j.usage:{},cached=replayed||!!(isObj(j.gateway)&&j.gateway.cached),tin=numOr(u.prompt_tokens,0),cost=numOr(u.cost,tin*m.pin/1e6);
  return{vecs:rows.map(r=>Float32Array.from(r.embedding)),usage:{in:tin,out:0,cost,paid:cached?0:cost},ms,cached,replayed,model:m.id,key}};
 if(AIS.replayOnly){const rp=await aiReplay(key);if(!rp){aiReplayMiss();throw new AiError('replay_miss')}const out=read(rp,0,true);aiTally(out.usage);if(AIS.err==='replay_miss'){AIS.err='';renderAiState()}return out}
 let timedOut=false;const ctl=new AbortController(),onAbort=()=>ctl.abort(),timer=setTimeout(()=>{timedOut=true;ctl.abort()},AIS.timeoutMs),t0=performance.now();
 if(signal)signal.addEventListener('abort',onAbort,{once:true});
 let j=null,stopped=()=>{if(signal&&signal.aborted)throw new AiError('aborted');if(timedOut)throw new AiError('timeout')};
 try{try{j=await aiGw('embeddings',body,ctl.signal)}
  catch(e){stopped();const k=aiErrKind(e);
   if(k==='network'){const rp=await aiReplay(key);if(!rp&&AIS.replayed&&AIS.skipNoRec)throw new AiError('network','norec');if(rp){const out=read(rp,0,true);aiTally(out.usage);if(!AIS.replayed){AIS.replayed=true;renderAiState()}return out}}
   if(AI_FATAL.has(k))aiSetErr(k);throw new AiError(k,aiErrDetail(e))}}
 finally{clearTimeout(timer);if(signal)signal.removeEventListener('abort',onAbort)}
 const out=read(j,Math.round(performance.now()-t0),false);AIS.rec.set(key,aiRecorded(j));aiTally(out.usage,j);
 if(AIS.state!=='ready'||AIS.replayed){AIS.state='ready';AIS.err='';AIS.replayed=false;renderAiState()}
 return out}
// Run fn over items with limited concurrency. A fatal error (code, budget, network, cancel) stops the batch and rejects;
// an upstream error or a timeout is retried once and then counted as a failed item.
// skipNoRec (question sets only): while recorded answers are in use (gateway down or the no-code mode), a request without a recording is
// a failed item instead of the end of the run. AIS.skipNoRec counts such batches; outside them a miss sets the offline status as usual.
async function runBatch(items,fn,{concurrency=AI_CONCURRENCY,onProgress,signal,skipNoRec=false}={}){const res=new Array(items.length);let next=0,done=0,fatal=null;
 const worker=async()=>{while(next<items.length&&!fatal&&!(signal&&signal.aborted)){const i=next++;let k=null,norec=false;try{res[i]={ok:true,value:await fn(items[i],i)}}catch(e){k=e instanceof AiError?e.kind:'parse';norec=e.detail==='norec'||skipNoRec&&k==='replay_miss'}
  if((k==='upstream'||k==='timeout')&&!(signal&&signal.aborted)){await new Promise(r=>setTimeout(r,AI_RETRY_MS));try{res[i]={ok:true,value:await fn(items[i],i)};k=null}catch(e){k=e instanceof AiError?e.kind:'parse'}}
  if(k){res[i]={ok:false,kind:k,...(norec?{detail:'norec'}:{})};if(AI_FATAL.has(k)&&!norec)fatal=k}done++;if(onProgress)onProgress(done,items.length)}};
 if(skipNoRec)AIS.skipNoRec=(AIS.skipNoRec||0)+1;
 try{await Promise.all(Array.from({length:Math.min(concurrency,items.length)},worker))}finally{if(skipNoRec)AIS.skipNoRec--}
 if(signal&&signal.aborted)throw new AiError('aborted');if(fatal)throw new AiError(fatal);return res}
// Usage of one call, as stored in team state and the log.
const aiUse=x=>({model:x.model,in:x.usage.in,out:x.usage.out,cost:x.usage.cost,paid:x.usage.paid,ms:x.ms,cached:x.cached,...(x.replayed?{replayed:true}:{})});
// After one retry, failed calls are left out of the metrics; above AI_MAX_FAIL the run is discarded.
// A 'network' failure in the results means recorded answers are in use and this request has none (detail 'norec', not fatal in runBatch): a few such questions are left out, a run made mostly of them has no recording.
function aiCheckFailed(res){const f=res.filter(x=>!x.ok).length,nr=res.some(x=>!x.ok&&x.kind==='replay_miss');if(f>res.length*AI_MAX_FAIL){if(nr)aiReplayMiss();throw new AiError(nr?'replay_miss':res.some(x=>!x.ok&&x.kind==='network')?'network':'partial',String(f))}
 // The run counts, so the bar must not keep saying that there is no recording.
 if(nr&&AIS.err==='replay_miss'){AIS.err='';renderAiState()}return f}
const msText=ms=>ms==null?'–':`${num(ms/1000,2)} s`;
function aiSummary(uses){const v=uses.filter(Boolean),n=v.length;return{calls:n,inTok:v.reduce((a,x)=>a+x.in,0),outTok:v.reduce((a,x)=>a+x.out,0),cost:v.reduce((a,x)=>a+x.cost,0),paid:v.reduce((a,x)=>a+(x.paid==null?x.cost:x.paid),0),ms:(w=>w.length?Math.round(w.reduce((a,x)=>a+x.ms,0)/w.length):null)(v.filter(x=>!x.cached)),cached:v.filter(x=>x.cached).length,...(v.some(x=>x.replayed)?{replayed:v.filter(x=>x.replayed).length}:{}),model:n?v[0].model:aiModel().id}}
const aiSumText=s=>`${aiModelName(s.model)} · ${cnt(s.calls,'call')} · ${num(s.inTok,0)} + ${cnt(s.outTok,'token',num(s.outTok,0))} · ${usd(s.cost)}${s.paid!=null&&s.paid<s.cost-1e-12?` (${T('zapłacono teraz')} ${usd(s.paid)})`:''} · ${T('śr. czas')} ${msText(s.ms)}${s.cached-(s.replayed||0)?` · ${s.cached-(s.replayed||0)} ${T('z pamięci podręcznej (koszt i czas liczone wg pierwszego wywołania, bez opłaty teraz)')}`:''}${s.replayed?` · ${T('nagrane odpowiedzi')}: ${s.replayed} (${T('bez opłaty')})`:''}`;
function aiAbort(){if(AIS.run){AIS.run.abort();AIS.run=null}}
// A team working on recorded answers leaves that mode only once the new code works: a wrong code keeps it on the recordings (with a toast).
async function aiCheck(){if(S.example)return;const code=S.ai.code;AIS.checked=true;if(!code){if(!AIS.replayOnly)aiSetErr('nocode');return}const wasReplay=!!AIS.replayOnly;
 if(!wasReplay){AIS.state='busy';AIS.err='';renderAiState()}
 // Connect = a live session for this code: the stored one when the gateway still knows it (restore), else a new activation.
 // The gateway has no free probe of the team's spend: it appears with the first answer.
 const k=await aiEnsure(code,{verify:true});
 if(k){if(wasReplay&&AIS.replayOnly)toast(aiErrText(k));else aiSetErr(k);return}
 if(AIS.replayOnly){AIS.replayOnly=false;delete S.ai.replay;save()}
 AIS.state='ready';AIS.err='';AIS.replayed=false;renderAiState();renderAiStats()}
function aiBar(){const opts=Object.entries(AI_MODELS).map(([k,m])=>`<option value="${k}" ${S.ai.model===k?'selected':''}>${m.name}</option>`).join(''),prices=Object.values(AI_MODELS).map(m=>`${m.name} – $${num(m.pin,3)} / $${num(m.pout,2)}`).join('; ');
 // Plain lead first; API, tokens and dollar prices are folded under "Dla zaawansowanych" (persona walk, round 2).
 return`<div class="ai-slot" id="aiBar" data-ai-state="${AIS.state}" data-ai-error="${AIS.err}">${card('cpu',T('Model językowy (jak czat) przez serwer zajęć'),`<p class="ai-lead"><b>${T('Koszt pokrywa prowadzący – nic nie zepsujecie.')}</b> ${T('Wpiszcie kod zajęć od prowadzącego i naciśnijcie „Połącz”. Limit na zespół jest ustawiony z góry. Gdy serwer zajęć jest niedostępny, laboratorium pokazuje tylko nagrane odpowiedzi dla ustawień domyślnych.')}</p>
 <div class="grid3 mt ai-grid"><div class="field"><label for="aiCode">${T('Kod zajęć')}</label><input id="aiCode" class="input" type="text" autocomplete="off" spellcheck="false" value="${esc(S.ai.code)}"${S.example?' disabled':''}></div><div class="field"><label for="aiModel">${T('Model')}</label><select id="aiModel" class="input"${S.example?' disabled':''}>${opts}</select></div><div class="field"><button type="button" class="btn-ink" id="aiConnect"${S.example?' disabled':''}>${ic('plug')}${T('Połącz')}</button></div></div>
 <p class="mt" id="aiStatus" role="status"></p><p id="aiNoCodeRow" hidden><button type="button" class="btn-ghost btn-sm" id="aiNoCode">${ic('play')}${T('Przejdźcie dalej bez kodu','Carry on without a code')}</button></p><details class="ai-adv mt" id="aiAdv"><summary>${T('Dla zaawansowanych: API, tokeny i koszt')}</summary><p>${T('Kod zajęć jest wymieniany na tymczasową sesję, a wywołania idą przez serwer zajęć (API): klucz API nie trafia do przeglądarki. Każda odpowiedź pokazuje liczbę tokenów (kawałków tekstu), koszt i czas.')}</p><p class="hint">${T('Cena za 1 mln tokenów (wejście / wyjście)')}: ${prices}</p><p class="hint ai-cost" id="aiSpend"></p></details>${S.trainer?`<p class="hint"><button type="button" class="linkbtn" id="aiRecord">${T('Dla prowadzącego: pobierz odpowiedzi z tej sesji jako replay.json')}</button></p>`:''}`,{tone:'ink',meta:`<span id="aiChip" class="edu-chip tone-stone"></span>`})}</div>`}
function renderAiState(){if(typeof helpSync==='function')helpSync();const b=$('#aiBar');if(!b)return;b.dataset.aiState=AIS.state;b.dataset.aiError=AIS.err;const cb=$('#aiConnect');if(cb)cb.className=AIS.state==='ready'?'btn-ghost':'btn';const chip=$('#aiChip'),st=$('#aiStatus');
 // A network fallback to the recordings (AIS.replayed) shows as recorded answers, not as a red "offline" next to answers that work.
 const L=AIS.replayOnly||AIS.replayed&&(AIS.state==='offline'||AIS.state==='ready')?[T('nagrane odpowiedzi','recorded answers'),'yellow']:{nocode:[T('brak kodu'),'stone'],idle:[T('niesprawdzone'),'stone'],busy:[T('łączenie…'),'yellow'],ready:[T('połączono'),'green'],error:[T('błąd','error'),'red'],offline:['offline','red']}[AIS.state]||['','stone'];
 chip.textContent=L[0];chip.className='edu-chip tone-'+L[1];
 // A stale "type the class code" toast goes once the connection works.
 if(AIS.state==='ready'&&!toastEl.hidden){const tm=$('span',toastEl);if(tm&&[aiErrText('nocode'),aiErrText('bad_code')].some(x=>tm.textContent.startsWith(x)))hideToast()}const ncr=$('#aiNoCodeRow');if(ncr)ncr.hidden=S.example||AIS.replayOnly||AIS.state==='ready'||!(!S.ai.code||['nocode','bad_code'].includes(AIS.err||(AIS.state==='nocode'?'nocode':'')));
 st.textContent=S.example?aiErrText('example'):AIS.replayOnly?(AIS.err==='replay_miss'?aiErrText('replay_miss'):T('Pracujecie bez kodu zajęć, na nagranych odpowiedziach: działają ustawienia domyślne, a każda zmiana ustawień wymaga kodu od prowadzącego.','You work without a class code, with recorded answers: the default settings work, and any settings change needs the code from the trainer.')):AIS.replayed?T('Serwer modelu jest niedostępny – pokazujemy nagrane odpowiedzi dla ustawień domyślnych.'):AIS.err?aiErrText(AIS.err):AIS.state==='ready'?(AIS.limits&&['team','total'].some(k=>AIS[k+'Spend']!=null&&typeof AIS.limits[k]==='number'&&AIS[k+'Spend']>=AIS.limits[k])?aiErrText('budget'):T('Połączono. Możecie uruchomić model – koszt pokrywa prowadzący.')):AIS.state==='nocode'?aiErrText('nocode'):'';
 if(X.aiHook)X.aiHook()}
function renderAiStats(){const el=$('#aiSpend');if(!el)return;const lim=AIS.limits&&isFinite(AIS.limits.team)?` ${T('z limitu')} ${usd(AIS.limits.team)}`:'';
 el.textContent=`${AIS.teamSpend!=null?`${T('Zespół dziś')}: ${usd(AIS.teamSpend)}${lim} · `:''}${T('w tej sesji')}: ${cnt(AIS.calls,'call')}, ${num(AIS.inTok,0)} + ${cnt(AIS.outTok,'token',num(AIS.outTok,0))}, ${usd(AIS.cost)}`}
function bindAiBar(){const c=$('#aiCode');if(!c)return;
 c.oninput=e=>{S.ai.code=e.target.value.trim();save();AIS.checked=false;if(!S.ai.code){if(!AIS.replayOnly)aiSetErr('nocode')}else if(AIS.state==='nocode'||AIS.err==='bad_code'){AIS.state='idle';AIS.err='';renderAiState()}};
 c.onkeydown=e=>{if(e.key==='Enter')aiCheck()};
 $('#aiConnect').onclick=()=>aiCheck();
 const nc=$('#aiNoCode');if(nc)nc.onclick=()=>{aiReplayOnly(true);toast(T('Pracujecie na nagranych odpowiedziach: działają ustawienia domyślne.','You work with recorded answers: the default settings work.'))};
 const rec=$('#aiRecord');if(rec)rec.onclick=()=>{if(!AIS.rec.size){toast(T('Brak nagranych odpowiedzi: najpierw uruchomcie model.'));return}dl('replay.json',aiRecordedJSON(),'application/json');toast(T(`Pobrano ${cnt(AIS.rec.size,'answer')}. Umieść plik obok aplikacji: zadziała, gdy serwer modelu będzie niedostępny.`,`Downloaded ${AIS.rec.size} answers. Put the file next to the app: it is used when the model server is unreachable.`))};
 $('#aiModel').onchange=e=>{if(AI_MODELS[e.target.value]){S.ai.model=e.target.value;save();if(X.aiHook)X.aiHook()}};
 renderAiState();renderAiStats();if(S.ai.code&&!AIS.checked&&!AIS.replayOnly)aiCheck()}
// Progress + cancel strip for a batch run. Returns {signal, progress(done,total), end()}.
const aiRunBox=id=>`<div class="ai-run" id="${id}" hidden aria-live="polite"><div class="row"><progress max="1" value="0"></progress><span class="edu-small" data-t></span><button type="button" class="btn-ghost btn-sm" data-cancel>${ic('square')}${T('Przerwij')}</button></div></div>`;
function aiStart(id,total,label){aiAbort();const box=$('#'+id),ctl=new AbortController(),c0=AIS.cost;AIS.run=ctl;
 const upd=(d,n)=>{if(!box.isConnected)return;const pr=$('progress',box);pr.max=n;pr.value=d;$('[data-t]',box).textContent=`${label}: ${d}/${n} · ${usd(AIS.cost-c0)}`};
 box.hidden=false;upd(0,total);$('[data-cancel]',box).onclick=()=>ctl.abort();icons(box);
 return{signal:ctl.signal,progress:upd,end:()=>{if(AIS.run===ctl)AIS.run=null;if(box.isConnected)box.hidden=true;if(X.renderPending)setTimeout(()=>{if(AIS.run||!X.renderPending)return;X.renderPending=false;if(X.storagePending){X.storagePending=false;try{S.teams=normTeams((readStore()||{}).teams)}catch(e){}}render()},0)}}}
function aiFailToast(e){if(!(e instanceof AiError)||e.kind==='aborted')return;toast(aiErrText(e.kind));if(e.kind==='nocode'||e.kind==='bad_code'){const c=$('#aiCode');if(c&&!c.disabled){c.scrollIntoView({block:'center'});c.focus({preventScroll:true})}}}

