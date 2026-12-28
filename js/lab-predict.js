// js/lab-predict.js - Lab wizard of the forecast and machine-failure tracks: gate, station panes, experiments one at a time, version pick.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// Mirrors the knowledge-assistant wizard (ragGate, ragPanes, ragExp*, ragPickRender in js/lab-core.js) for the two tracks whose
// model is trained in the browser (js/forecast-tf.js, js/maint-tf.js). Exported per track: fcGate/mtGate, fcPanes/mtPanes,
// fcExpCur, fcExpRender, fcExpFrom(id), fcCfgDiff(a,b), fcExpSplit(div), fcExpSettingsRender, fcPickRender, fcLabRuns(t),
// fcPickedRun(t), fcPickOk(t) (and the mt* twins); fcModelFor/mtModelFor live in the lab files.
// ─── Trained models in memory ───
// One entry per settings signature: {key, k, M (trainer), done, err, res, p (Promise of M)}. Same settings = same model:
// a second request joins the running training or gets the trained one. Training runs in small chunks (one curve point each)
// and yields to the page in between, so the curve grows live and the page stays responsive.
// At most PDL_KEEP trained models stay in memory: the least recently requested finished ones are dropped and their TF.js
// tensors disposed (never one still training, nor the model of either lab's current settings).
const PDL_MODELS=new Map(),PDL_KEEP=16;
const pdlYield=()=>new Promise(r=>setTimeout(r,12));
function pdlEvict(){if(PDL_MODELS.size<=PDL_KEEP)return;const keep=new Set();try{const l=lab();if(l.fc)keep.add(fcKey(l.fc));if(l.mt)keep.add(mtKey(l.mt))}catch(x){}
 for(const[key,x]of PDL_MODELS){if(PDL_MODELS.size<=PDL_KEEP)break;if(!x.done||keep.has(key))continue;PDL_MODELS.delete(key);if(x.M)try{x.M.dispose()}catch(y){}}}
function pdlTrain(key,make,k){let e=PDL_MODELS.get(key);if(e){PDL_MODELS.delete(key);PDL_MODELS.set(key,e);return e}
 e={key,k,M:null,done:false,err:null,res:null};PDL_MODELS.set(key,e);pdlEvict();
 e.p=(async()=>{await tfReady();pdlLive(k,key);const M=make();e.M=M;const n=Math.max(1,Math.ceil(M.cfg.rounds/50));
  while(!M.step(n)){pdlLive(k,key);await pdlYield()}e.done=true;pdlLive(k,key);return M})();
 e.p.catch(err=>{console.warn('pdlTrain',key,err);e.err=err;if(PDL_MODELS.get(key)===e)PDL_MODELS.delete(key);if(e.M)try{e.M.dispose()}catch(x){}pdlLive(k,key)});
 return e}
// A training step of a track: redraw its lab when it is on screen (X.pdlLive is set by labFc / labMaint).
function pdlLive(k,key){if(S.view==='lab'&&S.sub.lab===k&&typeof X.pdlLive==='function')try{X.pdlLive(k,key)}catch(e){console.warn(e)}}
// ─── Track descriptions ───
const PDL_LAB={forecast:'fc',maint:'mt'};
const PDL_LOCK_MSG=()=>T('Test końcowy wdrożonej wersji jest już zrobiony – ustawień nie można zmienić.','The final test of the deployed version is done – the settings can no longer change.');
// The go-live final test locks the picked version (as on the knowledge-assistant track).
const pdlLocked=t=>{const D=t&&t[PD_DEP_KEY[t.track]],P=isObj(D)&&isObj(D.pd)&&D.pd.track===t.track?D.pd:null;return!!(P&&(D.done||isObj(P.res)))};
// Saved lab experiments of the trained-model shape (older entries of the earlier lab stay readable in the log, never pickable).
const pdlNew=(k,c)=>k==='forecast'?'win'in c&&'hidden'in c:'hidden'in c&&isObj(c.f);
const pdlRuns=(t,k)=>t.log.filter(l=>l.track===k&&isObj(l.cfg)&&isObj(l.res)&&!l.res.deploy&&!legacyRun(l)&&pdlNew(k,l.cfg));
const pdlPicked=(t,k)=>{const L=t.lab&&t.lab[PDL_LAB[k]],id=L&&L.pick;return id?pdlRuns(t,k).find(l=>l.id===id)||null:null};
function fcLabRuns(t){return pdlRuns(t,'forecast')}
function mtLabRuns(t){return pdlRuns(t,'maint')}
function fcPickedRun(t){return pdlPicked(t,'forecast')}
function mtPickedRun(t){return pdlPicked(t,'maint')}
function fcPickOk(t){return!!pdlPicked(t,'forecast')}
function mtPickOk(t){return!!pdlPicked(t,'maint')}
// The settings now, in the shape of a saved experiment's cfg (data = the data part's choices, when it stores any).
function pdlCfgNow(k,L){const ds=pdlSigData(L),c=k==='forecast'?{...fcCfg(L),h:FC_H}:{...mtCfg(L),thr:L.thr,keys:mtKeys(L)};if(ds)c.data=ds;return c}
// A saved cfg back into the lab; the model of those settings is trained again silently (L.fit) when the data still match.
function pdlApply(k,L,c){if(!isObj(c))return;
 if(k==='forecast'){if([0,1,2,3].includes(c.p))L.p=c.p;if(FC_WINS.includes(c.win))L.win=c.win;if(FC_HIDDEN.includes(c.hidden))L.hidden=c.hidden;L.pool=c.pool?1:0;if(FC_ROUNDS.includes(c.rounds))L.rounds=c.rounds;if((c.data||'')===pdlSigData(L))L.fit=fcSig(L)}
 else{if(isObj(c.f)){const f={};Object.keys(MT_UNIT).forEach(x=>f[x]=c.f[x]?1:0);if(Object.values(f).some(Boolean))L.f=f}if(MT_WINS.includes(c.win))L.win=c.win;if(MT_HIDDEN.includes(c.hidden))L.hidden=c.hidden;if(MT_ROUNDS.includes(c.rounds))L.rounds=c.rounds;if(typeof c.thr==='number'&&c.thr>=.05&&c.thr<=.95)L.thr=c.thr;if((c.data||'')===pdlSigData(L))L.fit=mtSig(L)}}
// What differs between two experiments, as plain lines; train = the change needs a new training.
function pdlCfgDiff(k,a,b){const out=[];if(!isObj(a)||!isObj(b))return out;
 if((a.data||'')!==(b.data||''))out.push({train:true,t:T('dane: inne wybory w stacji 2','data: other choices in station 2')});
 if(k==='forecast'){if(a.p!==b.p)out.push({train:true,t:`${T('produkt','product')}: ${fcProd(a.p)} → ${fcProd(b.p)}`});
  if(a.win!==b.win)out.push({train:true,t:T(`okno ${a.win} → ${b.win} mies.`,`window ${a.win} → ${b.win} mo.`)});
  if(a.hidden!==b.hidden)out.push({train:true,t:`${fcHidTxt(a.hidden)} → ${fcHidTxt(b.hidden)}`});
  if(!!a.pool!==!!b.pool)out.push({train:true,t:`${a.pool?T('wszystkie produkty','all products'):T('tylko ten produkt','this product only')} → ${b.pool?T('wszystkie produkty','all products'):T('tylko ten produkt','this product only')}`});
  if(a.rounds!==b.rounds)out.push({train:true,t:T(`rundy ${a.rounds} → ${b.rounds}`,`rounds ${a.rounds} → ${b.rounds}`)});return out}
 const ka=mtKeys(a).slice().sort(),kb=mtKeys(b).slice().sort();if(ka.join('+')!==kb.join('+'))out.push({train:true,t:`${T('czujniki','sensors')}: ${ka.map(MT_KEY).join(' + ')} → ${kb.map(MT_KEY).join(' + ')}`});
 if(a.win!==b.win)out.push({train:true,t:T(`okno ${a.win} → ${b.win} min`,`window ${a.win} → ${b.win} min`)});
 if(a.hidden!==b.hidden)out.push({train:true,t:T(`warstwa ukryta ${a.hidden||'brak'} → ${b.hidden||'brak'}`,`hidden layer ${a.hidden||'none'} → ${b.hidden||'none'}`)});
 if(a.rounds!==b.rounds)out.push({train:true,t:T(`rundy ${a.rounds} → ${b.rounds}`,`rounds ${a.rounds} → ${b.rounds}`)});
 if(Math.abs((a.thr||0)-(b.thr||0))>1e-9)out.push({t:`${T('próg alarmu','alarm threshold')} ${mtPct(a.thr)} → ${mtPct(b.thr)}`});return out}
function fcCfgDiff(a,b){return pdlCfgDiff('forecast',a,b)}
function mtCfgDiff(a,b){return pdlCfgDiff('maint',a,b)}
// The model of the current settings: trained and on screen, or not yet.
const pdlEntry=k=>{const L=lab()[PDL_LAB[k]];return PDL_MODELS.get(k==='forecast'?fcKey(L):mtKey(L))};
const pdlReady=k=>{const e=pdlEntry(k);return!!(e&&e.done)};
// The score of a result in words: forecast error on the hidden months; breakdowns caught and false-alarm minutes.
function pdlScore(k,r,short){if(!isObj(r))return'';if(k==='forecast')return typeof r.mape==='number'?(short?`<b>${pct(r.mape)}</b>`:`${T('błąd na miesiącach kontrolnych','error on the control months')} <b>${pct(r.mape)}</b>${typeof r.mae==='number'?` (${num(r.mae)} ${T('tys. szt.','k units')})`:''}`):'';
 const e=r.ev;return isObj(e)?`<b>${e.caught} ${T('z','of')} ${e.total}</b> ${T('awarii','breakdowns')}${short?'':e.delay!=null?`, ${T('alarm po','alarm after')} ${num(e.delay,1)} min`:''}, ${Math.round(r.fp)} ${T('min fałszywych','false min')}`:''}
// The current (unsaved) result on screen, in the shape of res: null while not trained.
function pdlNowRes(k){const e=pdlEntry(k);if(!e||!e.done)return null;const L=lab()[PDL_LAB[k]];
 if(k==='forecast'){const R=e.res||(e.res=fcResult(e.M,L));return{mape:R.mape,mae:R.mae}}const R=mtResult(e.M,L.thr);return{ev:R.ev,fp:R.fp}}
const pdlTrapChip=(k,r)=>isObj(r)&&r.trap?' '+(k==='forecast'?FC_TRAP():MT_TRAP()):'';
// ─── Experiments one at a time (the experiment station's sub-steps) ───
// X.pdExp[k] is the experiment on screen (0-based), never ahead of the saved ones; X.pdExpBase[k] = the saved one it starts from.
function pdlExpCur(k){const n=pdlRuns(team(),k).length;X.pdExp=X.pdExp||{};X.pdExpBase=X.pdExpBase||{};if(X.pdExpTeam!==S.team){X.pdExp={};X.pdExpBase={};X.pdExpTeam=S.team}
 if(X.pdExp[k]==null||X.pdExp[k]>n)X.pdExp[k]=Math.min(n,Math.max(MIN_EXPERIMENTS-1,n));return X.pdExp[k]}
function pdlExpFrom(k,id){const t=team(),l=pdlRuns(t,k).find(x=>x.id===id),L=t.lab[PDL_LAB[k]];if(!l)return;
 if(pdlLocked(t)&&pdlPicked(t,k)){toast(PDL_LOCK_MSG());return}
 pdlApply(k,L,l.cfg);save();pdlExpCur(k);X.pdExp[k]=pdlRuns(t,k).length;X.pdExpBase[k]=id;if(typeof X.labRedraw==='function')X.labRedraw();pdlExpRender(k);if(X.room)X.room.handle.refresh();
 announce(T('Ustawienia eksperymentu wróciły do laboratorium. Zmieńcie jedną rzecz i wytrenujcie model.','The experiment’s settings are back in the lab. Change one thing and train the model.'));
 const r=$('#'+PDL_LAB[k]+'ExpDiff');if(r)r.scrollIntoView({block:'center',behavior:'smooth'})}
function pdlExpRender(k){const P=PDL_LAB[k],v=$('#'+P+'ExpView');if(!v)return;const t=team(),runs=pdlRuns(t,k),n=runs.length,M=MIN_EXPERIMENTS,i=pdlExpCur(k),rec=i<n?runs[i]:null,base=X.pdExpBase[k]&&runs.find(x=>x.id===X.pdExpBase[k]),prev=base||(i>0?runs[i-1]:null),live=!rec;
 $('#'+P+'ExpHead',v).innerHTML=`<div class="callout tone-${live?'yellow':'green'} edu-block"><p style="margin:0"><b>${ragExpLabel(i)}</b> – ${live?(i?(base?T(`zmieńcie jedną rzecz w porównaniu z eksperymentem ${runs.indexOf(base)+1}, wytrenujcie model i zapiszcie wynik.`,`change one thing compared with experiment ${runs.indexOf(base)+1}, train the model and save the result.`):i>=M?T('dodatkowy, nieobowiązkowy: zmieńcie jedną rzecz, wytrenujcie model i zapiszcie wynik – albo przejdźcie dalej.','extra, optional: change one thing, train the model and save the result – or move on.'):T('zmieńcie jedną rzecz w porównaniu z poprzednim eksperymentem, wytrenujcie model i zapiszcie wynik.','change one thing compared with the previous experiment, train the model and save the result.')):T('wytrenujcie model na obecnych ustawieniach i zapiszcie wynik. To wasz punkt odniesienia.','train the model on the current settings and save the result. This is your reference point.')):T('zapisany.','saved.')}</p>${live&&prev?`<p style="margin:8px 0 0">${base?T(`Punkt wyjścia: eksperyment ${runs.indexOf(base)+1}`,`Starting point: experiment ${runs.indexOf(base)+1}`):T('Poprzedni eksperyment','Previous experiment')}: ${esc(cfgText(prev))} · ${pdlScore(k,prev.res)}</p>`:''}</div>`;
 const done=$('#'+P+'ExpDone',v);done.innerHTML=rec?`<div class="card mt"><div class="card-body"><p style="margin-top:0">${pdlScore(k,rec.res)}${pdlTrapChip(k,rec.res)} · ${esc(cfgText(rec))}</p>${rec.note?`<p><b>${T('Wniosek','Conclusion')}:</b> ${esc(rec.note)}</p>`:''}<p class="row" style="margin-bottom:0;gap:8px"><button type="button" class="btn-ghost btn-sm" data-pd-from="${rec.id}">${ic('rotate-ccw')}${T('Uruchomcie ponownie z innymi ustawieniami','Run again with other settings')}</button><span class="hint" style="margin:0">${T('Ustawienia tego eksperymentu wrócą do laboratorium jako punkt wyjścia nowego.','This experiment’s settings come back to the lab as the starting point of a new one.')}</span></p></div></div>`:'';
 $$('[data-pd-from]',done).forEach(b=>b.onclick=()=>pdlExpFrom(k,b.dataset.pdFrom));icons(done);
 {const e=$('#'+P+'ExpSplit');if(e)e.hidden=!live}pdlExpSettingsRender(k)}
// The experiment station as two columns. Left: what this experiment changes (a live comparison and a second copy of the
// settings; on machine failures also the alarm threshold, moved here) and the train-and-save steps (run button with the score
// beside it, then the save bar moved from the lab). Right: the result and the live learning curve. Nodes are moved, never cloned.
function pdlExpSplit(k,div){const P=PDL_LAB[k],run=$('#'+P+'SecRun'),out=$('#'+P+'SecOut'),thr=k==='maint'?$('#mtThrBox'):null;
 const w=div(`<div class="exp-split" id="${P}ExpSplit"><aside class="exp-left"><div class="card exp-set"><div class="card-head"><span class="tile-h">${badge('sliders-horizontal','yellow')}<h3>${T('1. Co zmieniacie','1. What you change')}</h3></span></div><div class="card-body"><div id="${P}ExpDiff" aria-live="polite"></div><div id="${P}ExpThr"></div><details class="mt" id="${P}ExpSetBox" open><summary>${T('Ustawienia modelu (zmiana = nowy trening)','Model settings (a change = a new training)')}</summary>${k==='forecast'?fcSetHTML():mtSetHTML()}</details></div></div>
  <div class="card exp-go mt"><div class="card-head"><span class="tile-h">${badge('play','green')}<h3>${T('2. Wytrenujcie i zapiszcie','2. Train and save')}</h3></span></div><div class="card-body"><ol class="exp-steps" id="${P}ExpSteps"></ol><div class="row" style="gap:10px;align-items:center"><button type="button" class="btn" id="${P}Run">${ic('play')}${T('Wytrenujcie model na tych ustawieniach','Train the model on these settings')}</button><span class="rag-run-score" id="${P}RunScore" aria-live="polite"></span></div><div id="${P}ExpRun"></div></div></div></aside>
  <section class="exp-right"><div class="card"><div class="card-head"><span class="tile-h">${badge('list-checks','blue')}<h3>${k==='forecast'?T('Wynik na 6 miesiącach kontrolnych','Result on the 6 control months'):T('Wynik na minutach kontrolnych 300–599','Result on the control minutes 300–599')}</h3></span></div><div class="card-body"><div class="${k==='forecast'?'fc':'mt'}-curve" data-pd-curve="${k}"></div><div id="${P}ExpOut" class="mt"></div></div></div></section></div>`);
 if(thr)$('#'+P+'ExpThr',w).append(thr);
 if(run){const body=run.querySelector('.card-body')||run;$('#'+P+'ExpRun',w).append(...body.childNodes)}
 {const i=$('#expNote',w);if(i&&i.tagName==='INPUT'){const ta=document.createElement('textarea');for(const at of i.attributes)if(at.name!=='type')ta.setAttribute(at.name,at.value);ta.rows=2;ta.value=i.value;ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey)e.preventDefault()});i.replaceWith(ta)}}
 if(out){const body=out.querySelector('.card-body')||out;$('#'+P+'ExpOut',w).append(...body.childNodes)}
 (k==='forecast'?fcSetBind:mtSetBind)($('.pd-set',w));
 $('#'+P+'Run',w).onclick=()=>(k==='forecast'?fcTrainNow:mtTrainNow)();
 w.addEventListener('input',()=>pdlExpSettingsRender(k));w.addEventListener('change',()=>pdlExpSettingsRender(k));
 return w}
function pdlExpSettingsRender(k){const P=PDL_LAB[k],d=$('#'+P+'ExpDiff');if(!d)return;const t=team(),L=t.lab[P],runs=pdlRuns(t,k),i=pdlExpCur(k),base=X.pdExpBase[k]&&runs.find(x=>x.id===X.pdExpBase[k]),prev=base||(i>0?runs[i-1]:null),pn=prev?runs.indexOf(prev)+1:0,cur=pdlCfgNow(k,L),ch=prev?pdlCfgDiff(k,prev.cfg,cur):[],n=ch.length;
 const list=n?`<ul class="exp-chg">${ch.map(c=>`<li>${esc(c.t)}${c.train?` <span class="edu-chip tone-stone">${T('wymaga nowego treningu','needs a new training')}</span>`:''}</li>`).join('')}</ul>`:'';
 d.innerHTML=!prev?`<div class="callout edu-block tone-blue"><p style="margin:0">${T('Pierwszy eksperyment to punkt odniesienia: nic nie zmieniajcie, tylko wytrenujcie model na obecnych ustawieniach i zapiszcie wynik.','The first experiment is your reference point: change nothing, just train the model on the current settings and save the result.')}</p></div>`
  :n===0?`<div class="callout edu-block tone-yellow"><p style="margin:0"><b>${T('Nic jeszcze nie zmieniliście.','You have not changed anything yet.')}</b> ${T('Zmieńcie jedną rzecz w porównaniu z eksperymentem','Change one thing compared with experiment')} ${pn}: ${k==='forecast'?T('jedno ustawienie modelu poniżej.','one model setting below.'):T('próg alarmu albo jedno ustawienie modelu poniżej.','the alarm threshold or one model setting below.')}</p></div>`
  :n===1?`<div class="callout edu-block tone-green"><p style="margin:0"><b>${T('Zmieniacie jedną rzecz – dobrze.','You change one thing – good.')}</b> ${T('Względem eksperymentu','Compared with experiment')} ${pn}:</p>${list}</div>`
  :`<div class="callout edu-block tone-red"><p style="margin:0"><b>${T(`Zmieniliście ${n} rzeczy naraz.`,`You changed ${n} things at once.`)}</b> ${T('Nie będzie wiadomo, która z nich zmieniła wynik. Zostawcie jedną, resztę cofnijcie:','You will not know which one changed the result. Keep one and undo the rest:')}</p>${list}</div>`;
 // The steps, each ticked from the real state, the first open one marked.
 const e=pdlEntry(k),ready=!!(e&&e.done),busy=!!(e&&!e.done&&!e.err),dup=($('#expReady')||{dataset:{}}).dataset.state==='dup';
 const steps=[[!prev||n===1,prev?T('Zmieńcie jedną rzecz (panel wyżej).','Change one thing (panel above).'):T('Pierwszy eksperyment: bez zmian.','First experiment: no changes.')],
  [ready,ready?T('Model wytrenowany na tych ustawieniach.','The model is trained on these settings.'):busy?T('Model się uczy…','The model is learning…'):T('Wytrenujcie model (przycisk niżej) i obejrzyjcie krzywą uczenia.','Train the model (button below) and watch the learning curve.')],
  [false,T('Wpiszcie wniosek i zapiszcie wynik w dzienniku.','Write the conclusion and save the result to the log.')]];
 const first=steps.findIndex(x=>!x[0]),st=$('#'+P+'ExpSteps');
 if(st)st.innerHTML=steps.map((x,j)=>`<li class="${x[0]?'is-done':j===first?'is-now':''}"><span class="exp-st-mark">${x[0]?'✓':j+1}</span><span>${esc(x[1])}</span></li>`).join('');
 // One yellow action: train while the settings are untrained, then save (unless this result is already in the log).
 const rb=$('#'+P+'Run');if(rb){rb.className=ready||busy?'btn-ghost':'btn';rb.disabled=busy}
 const sv=$('#sv');if(sv&&sv.closest('#'+P+'ExpSplit'))sv.className=ready&&!dup?'btn':'btn-ghost';
 const sc=$('#'+P+'RunScore');if(sc){const r=pdlNowRes(k);sc.innerHTML=(r?pdlScore(k,r,true):`<span class="hint">${busy?T('trening trwa…','training…'):T('jeszcze nie wytrenowano','not trained yet')}</span>`)+(prev?` <span class="hint">· ${T(`eksp. ${pn}`,`exp. ${pn}`)}: ${pdlScore(k,prev.res,true)}</span>`:'')}
 const sp=$('#'+P+'ExpSplit');if(sp)Object.assign(sp.dataset,{changes:n,ready})}
// ─── Lab step 5: the saved experiments side by side; the picked one goes to the go-live ───
function pdlPickRender(k){const P=PDL_LAB[k],v=$('#'+P+'PickView');if(!v)return;const t=team(),runs=pdlRuns(t,k),M=MIN_EXPERIMENTS,pk=pdlPicked(t,k),fc=k==='forecast';
 if(runs.length<M){v.innerHTML=`<div class="callout tone-yellow edu-block"><p style="margin:0">${T(`Najpierw zapiszcie ${M} eksperymenty w kroku 4 (macie ${runs.length}).`,`First save ${M} experiments in step 4 (you have ${runs.length}).`)}</p></div>`;return}
 const dly=r=>isObj(r.ev)&&r.ev.delay!=null?r.ev.delay:Infinity,better=(a,b)=>fc?a.res.mape<b.res.mape:(cf(a.res.ev)>cf(b.res.ev)||cf(a.res.ev)===cf(b.res.ev)&&(a.res.fp<b.res.fp||a.res.fp===b.res.fp&&dly(a.res)<dly(b.res))),
  // Forecast errors are comparable within one product only: with runs of several products there is no best one overall.
  mixed=fc&&new Set(runs.map(l=>l.cfg.p)).size>1,best=mixed?null:runs.reduce((b,l)=>!b||better(l,b)?l:b,null),locked=pdlLocked(t)&&!!pk;
 v.innerHTML=card('git-compare',T('Krok 5 · Wybór wersji do wdrożenia','Step 5 · The version to deploy'),`<p style="margin-top:0">${fc?T('Porównajcie eksperymenty i wybierzcie model, który dostanie planista. Liczy się błąd na miesiącach kontrolnych, nie na treningowych. Test końcowy na ukrytych miesiącach zrobicie dopiero po wyborze. Uwaga: błędu różnych produktów nie porównujcie wprost – każdy produkt ma inną zmienność.','Compare the experiments and pick the model the planner gets. The error on the control months counts, not on the training ones. You run the final test on the hidden months only after the choice. Note: do not compare the error of different products directly – each product varies differently.'):T('Porównajcie eksperymenty i wybierzcie model, który dostanie utrzymanie ruchu. Liczą się wykryte awarie, opóźnienie alarmu i minuty fałszywych alarmów – każdy przy swoim progu.','Compare the experiments and pick the model maintenance gets. Breakdowns caught, alarm delay and false-alarm minutes count – each at its own threshold.')}</p><p class="callout tone-yellow edu-block" id="pdTuneNote" style="margin:0 0 12px">${fc?T('<b>Uczciwy wybór:</b> wersje porównujecie na 6 miesiącach kontrolnych. Ostatnich 6 miesięcy laboratorium nie pokazuje – zobaczycie je dopiero w teście końcowym, więc wynik testu nie jest dopasowany do waszego wyboru.','<b>A fair choice:</b> you compare versions on the 6 control months. The lab does not show the last 6 months – you see them only in the final test, so the test score is not fitted to your choice.'):T('<b>Uczciwy wybór:</b> wersję i próg wybieracie na minutach kontrolnych 300–599. Test końcowy liczy się na kolejnej zmianie (minuty 600–899), której nie ma w danych ani w laboratorium, więc wynik testu nie jest dopasowany do waszego wyboru.','<b>A fair choice:</b> you pick the version and threshold on the control minutes 300–599. The final test runs on the next shift (minutes 600–899), which is neither in the data nor in the lab, so the test score is not fitted to your choice.')}</p>
  <div class="rag-pick" role="radiogroup" aria-label="${esc(T('Wersja do wdrożenia','Version to deploy'))}">${runs.map((l,i)=>{const r=l.res,on=pk&&pk.id===l.id,e=r.ev||{};return`<button type="button" class="rag-pick-o${on?' is-on':''}" role="radio" aria-checked="${!!on}" data-pd-pick="${l.id}"><span class="rag-pick-h"><b>${T(`Eksperyment ${i+1}`,`Experiment ${i+1}`)}</b>${l===best?`<span class="edu-chip tone-green">${T('najlepszy wynik','best score')}</span>`:''}${on?`<span class="edu-chip tone-yellow">${T('wdrażana wersja','deployed version')}</span>`:''}${pdlTrapChip(k,r)}</span>
   <span class="rag-pick-s">${fc?`<span><b>${pct(r.mape)}</b> ${T('błędu na miesiącach kontrolnych','error on the control months')}</span><span><b>${num(r.mae)}</b> ${T('tys. szt. średnio na miesiąc','k units a month on average')}</span>${typeof r.train==='number'?`<span>${pct(r.train)} ${T('na treningowych','on the training ones')}</span>`:''}`:`<span><b>${e.caught} ${T('z','of')} ${e.total}</b> ${T('wykrytych awarii','breakdowns caught')}</span><span><b>${e.delay!=null?num(e.delay,1):'–'} min</b> ${T('opóźnienia alarmu','alarm delay')}</span><span><b>${Math.round(r.fp)}</b> ${T('min fałszywych alarmów','false-alarm min')}</span>`}</span>
   <span class="hint rag-pick-c">${esc(cfgText(l))}</span>${l.note?`<span class="rag-pick-n">${T('Wniosek','Conclusion')}: ${esc(l.note)}</span>`:''}</button>`}).join('')}</div>
  ${pk?`<div class="callout tone-green edu-block mt"><p style="margin:0">${locked?PDL_LOCK_MSG():T('Wersja wybrana. Ustawienia laboratorium są teraz takie jak w tym eksperymencie. Najpierw zaprojektujcie architekturę, potem sprawdźcie wybraną wersję we Wdrożeniu. Test końcowy uruchomicie na stronie „Wyniki i raport”.','Design the architecture first, then try the selected version in Go-live. Run the final test on the Results and report page.')}</p></div>`:''}`,{tone:'yellow'});
 if(mixed)v.querySelector('.rag-pick').insertAdjacentHTML('beforebegin',`<p class="callout tone-blue edu-block" id="pdNoBest">${T('Eksperymenty dotyczą różnych produktów, więc nie wskazujemy najlepszego wyniku. Porównujcie wersje tego samego produktu.','The experiments are about different products, so no best score is marked. Compare versions of the same product.')}</p>`);
 $$('[data-pd-pick]',v).forEach(b=>b.onclick=()=>{const l=runs.find(x=>x.id===b.dataset.pdPick);if(!l)return;const t2=team(),L2=t2.lab[P];
  if(pdlLocked(t2)&&pdlPicked(t2,k)){toast(PDL_LOCK_MSG());return}
  L2.pick=l.id;pdlApply(k,L2,l.cfg);save();announce(T('Wybrano wersję do wdrożenia.','Version to deploy picked.'));
  pdlPickRender(k);if(typeof X.labRedraw==='function')X.labRedraw();if(X.room)X.room.handle.refresh();renderProg();if(typeof renderPathBar==='function')renderPathBar()});
 icons(v)}
// ─── The wizard gate (stations done / todo) ───
function pdlGate(k){const t=team(),P=PDL_LAB[k],L=t.lab[P],n=expOf(t,k),M=MIN_EXPERIMENTS,trained=k==='forecast'?fcTrained(L):mtTrained(L),seen=s=>!!t.seen['room.'+k+'.'+s],fc=k==='forecast';
 const rd=fc?(typeof fcDataReady==='function'?fcDataReady:null):(typeof mtDataReady==='function'?mtDataReady:null),dataOk=rd?!!rd(t):seen('data')||!!t.seen['lab.'+k+'.data'];
 return{tags:{experiment:`${Math.min(n,M)}/${M}`},
  stations:{
   brief:{done:seen('brief')||n>0||trained,todo:T('Przeczytajcie zadanie: co model ma przewidzieć i jak sprawdzicie, czy działa.','Read the brief: what the model must predict and how you check that it works.')},
   data:{done:dataOk||n>0,todo:fc?T('Obejrzyjcie historię sprzedaży i sprawdźcie eksporty z dysku firmy: co trafi do modelu.','Look at the sales history and check the exports from the company drive: what goes into the model.'):T('Obejrzyjcie odczyty czujników i sprawdźcie eksporty z dysku firmy: co trafi do modelu.','Look at the sensor readings and check the exports from the company drive: what goes into the model.')},
   method:{done:trained||n>0,todo:T('Wybierzcie ustawienia modelu, naciśnijcie „Wytrenujcie model” i obejrzyjcie krzywą uczenia.','Choose the model settings, press “Train the model” and watch the learning curve.')},
   experiment:(()=>{const nl=pdlRuns(t,k).length,N=Math.max(M,nl+1);return{done:nl>=M,subs:{cur:pdlExpCur(k),go:i=>{X.pdExp[k]=i;X.pdExpBase[k]=null;pdlExpRender(k);if(X.room)X.room.handle.refresh()},items:Array.from({length:N},(_,i)=>({label:ragExpLabel(i),done:nl>i,todo:nl>i?T('Ten eksperyment jest zapisany.','This experiment is saved.'):!i?T('Wytrenujcie model na obecnych ustawieniach i zapiszcie wynik w dzienniku.','Train the model on the current settings and save the result to the log.'):i>=M?T('Dodatkowy eksperyment (nieobowiązkowy): zmieńcie jedno ustawienie, wytrenujcie model i zapiszcie wynik – albo przejdźcie dalej.','An extra experiment (optional): change one setting, train the model and save the result – or move on.'):T('Zmieńcie jedno ustawienie, wytrenujcie model ponownie i zapiszcie wynik.','Change one setting, train the model again and save the result.')}))},
    todo:!nl?T(`Eksperyment 1 z ${M}: wytrenujcie model na obecnych ustawieniach i zapiszcie wynik w dzienniku.`,`Experiment 1 of ${M}: train the model on the current settings and save the result to the log.`):T(`Eksperyment ${Math.min(nl+1,M)} z ${M}: zmieńcie jedno ustawienie, wytrenujcie model ponownie i zapiszcie wynik.`,`Experiment ${Math.min(nl+1,M)} of ${M}: change one setting, train the model again and save the result.`)}})(),
   results:{done:pdlRuns(t,k).length>=M&&!!pdlPicked(t,k),todo:fc?T('Porównajcie zapisane eksperymenty i wybierzcie model prognozy, który wdrażacie.','Compare the saved experiments and pick the forecast model you deploy.'):T('Porównajcie zapisane eksperymenty i wybierzcie model alarmów, który wdrażacie.','Compare the saved experiments and pick the alarm model you deploy.')}},
  finish:{label:T('Dalej: Architektura','Next: Architecture'),text:T('Laboratorium gotowe: eksperymenty są zapisane, a wersja do wdrożenia wybrana. Test końcowy zrobicie na wdrożonym modelu.','The lab is done: the experiments are saved and the version to deploy is picked. You run the final test on the deployed model.'),go:()=>go('arch')}}}
// ─── Station panels: the lab's own blocks moved onto the stations ───
function pdlPanes(k,pane){const P=PDL_LAB[k],M=trMeta()[k],div=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild},fc=k==='forecast';
 const intro=div(card(M.ic,T('Wasze zadanie','Your task'),`<p style="margin-top:0"><b>${M.inp} → ${M.proc} → ${M.out}</b></p><p style="margin-bottom:0">${M.how}</p>${taskExplanation('lab',k)}`,{tone:'blue'}));
 const how=div(`<div class="mt">${card('map',T('Jak pracujecie w laboratorium','How you work in the lab'),`<ol style="margin:0;padding-left:20px"><li>${fc?T('Dane: historia sprzedaży i eksporty z dysku firmy.','Data: the sales history and the exports from the company drive.'):T('Dane: odczyty czujników i eksporty z dysku firmy.','Data: the sensor readings and the exports from the company drive.')}</li><li>${T('Budowa: ustawienia modelu, trening i krzywa uczenia.','Build: model settings, training and the learning curve.')}</li><li>${T(`Eksperymenty: co najmniej ${MIN_EXPERIMENTS}, za każdym razem zmieniacie jedną rzecz.`,`Experiments: at least ${MIN_EXPERIMENTS}, changing one thing each time.`)}</li><li>${T('Wyniki: wybieracie wersję do wdrożenia.','Results: you pick the version to deploy.')}</li></ol><p class="hint" style="margin:8px 0 0">${T('Na tej ścieżce nie potrzebujecie kodu zajęć: model trenuje się w waszej przeglądarce (TensorFlow.js).','On this track you need no class code: the model trains in your browser (TensorFlow.js).')} ${fc?T(`Model uczy się na pierwszych 24 miesiącach, a wersje porównujecie na ${FC_H} miesiącach kontrolnych. Ostatnie ${FC_H} miesięcy są ukryte do testu końcowego.`,`The model learns on the first 24 months, and you compare versions on the ${FC_H} control months. The last ${FC_H} months stay hidden until the final test.`):T('Model uczy się na minutach 0–299, a wersje porównujecie na minutach kontrolnych 300–599. Kolejną zmianę (minuty 600–899) dział utrzymania ruchu trzyma osobno do testu końcowego.','The model learns on minutes 0–299, and you compare versions on the control minutes 300–599. Maintenance keeps the next shift (minutes 600–899) apart for the final test.')}</p>`,{tone:'blue'})}</div>`);
 const q=div(`<div class="mt">${trackQuote('data')}</div>`),ex=$('#labExp'),log=ex&&ex.querySelector('#labLog')?ex:null;
 return{brief:pane(intro,how),
  data:pane($('#'+P+'DataSlot'),$(fc?'#fcSecSales':'#mtSecSensors'),q),
  method:pane($('#'+P+'SecHow'),$('#'+P+'SecModel')),
  experiment:pane(div(`<div id="${P}ExpView"><div id="${P}ExpHead"></div><div id="${P}ExpDone"></div></div>`),pdlExpSplit(k,div)),
  results:pane($('#'+P+'SecPick'),$('#challengeSlot'),log)}}
// ─── Hooks called by the lab files and the data part ───
// The data part's station-2 block (fcDataSection / mtDataSection) into the lab's slot, when the data part provides it.
function pdlDataMount(k){const s=$('#'+PDL_LAB[k]+'DataSlot'),f=k==='forecast'?(typeof fcDataSection==='function'?fcDataSection:null):(typeof mtDataSection==='function'?mtDataSection:null);if(!s||typeof f!=='function')return;try{const el=f();if(el)s.replaceChildren(el)}catch(e){console.warn('dataSection',e)}}
// After a change of the data choices: the signature (and so the model) changed, redraw the lab and the gate.
function pdDataChanged(k){if(S.view!=='lab'||S.sub.lab!==k)return;if(typeof X.labRedraw==='function')X.labRedraw();renderLabSteps(k);if(X.room)X.room.handle.refresh()}
// After every lab redraw: the wizard's comparison, steps and score; the old #expDiff line is replaced by the comparison panel.
function pdlAfterDraw(k){const df=$('#expDiff');if(df&&$('#'+PDL_LAB[k]+'ExpSplit'))df.hidden=true;pdlExpSettingsRender(k)}
// After a save: the experiment on screen moves to the next one, step 5 and the gate redraw.
function pdlAfterSave(k){pdlExpCur(k);X.pdExpBase[k]=null;X.pdExp[k]=null;pdlExpRender(k);pdlPickRender(k);renderLabSteps(k);if(X.room)X.room.handle.refresh()}
function pdlPickSync(k){if(PDL_LAB[k]){pdlPickRender(k);if(X.room)X.room.handle.refresh()}}
// ─── Per-track names (the wizard registry in js/lab-core.js and the contract with the go-live part) ───
function fcGate(){return pdlGate('forecast')}
function mtGate(){return pdlGate('maint')}
function fcPanes(pane){return pdlPanes('forecast',pane)}
function mtPanes(pane){return pdlPanes('maint',pane)}
function fcExpCur(){return pdlExpCur('forecast')}
function mtExpCur(){return pdlExpCur('maint')}
function fcExpRender(){pdlExpRender('forecast')}
function mtExpRender(){pdlExpRender('maint')}
function fcExpFrom(id){pdlExpFrom('forecast',id)}
function mtExpFrom(id){pdlExpFrom('maint',id)}
function fcExpSplit(div){return pdlExpSplit('forecast',div)}
function mtExpSplit(div){return pdlExpSplit('maint',div)}
function fcExpSettingsRender(){pdlExpSettingsRender('forecast')}
function mtExpSettingsRender(){pdlExpSettingsRender('maint')}
function fcPickRender(){pdlPickRender('forecast')}
function mtPickRender(){pdlPickRender('maint')}
WIZ_GATE.forecast=()=>fcGate();WIZ_GATE.maint=()=>mtGate();
WIZ_PANES.forecast=pane=>fcPanes(pane);WIZ_PANES.maint=pane=>mtPanes(pane);
WIZ_SYNC.forecast=()=>{fcExpRender();fcPickRender()};WIZ_SYNC.maint=()=>{mtExpRender();mtPickRender()};
