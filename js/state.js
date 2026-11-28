// js/state.js - State: the team state object S, its defaults, normalisation and storage.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// ─── State ───
// The knowledge assistant is built with the language model only (gen stays in the state as 'llm' for the code that reads it).
// This copy has one track, the knowledge assistant (rag); a team starts on it.
const defaultLab=()=>({rag:{docs:[],read:[],size:40,overlap:0,k:3,min:.3,ins:null,fit:null,msgs:[],testViews:0,revealed:false,gen:'llm',judge:false,mrun:null}});
const defaultTeam=()=>({name:'',track:'rag',checks:{},notes:{},arch:{sel:{},infra:'',decisions:{}},log:[],lab:defaultLab(),goal:'',onboardedAt:'',seen:{testSave:true},site:{newsRead:false,contactSent:false,intranetOpened:false},inbox:[],quizzes:{},challenges:{},risks:{},badges:[],disc:{},dataFolders:[],dataOk:false});
let S={lang:'pl',team:1,view:'home',sub:{demos:'life',lab:'rag',rybex:'home'},teams:{},ai:{code:'',model:'deepseek'},trainer:false,example:false,rooms:true};
const AIS={state:'nocode',err:'',checked:false,calls:0,inTok:0,outTok:0,cost:0,teamSpend:null,limits:null,rec:new Map(),replay:undefined,run:null,timeoutMs:AI_TIMEOUT_MS};
// T(pl): the Polish text is the key, English comes from i18n/en.js (window.I18N_EN, fetched only for English readers, see needEn()); T(pl,en): both inline,
// for texts with ${} parts or a Polish text that needs more than one English one. Until the dictionary has arrived an English reader sees the Polish text.
const T=(pl,en)=>S.lang==='pl'?pl:en!==undefined?en:(window.I18N_EN&&window.I18N_EN[pl])||pl,langIx=()=>S.lang==='pl'?0:1;
const TOK_SAMPLE={pl:`Puszka szprota w oleju, partia ${LOT} została wstrzymana.`,en:`A can of sprats in oil, batch ${LOT}, has been put on hold.`};
const X={life:0,tokTxt:TOK_SAMPLE.pl,tokIn:'1',tokOut:'1',tokCtx:'460',tokAns:'200',tokCalls:'10080',tokK:3,tokFrag:'40',tokUsers:'80',tokPerDay:'6',tokDays:'21',tokDocW:'200000',tokRebuild:'2',tokRepeat:'30',ragStep:-1,testPct:20,leak:false,shuf:1,thr:.3,prev:15,frag:40,ragTimer:null};
let FSEL='project_description.md',toastTimer=null,liveTimer=null,saveFailed=false;

function isObj(o){return !!o&&typeof o==='object'&&!Array.isArray(o)}
function numOr(v,d){return typeof v==='number'&&isFinite(v)?v:d}
function clampNum(v,lo,hi,d){return Math.min(hi,Math.max(lo,numOr(v,d)))}
function clampInt(v,lo,hi,d){return Math.round(clampNum(v,lo,hi,d))}
function cleanMsg(m){if(!isObj(m)||typeof m.q!=='string'||typeof m.a!=='string')return null;return{q:m.q,a:m.a,src:Array.isArray(m.src)?m.src.filter(isObj).map(x=>({doc:String(x.doc||''),par:String(x.par||'')})):[],sim:numOr(m.sim,0),refused:!!m.refused,lang:m.lang==='pl'||m.lang==='en'?m.lang:undefined,ai:cleanUse(m.ai),note:typeof m.note==='string'?m.note.slice(0,300):undefined}}
function cleanUse(u){if(!isObj(u))return undefined;return{model:String(u.model||''),in:clampNum(u.in,0,1e7,0),out:clampNum(u.out,0,1e7,0),cost:clampNum(u.cost,0,1e4,0),paid:clampNum(u.paid,0,1e4,clampNum(u.cost,0,1e4,0)),ms:clampNum(u.ms,0,1e7,0),cached:!!u.cached,...(u.replayed===true?{replayed:true}:{})}}
function cleanSum(u){if(!isObj(u))return null;return{model:String(u.model||''),calls:clampInt(u.calls,0,1e7,0),inTok:clampNum(u.inTok,0,1e9,0),outTok:clampNum(u.outTok,0,1e9,0),cost:clampNum(u.cost,0,1e4,0),paid:clampNum(u.paid,0,1e4,clampNum(u.cost,0,1e4,0)),ms:u.ms==null?null:clampNum(u.ms,0,1e7,0),cached:clampInt(u.cached,0,1e7,0),...(typeof u.replayed==='number'&&isFinite(u.replayed)&&u.replayed>0?{replayed:clampInt(u.replayed,0,clampInt(u.cached,0,1e7,0),0)}:{})}}
// Question types of the knowledge-assistant set; runs saved before the types existed have none
const RAG_TYPES=['direct','para','multi','version','context','long','oos'];
function cleanRagRun(o){if(!isObj(o)||!Array.isArray(o.rows)||!isObj(o.res)||!isObj(o.sum))return null;const R=o.res;return{sig:String(o.sig||''),base:String(o.base||'').slice(0,40),...(isObj(o.emb)?{emb:{calls:clampInt(o.emb.calls,0,1e6,0),tok:clampNum(o.emb.tok,0,1e9,0),cost:clampNum(o.emb.cost,0,1e4,0)}}:{}),set:o.set==='test'?'test':'dev',judge:!!o.judge,sum:cleanSum(o.sum),judgeN:o.judgeN==null?null:clampInt(o.judgeN,0,99,0),failed:clampInt(o.failed,0,99,0),agree:o.agree==null?null:clampNum(o.agree,0,1,0),
 res:{hit:clampInt(R.hit,0,99,0),ok:clampInt(R.ok,0,99,0),ref:clampInt(R.ref,0,99,0),n:clampInt(R.n,0,99,0),nOos:clampInt(R.nOos,0,99,0),prec:clampNum(R.prec,0,1,0),...(isObj(R.byType)?{byType:Object.fromEntries(Object.keys(R.byType).filter(t=>RAG_TYPES.includes(t)&&isObj(R.byType[t])).map(t=>[t,Object.fromEntries(['n','ok'].map(k=>[k,clampInt(R.byType[t][k],0,99,0)]))]))}:{})},
 rows:o.rows.slice(0,40).filter(isObj).map(r=>({q:String(r.q||''),doc:String(r.doc||''),...(RAG_TYPES.includes(r.type)?{type:r.type}:{}),oos:!!r.oos,a:String(r.a||'').slice(0,600),good:!!r.good,refused:!!r.refused,err:!!r.err,src:Array.isArray(r.src)?r.src.filter(isObj).map(x=>({doc:String(x.doc||''),par:String(x.par||'')})):[],judge:isObj(r.judge)?{correct:!!r.judge.correct,grounded:!!r.judge.grounded,reason:String(r.judge.reason||'').slice(0,200)}:null,ret:Array.isArray(r.ret)?r.ret.filter(isObj).slice(0,8).map(x=>({i:clampInt(x.i,0,1e5,0),d:String(x.d||'').slice(0,20),p:String(x.p||'').slice(0,8),s:clampNum(x.s,-1,1,0),u:!!x.u})):[]}))}}
// Baseline entries of older team files (base:true) are dropped: the labs no longer have a baseline.
function cleanLog(l){if(!isObj(l)||l.base===true||l.track!=='rag')return null;const o={id:String(l.id||Math.random().toString(36).slice(2)),ts:String(l.ts||''),track:String(l.track||''),note:String(l.note||'').slice(0,1000),testViews:clampInt(l.testViews,0,1e6,0)};if(typeof l.text==='string')o.text=l.text;if(isObj(l.cfg))o.cfg=l.cfg;if(isObj(l.res))o.res=l.res;return o}
// Copies the entries of a plain object whose key is a short string and whose value passes keep (returns the stored value or undefined).
function cleanMap(o,keep,keyOk=k=>k.length<=40){const r={};if(isObj(o))for(const k in o){if(k==='__proto__'||!keyOk(k))continue;const v=keep(o[k]);if(v!==undefined)r[k]=v}return r}
function cleanQuiz(q){if(!isObj(q))return undefined;return{answers:cleanMap(q.answers,v=>Number.isInteger(v)&&v>=0&&v<=99?v:undefined),first:cleanMap(q.first,v=>typeof v==='boolean'?v:undefined),doneAt:typeof q.doneAt==='string'?q.doneAt.slice(0,40):''}}
function cleanInbox(x){return isObj(x)&&typeof x.text==='string'&&Object.hasOwn(CAT,x.cat)&&Number.isInteger(x.product)&&x.product>=0&&x.product<PRODUCTS.length?{id:String(x.id||'').slice(0,40),ts:String(x.ts||'').slice(0,40),product:x.product,cat:x.cat,text:x.text.slice(0,2000)}:null}
// The first n entries of a plain object (team files are capped so a hand-edited file cannot grow without bound).
const capKeys=(o,n)=>Object.fromEntries(Object.entries(o).slice(0,n));
function normTeam(t){const d=defaultTeam();if(!isObj(t))return d;
 d.name=typeof t.name==='string'?t.name.slice(0,120):'';d.track='rag';
 if(isObj(t.checks))for(const k in t.checks)d.checks[k]=!!t.checks[k];
 if(isObj(t.notes))for(const k in t.notes)d.notes[k]=String(t.notes[k]).slice(0,4000);
 if(isObj(t.arch)){const known=new Set(LANES().flatMap(l=>l[2].map(o=>o[0])));if(isObj(t.arch.sel))for(const k in t.arch.sel)if(known.has(k))d.arch.sel[k]=!!t.arch.sel[k];if(INFRA.includes(t.arch.infra))d.arch.infra=t.arch.infra;d.arch.decisions=cleanMap(t.arch.decisions,v=>typeof v==='string'&&v.length<=20?v:undefined)}
 d.goal=typeof t.goal==='string'?t.goal.slice(0,300):'';d.onboardedAt=typeof t.onboardedAt==='string'?t.onboardedAt.slice(0,40):'';
 // seen: 49 keys plus the step-7 marker, so the cap never drops the marker.
 const sn=cleanMap(t.seen,v=>typeof v==='boolean'?v:undefined);d.seen=capKeys(Object.fromEntries(Object.entries(sn).filter(e=>e[0]!=='testSave'&&!e[0].startsWith('baseRun.'))),49);if(sn.testSave===true)d.seen.testSave=true;if(isObj(t.site))for(const k in d.site)d.site[k]=t.site[k]===true;
 if(Array.isArray(t.inbox))d.inbox=t.inbox.map(cleanInbox).filter(Boolean).slice(-20);
 d.quizzes=cleanMap(t.quizzes,cleanQuiz,k=>DEMO_KEYS.includes(k)||k==='risk');d.disc=cleanMap(t.disc,v=>typeof v==='string'?v.slice(0,1000):undefined,k=>/^life[0-5]$/.test(k));d.challenges=capKeys(cleanMap(t.challenges,v=>v==='done'?v:undefined),50);
 d.risks=capKeys(cleanMap(t.risks,v=>Number.isInteger(v)&&v>=0&&v<=9?v:undefined),50);if(Array.isArray(t.badges))d.badges=[...new Set(t.badges.filter(b=>typeof b==='string'&&b.length<=40))].slice(0,30);
 if(Array.isArray(t.log))d.log=t.log.map(cleanLog).filter(Boolean);
 // Step 7 needs a saved test result; only a log that already holds an entry saved after a test view keeps the older allowance.
 if(!d.seen.testSave&&!d.log.some(l=>l.testViews>0))d.seen.testSave=true;
 const L=isObj(t.lab)?t.lab:{},r=isObj(L.rag)?L.rag:{};
 const fit=x=>typeof x==='string'&&x.length<=80?x:null;
 // Knowledge assistant: the settings of the base (documents, fragment size, overlap) and of the answer (k, threshold, instruction); `fit` is the signature of the last build, the vectors are never in the file.
 // Files from before the vector search ({k,chunk,min,...}, no `size`) keep the chat and the test views; search settings and the old run start from the defaults (the similarity scale changed).
 if('size'in r){const ids=DOCS.map(x=>x.id);if(Array.isArray(r.docs))d.lab.rag.docs=ids.filter(id=>r.docs.includes(id));if(Array.isArray(r.read))d.lab.rag.read=ids.filter(id=>r.read.includes(id));d.lab.rag.size=Math.round(clampNum(r.size,20,300,40)/10)*10;d.lab.rag.overlap=clampInt(r.overlap,0,30,0);d.lab.rag.k=clampInt(r.k,1,6,3);d.lab.rag.min=Math.round(clampNum(r.min,0,.8,.3)*100)/100;d.lab.rag.ins=typeof r.ins==='string'&&r.ins.trim()?r.ins.trim().slice(0,2000):null;d.lab.rag.fit=fit(r.fit);d.lab.rag.mrun=cleanRagRun(r.mrun)}
 // Data page: the company folders the team marked as useful for the assistant, and whether the check passed.
 if(Array.isArray(t.dataFolders))d.dataFolders=DATA_FOLDERS.map(g=>g.id).filter(id=>t.dataFolders.includes(id));d.dataOk=t.dataOk===true;
 // The version chosen in lab step 5 for the go-live (a log entry id).
 if(typeof r.pick==='string'&&r.pick.length<=40)d.lab.rag.pick=r.pick;
 // Go-live: questions asked in the chat, the final-test rows (compact) and the team's verdict and conclusion.
 if(isObj(t.deploy)){const p=t.deploy,str=(x,n)=>typeof x==='string'?x.slice(0,n):'';d.deploy={asked:clampInt(p.asked,0,1e4,0),done:p.done===true,meets:['yes','no'].includes(p.meets)?p.meets:'',note:str(p.note,1500),ts:str(p.ts,40),
  rows:Array.isArray(p.rows)?p.rows.slice(0,40).filter(isObj).map(x=>({q:str(x.q,300),a:str(x.a,700),good:x.good===true,refused:x.refused===true,oos:x.oos===true,doc:str(x.doc,80),type:str(x.type,20),src:str(x.src,120),found:x.found===true,why:str(x.why,40)})):[],
  checks:isObj(p.checks)?Object.fromEntries(Object.entries(p.checks).filter(([k,v])=>/^[a-z]{1,12}$/.test(k)&&['yes','no'].includes(v))):{},
  res:isObj(p.res)?{ok:clampInt(p.res.ok,0,99,0),n:clampInt(p.res.n,0,99,0),ref:clampInt(p.res.ref,0,99,0),nOos:clampInt(p.res.nOos,0,99,0),hit:clampInt(p.res.hit,0,99,0)}:null,
  log:isObj(p.log)&&isObj(p.log.cfg)&&isObj(p.log.res)?{cfg:p.log.cfg,res:p.log.res,ai:isObj(p.log.ai)?p.log.ai:null,agree:typeof p.log.agree==='number'?p.log.agree:null}:null}}
 d.lab.rag.testViews=clampInt(r.testViews,0,1e6,0);
 const goliveTest=isObj(t.deploy)&&(t.deploy.done===true||Array.isArray(t.deploy.rows)&&t.deploy.rows.length>0);d.lab.rag.revealed=!!r.revealed&&goliveTest;d.lab.rag.judge=!!r.judge;if(Array.isArray(r.msgs))d.lab.rag.msgs=r.msgs.map(cleanMsg).filter(Boolean);
 return d}
function readStore(){const raw=localStorage.getItem(STORE_KEY);return raw?JSON.parse(raw):null}
function normTeams(o){const r={};if(isObj(o))for(const k in o)r[k]=normTeam(o[k]);return r}
try{const x=readStore();if(isObj(x)){if(x.lang==='en'||x.lang==='pl')S.lang=x.lang;if(+x.team>=1&&+x.team<=TEAM_COUNT)S.team=+x.team;if(NAV.some(n=>n[0]===x.view)||x.view==='rybex')S.view=x.view;if(isObj(x.sub)){if(DEMO_KEYS.includes(x.sub.demos))S.sub.demos=x.sub.demos;if(LAB_KEYS.includes(x.sub.lab))S.sub.lab=x.sub.lab;if(RYBEX_PAGES.includes(x.sub.rybex))S.sub.rybex=x.sub.rybex}S.teams=normTeams(x.teams);if(isObj(x.ai)){if(typeof x.ai.code==='string')S.ai.code=x.ai.code.slice(0,80);if(AI_MODELS[x.ai.model])S.ai.model=x.ai.model}if(typeof x.rooms==='boolean')S.rooms=x.rooms;if(typeof x.fsel==='string'&&FILES().flatMap(g=>g.f).some(f=>f[0]===x.fsel))FSEL=x.fsel}}catch(e){}
if(S.ai.code)AIS.state='idle';
// While S.example is on, team() is the in-memory worked example (never stored); S.teams is not touched.
let exTeam=null,exFrom=null;
const team=()=>S.example&&exTeam?exTeam:S.teams[S.team]||(S.teams[S.team]=defaultTeam());
// Replaces the current team object (undo, restore): the example copy in example mode, else the team's slot.
function setTeam(t){if(S.example)exTeam=t;else S.teams[S.team]=t}
const lab=()=>team().lab;

