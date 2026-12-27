// js/lab-core.js - Lab shell: the guided exercise in five steps, walk-in rooms loader, the final-test gate and the list of saved experiments.
// A classic script: it shares one global scope with the other js/ files; the load order is in index.html.
// ─── View: lab shell ───
// Sticky shortcuts to the parts of a long lab page; the offset keeps the target below the sticky bars.
const JUMPS=()=>[['labData',T('Dane')],['labMethod',T('Budowa')],['labProto',T('Eksperyment')],['labExp',T('Wyniki')]];
const jumpBar=()=>`<nav class="jump" id="labJump" aria-label="${T('Skróty do części strony')}"><div class="wrap">${JUMPS().map(([id,l])=>`<button type="button" class="chip" data-j="${id}">${l}</button>`).join('')}</div></nav>`;
function bindJump(){setHdrH();
 $$('#labJump button').forEach(b=>b.onclick=()=>{const el=$('#'+b.dataset.j);if(!el)return;
  const off=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h'))||0)+$('#labJump').offsetHeight+12,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:el.getBoundingClientRect().top+scrollY-off,behavior:reduce?'auto':'smooth'})})}
// ─── The five steps of every lab (the same order as the five room stations) ───
// The labels name what the team does on its track; the done-state comes only from the team's saved work.
const LAB_STEPS=k=>[['task',T('Zadanie')],['data',({vision:T('Zdjęcia puszek'),rag:T('Dokumenty firmy'),complaints:T('Zgłoszenia klientów'),forecast:T('Historia sprzedaży'),maint:T('Odczyty czujników')})[k]||T('Dane')],
 ['build',({rag:T('Budowa bazy wiedzy'),complaints:T('Polecenie i przykłady')})[k]||T('Trenowanie modelu')],['experiment',T('Eksperymenty')],
 ['result',Object.hasOwn(TEST_TRACKS,k)?T('Test końcowy'):k==='forecast'?T('Wynik na miesiącach kontrolnych'):T('Wynik na minutach kontrolnych')]];
// Built: a model run exists (complaints), the knowledge base is built on the current settings (knowledge assistant, ragBuilt) or the model is trained on the current settings (vision, forecast, machine failures); a saved experiment also counts.
function labBuilt(t,k){const L=t.lab;if(expOf(t,k)>0)return true;
 if(k==='vision')return typeof visTrained==='function'&&visTrained(L.vision);if(k==='complaints')return L.compl.runs.length>0;if(k==='rag')return typeof ragBuilt==='function'&&ragBuilt(L.rag);
 if(k==='forecast')return typeof fcTrained==='function'&&fcTrained(L.fc);if(k==='maint')return typeof mtTrained==='function'&&mtTrained(L.mt);return false}
// task: the lab is open; data: the data file, the data card or the room's data station was opened; experiment: MIN_EXPERIMENTS saved;
// result: the final-test result is in the log (tracks with a hidden test), elsewhere the experiments themselves (their check is already on unseen data).
function labStepState(k,t=team()){const n=expOf(t,k),tl=testLabOf(t,k);
 return{task:true,data:!!(t.track===k&&t.seen.data||t.seen['room.'+k+'.data']||t.seen['lab.'+k+'.data']),build:labBuilt(t,k),experiment:n>=MIN_EXPERIMENTS,result:tl?finalSaved(t,k):n>=MIN_EXPERIMENTS}}
// The step strip in the lab hero. A safe no-op when the strip is not on the page; lab files call it after a training, a run or a save.
function renderLabSteps(k=S.sub.lab){if(k==='rag')ragExpSettingsRender();if(k==='complaints'&&typeof cmExpSettingsRender==='function')cmExpSettingsRender();const el=$('#labSteps');if(!el||!LAB_KEYS.includes(k))return;const st=labStepState(k),L5=LAB_STEPS(k),cur=(L5.find(s=>!st[s[0]])||[])[0];
 el.dataset.track=k;el.dataset.done=L5.filter(s=>st[s[0]]).length;el.setAttribute('aria-label',T('Kroki ćwiczenia'));
 if(setHTML(el,L5.map(([id,l],i)=>`<li data-step="${id}" data-done="${!!st[id]}"${id===cur?' aria-current="step"':''}><span class="ls-n">${st[id]?ic('check'):i+1}</span><span class="ls-t">${l}<span class="sr-only"> ${st[id]?T('(zrobione)'):id===cur?T('(teraz)'):''}</span></span></li>`).join('')))icons(el)}
function vLab(){X.aiHook=null;const M=trMeta(),k=S.sub.lab,m=M[k],t=team(),tone=TONE[k],compact=!!(t.track&&t.track===k&&!X.showAllTracks);
 const trackNav=`<div class="tabs mt${compact?' tabs-compact':''}" id="trackTabs" role="navigation" aria-label="${T('Zadania')}">${LAB_KEYS.map(x=>`<button type="button" data-k="${x}" class="${k===x?'on':''}" ${k===x?'aria-current="true"':''}${compact&&x!==k?' hidden':''}>${ic(M[x].ic)}${M[x].title}${t.track===x?` <span class="edu-chip tone-ink">${T('wybrana')}</span>`:''}</button>`).join('')}${t.track&&t.track===k?`<button type="button" class="btn-ghost btn-sm track-toggle" id="trackTabsToggle" aria-expanded="${!compact}">${compact?T('Inne zadania (4)','Other tasks (4)'):T('Zwiń inne zadania','Hide other tasks')} ${ic(compact?'chevron-down':'chevron-up')}</button>`:t.track?`<button type="button" class="btn-ghost btn-sm track-toggle" id="backMyTrack">${ic('arrow-left')}${T(`Wróćcie do: ${M[t.track].title}`,`Back to: ${M[t.track].title}`)}</button>`:''}</div>`;
 mainEl.innerHTML=pageHead(nm('lab'),T('Zbudujcie rozwiązanie AI krok po kroku: obejrzyjcie dane, zbudujcie pierwszą wersję, przeprowadźcie co najmniej trzy eksperymenty i zapiszcie wynik.'),`${trackNav}${roomBar()}`)
 +`<section class="sec"><div class="wrap"><div class="group-hero tone-${tone} edu-block"><div><p class="edu-overline">${T('Zadanie')}</p><p class="gh-title">${m.title}</p><p>${m.inp} → ${m.proc} → ${m.out}</p><p class="mt" id="labIntro">${m.how} ${T('Idźcie po kolei przez pięć kroków: zadanie, dane, budowa, eksperymenty, wynik.')}</p><p class="row mt"><button type="button" class="btn-ghost btn-sm" id="pickTrack" aria-pressed="${t.track===k}">${ic(t.track===k?'check':'flag')}${t.track===k?T('To zadanie naszego zespołu'):T('Wybierzcie jako zadanie zespołu')}</button></p></div><div id="heroProg"></div></div><ol id="labSteps" class="lab-steps mt"></ol></div></section>`
 +jumpBar()+`<section class="sec" id="labData"><h2 class="sr-only">${T('Dane i budowa rozwiązania')}</h2><div class="wrap"><div class="grid2">${card('database',T('Krok 2 · Dane'),`<p>${T('Plik')}: <code>${m.data}</code></p><p>${T('Zanim cokolwiek zbudujecie, obejrzyjcie dane: co w nich jest, ile ich jest i czego brakuje.')}</p><p><button type="button" class="linkbtn" id="tod">${T('Zobaczcie kartę danych')}</button></p>`,{tone})}<div id="labMethod">${card('list-checks',T('Budowa: jak powstaje to rozwiązanie'),`<div class="grid3"><div><span class="edu-overline">${T('Wejście')}</span><p>${m.inp}</p></div><div><span class="edu-overline">${T('Przetwarzanie')}</span><p>${m.proc}</p></div><div><span class="edu-overline">${T('Wyjście')}</span><p>${m.out}</p></div></div><ol class="lab-build" id="labBuild">${m.build.map(x=>`<li>${glx(x)}</li>`).join('')}</ol>`,{tone})}</div></div>${k==='maint'?`<div class="mt">${personaQuote('anna','maint')}</div>`:''}</div></section>`
 +`<section class="sec" id="labProto"><div class="wrap"><div class="sec-head">${badge(m.ic,tone,1)}<h2>${T('Budowa i eksperymenty')}</h2></div><div id="aiSlot"></div><div id="proto"></div><div id="challengeSlot"></div></div></section>`
 +`<section class="sec" id="labExp"><div class="wrap">${Object.hasOwn(TEST_TRACKS,k)?goalLine(k):''}<div id="labFinal" class="callout tone-green edu-block mt" aria-live="polite" hidden></div><div class="mt">${card('notebook-pen',T('Zapisane eksperymenty'),`<p class="hint" style="margin-top:0">${T('Każdy zapisany eksperyment tego zadania, od najnowszego: co ustawiliście i jaki był wynik.')}</p><div id="labLog"></div>`,{tone})}</div></div></section>`;
 renderHeroProg(k);bindJump();
 $$('#trackTabs button[data-k]').forEach(b=>b.onclick=()=>{go('lab',b.dataset.k);const t=$(`#trackTabs button[data-k="${b.dataset.k}"]`);if(t&&S.view==='lab')t.focus()});
 const tt=$('#trackTabsToggle');if(tt)tt.onclick=()=>{X.showAllTracks=!X.showAllTracks;const c=!X.showAllTracks;$('#trackTabs').classList.toggle('tabs-compact',c);$$('#trackTabs button[data-k]').forEach(b=>{b.hidden=c&&b.dataset.k!==k});tt.setAttribute('aria-expanded',String(!c));tt.innerHTML=(c?T('Inne zadania (4)','Other tasks (4)'):T('Zwiń inne zadania','Hide other tasks'))+' '+ic(c?'chevron-down':'chevron-up');icons(tt);if(X.room)roomHost.style.setProperty('--room-head',Math.ceil(mainEl.getBoundingClientRect().height)+2+'px')};
 const bm=$('#backMyTrack');if(bm)bm.onclick=()=>{X.showAllTracks=false;go('lab',team().track)};
 $('#pickTrack').onclick=()=>guardRun(()=>{const tt=team();setTrack(tt,tt.track===k?null:k);save();render();const b=$('#pickTrack');if(b)b.focus()});
 $('#tod').onclick=()=>{if(!S.example&&!team().seen['lab.'+k+'.data']){team().seen['lab.'+k+'.data']=true;save();renderLabSteps(k)}if(X.room)return X.room.handle.open('data');openDataCardModal(k)};
 X.labRedraw=null;({vision:labVision,rag:labRag,complaints:labCompl,forecast:labFc,maint:labMaint})[k]();
 renderLabSteps(k);renderLabLog(k);syncRevealGate();roomSync(k)}
// ─── Knowledge-assistant wizard in the room ───
// Stations and what each asks for: Zadanie (connect with the class code), Dane (choose the documents), Budowa (fragments and
// the knowledge base), Eksperyment (run on the practice set and save, MIN_EXPERIMENTS times), Wyniki (the final test, saved).
// A station is done when its work is in the team's state; the engine opens stations only up to the first one not done.
function ragGate(){const t=team(),L=t.lab.rag,n=expOf(t,'rag'),M=MIN_EXPERIMENTS,built=typeof ragBuilt==='function'&&ragBuilt(L);
 return{tags:{experiment:`${Math.min(n,M)}/${M}`},
  stations:{
   brief:{done:AIS.state==='ready'||n>0||built,todo:T('Wpiszcie kod zajęć od prowadzącego i naciśnijcie „Połącz”. Nie macie kodu? Naciśnijcie „Przejdźcie dalej bez kodu”.','Enter the class code from the trainer and press “Connect”. No code? Press “Carry on without a code”.')},
   data:{done:(L.docs||[]).length>0||n>0,todo:T('Otwórzcie pliki („czytajcie”) i dodajcie do bazy tylko te, które obowiązują.','Open the files (“read”) and add to the base only those in force.')},
   method:{done:built||n>0,todo:T('Ustawcie wielkość fragmentów i naciśnijcie „Zbudujcie bazę wiedzy”.','Set the fragment size and press “Build the knowledge base”.')},
   experiment:(()=>{const nl=ragLabRuns(t).length,N=Math.max(M,nl+1);return{done:nl>=M,subs:{cur:ragExpCur(),go:i=>{X.ragExp=i;X.ragExpBase=null;ragExpRender();if(X.room)X.room.handle.refresh()},items:Array.from({length:N},(_,i)=>({label:ragExpLabel(i),done:nl>i,todo:nl>i?T('Ten eksperyment jest zapisany.','This experiment is saved.'):!i?T(`Uruchomcie model na ${RQ_DEV.length} pytaniach i zapiszcie wynik w dzienniku.`,`Run the model on the ${RQ_DEV.length} questions and save the result to the log.`):i>=M?T('Dodatkowy eksperyment (nieobowiązkowy): zmieńcie jedno ustawienie, uruchomcie model i zapiszcie wynik – albo przejdźcie dalej.','An extra experiment (optional): change one setting, run the model and save the result – or move on.'):T('Zmieńcie jedno ustawienie, uruchomcie model ponownie i zapiszcie wynik.','Change one setting, run the model again and save the result.')}))},todo:!nl?T(`Eksperyment 1 z ${M}: uruchomcie model na ${RQ_DEV.length} pytaniach i zapiszcie wynik w dzienniku.`,`Experiment 1 of ${M}: run the model on the ${RQ_DEV.length} questions and save the result to the log.`):T(`Eksperyment ${Math.min(nl+1,M)} z ${M}: zmieńcie jedno ustawienie, uruchomcie model ponownie i zapiszcie wynik.`,`Experiment ${Math.min(nl+1,M)} of ${M}: change one setting, run the model again and save the result.`)}})(),
   results:{done:n>=M&&ragPickOk(t),todo:T('Porównajcie zapisane eksperymenty i wybierzcie wersję asystenta, którą wdrażacie.','Compare the saved experiments and pick the assistant version you deploy.')}},
  finish:{label:T('Dalej: Architektura','Next: Architecture'),text:T('Laboratorium gotowe: eksperymenty są zapisane, a wersja do wdrożenia wybrana. Test końcowy zrobicie na wdrożonym asystencie.','The lab is done: the experiments are saved and the version to deploy is picked. You run the final test on the deployed assistant.'),go:()=>go('arch')}}}
// Experiments one at a time (the experiment station's sub-steps). X.ragExp is the experiment on screen, 0-based; it never runs
// ahead of the saved ones. A saved experiment shows its record; the current one shows what to change, the run and the save.
// Experiments 1–3 are required, any after them are extra; the open one is always the next after the saved ones.
const ragExpLabel=i=>i<MIN_EXPERIMENTS?T(`Eksperyment ${i+1} z ${MIN_EXPERIMENTS}`,`Experiment ${i+1} of ${MIN_EXPERIMENTS}`):T(`Eksperyment ${i+1} (dodatkowy)`,`Experiment ${i+1} (extra)`);
function ragExpCur(){const n=ragLabRuns(team()).length;if(X.ragExpTeam!==S.team){X.ragExp=null;X.ragExpBase=null;X.ragExpTeam=S.team}if(X.ragExp==null||X.ragExp>n)X.ragExp=Math.min(n,Math.max(MIN_EXPERIMENTS-1,n));return X.ragExp}
// "Run again with other settings" from a saved experiment: its settings back into the lab, then the open experiment,
// compared with that one (X.ragExpBase) instead of the last saved.
function ragExpFrom(id){const t=team(),l=ragLabRuns(t).find(x=>x.id===id),L=t.lab.rag;if(!l)return;
 if(L.revealed){toast(T('Test końcowy wdrożonej wersji jest już zrobiony – ustawień nie można zmienić.','The final test of the deployed version is done – the settings can no longer change.'));return}
 const drop=ragApplyPick(L,l.cfg);save();if(drop.length)toast(RAG_PICK_DROP(drop));X.ragExp=ragLabRuns(t).length;X.ragExpBase=id;if(typeof X.labRedraw==='function')X.labRedraw();ragExpRender();if(X.room)X.room.handle.refresh();
 announce(T('Ustawienia eksperymentu wróciły do laboratorium. Zmieńcie jedną rzecz i uruchomcie model.','The experiment’s settings are back in the lab. Change one thing and run the model.'));
 const r=$('#ragExpDiff');if(r)r.scrollIntoView({block:'center',behavior:'smooth'})}
function ragExpRender(){const v=$('#ragExpView');if(!v)return;const t=team(),runs=ragLabRuns(t),n=runs.length,M=MIN_EXPERIMENTS,i=ragExpCur(),rec=i<n?runs[i]:null,base=X.ragExpBase&&runs.find(x=>x.id===X.ragExpBase),prev=base||(i>0?runs[i-1]:null);
 const live=!rec,head=$('#ragExpHead',v),done=$('#ragExpDone',v),go=st=>{if(X.room)X.room.handle.open(st)};
 head.innerHTML=`<div class="callout tone-${live?'yellow':'green'} edu-block"><p style="margin:0"><b>${ragExpLabel(i)}</b> – ${live?(i?(base?T(`zmieńcie jedną rzecz w porównaniu z eksperymentem ${runs.indexOf(base)+1}, uruchomcie model i zapiszcie wynik.`,`change one thing compared with experiment ${runs.indexOf(base)+1}, run the model and save the result.`):i>=M?T('dodatkowy, nieobowiązkowy: zmieńcie jedną rzecz, uruchomcie model i zapiszcie wynik – albo przejdźcie dalej.','extra, optional: change one thing, run the model and save the result – or move on.'):T('zmieńcie jedną rzecz w porównaniu z poprzednim eksperymentem, uruchomcie model i zapiszcie wynik.','change one thing compared with the previous experiment, run the model and save the result.')):T('uruchomcie model na obecnych ustawieniach i zapiszcie wynik. To wasz punkt odniesienia.','run the model on the current settings and save the result. This is your reference point.')):T('zapisany.','saved.')}</p>${live&&prev?`<p style="margin:8px 0 0">${base?T(`Punkt wyjścia: eksperyment ${runs.indexOf(base)+1}`,`Starting point: experiment ${runs.indexOf(base)+1}`):T('Poprzedni eksperyment','Previous experiment')}: ${esc(logText(prev))}</p>`:''}</div>`;
 done.innerHTML=rec?`<div class="card mt"><div class="card-body"><p style="margin-top:0"><b>${rec.res.ok}/${rec.res.n}</b> ${T('poprawnych odpowiedzi','correct answers')} · ${esc(logText(rec))}</p>${rec.note?`<p><b>${T('Wniosek','Conclusion')}:</b> ${esc(rec.note)}</p>`:''}<p class="row" style="margin-bottom:0;gap:8px"><button type="button" class="btn-ghost btn-sm" data-exp-from="${rec.id}">${ic('rotate-ccw')}${T('Uruchomcie ponownie z innymi ustawieniami','Run again with other settings')}</button><span class="hint" style="margin:0">${T('Ustawienia tego eksperymentu wrócą do laboratorium jako punkt wyjścia nowego.','This experiment’s settings come back to the lab as the starting point of a new one.')}</span></p></div></div>`:'';
 $$('[data-exp-from]',done).forEach(b=>b.onclick=()=>ragExpFrom(b.dataset.expFrom));icons(done);
 {const e=$('#ragExpSplit');if(e)e.hidden=!live}ragExpSettingsRender();
 $$('[data-exp-go]',head).forEach(b=>b.onclick=()=>{const to=b.dataset.expGo;if(to==='ask'){const a=$('#ragSecAsk');if(a)a.scrollIntoView({block:'start',behavior:'smooth'})}else go(to)})}
// The experiment station as two columns. Left: what this experiment changes (the answer settings moved here from the
// chat card, the base settings with links to stations 2 and 3, a live comparison with the previous experiment, the ideas)
// and the run-and-save steps (the run button, then the save bar). Right: the results of the run and the single-question
// chat. The lab's own nodes are moved, never cloned, so their ids and handlers stay.
function ragExpSplit(div){const rk=$('#rk'),sl=rk&&rk.closest('.grid2'),ins=$('#ragInsBox'),ideas=$('#ragIdeas'),run=$('#ragSecRun'),out=$('#ragModelOut'),ask=$('#ragSecAsk');
 const w=div(`<div class="exp-split" id="ragExpSplit"><aside class="exp-left"><div class="card exp-set"><div class="card-head"><span class="tile-h">${badge('sliders-horizontal','yellow')}<h3>${T('1. Co zmieniacie','1. What you change')}</h3></span></div><div class="card-body"><div id="ragExpDiff" aria-live="polite"></div><p class="bm-lbl">${T('Ustawienia odpowiedzi','Answer settings')}</p><div id="ragExpAns"></div><p class="bm-lbl">${T('Ustawienia bazy wiedzy','Knowledge-base settings')}</p><div id="ragExpBase"></div><div id="ragExpIdeas"></div></div></div>
  <div class="card exp-go mt"><div class="card-head"><span class="tile-h">${badge('play','green')}<h3>${T('2. Uruchomcie i zapiszcie','2. Run and save')}</h3></span></div><div class="card-body"><ol class="exp-steps" id="ragExpSteps"></ol><div id="ragExpRun"></div></div></div></aside>
  <section class="exp-right"><div class="card"><div class="card-head"><span class="tile-h">${badge('list-checks','blue')}<h3>${T('Wyniki na zestawie ćwiczeniowym','Results on the practice set')}</h3></span></div><div class="card-body"><p class="hint" id="ragExpOutHint" style="margin-top:0"></p><div id="ragExpOut"></div></div></div><div id="ragExpAsk" class="mt"></div></section></div>`);
 if(sl)$('#ragExpAns',w).append(sl);if(ins)$('#ragExpAns',w).append(ins);if(ideas)$('#ragExpIdeas',w).append(ideas);
 // The run card keeps its button, progress and save bar; only the long results table goes right.
 if(run){const body=run.querySelector('.card-body')||run,intro=body.querySelector(':scope > p');if(intro)intro.remove();$('#ragExpRun',w).append(...body.childNodes)}
 // The note: a two-line field here, so the whole hint and a full sentence stay visible (same id and attributes).
 {const i=$('#expNote',w);if(i&&i.tagName==='INPUT'){const ta=document.createElement('textarea');for(const at of i.attributes)if(at.name!=='type')ta.setAttribute(at.name,at.value);ta.rows=2;ta.value=i.value;ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault()}});i.replaceWith(ta)}}
 if(out)$('#ragExpOut',w).append(out);if(ask)$('#ragExpAsk',w).append(ask);
 // Any change of a setting or the note redraws the comparison and the steps.
 w.addEventListener('input',()=>ragExpSettingsRender());w.addEventListener('change',()=>ragExpSettingsRender());
 return w}
// The settings of the lab now, in the shape of a saved experiment's cfg.
const ragCfgNow=L=>({docs:ragDocIds(L),size:L.size,overlap:L.overlap,k:L.k,min:L.min,ins:typeof L.ins==='string'&&L.ins.trim()&&L.ins.trim()!==RAG_INS()?L.ins.trim():null,model:aiModel().id,lang:S.lang});
// What differs from the previous experiment, as plain lines; base = the change needs a new knowledge base.
function ragCfgDiff(a,b){const out=[];if(!a||!b)return out;const ad=a.docs||[],bd=b.docs||[],add=bd.filter(x=>!ad.includes(x)),rem=ad.filter(x=>!bd.includes(x));
 if(add.length||rem.length)out.push({base:true,t:T('dokumenty w bazie','documents in the base')+': '+[...rem.map(x=>'− '+DOC_NAME(x)),...add.map(x=>'+ '+DOC_NAME(x))].join(', ')});
 if(a.size!==b.size)out.push({base:true,t:T(`wielkość fragmentu ${a.size} → ${b.size} słów`,`fragment size ${a.size} → ${b.size} words`)});
 if(a.overlap!==b.overlap)out.push({base:true,t:T(`zakładka ${a.overlap} → ${b.overlap} słów`,`overlap ${a.overlap} → ${b.overlap} words`)});
 if(a.k!==b.k)out.push({t:T(`liczba fragmentów k ${a.k} → ${b.k}`,`number of fragments k ${a.k} → ${b.k}`)});
 if(Math.abs((a.min||0)-(b.min||0))>1e-9)out.push({t:T(`próg podobieństwa ${num(a.min,2)} → ${num(b.min,2)}`,`similarity threshold ${num(a.min,2)} → ${num(b.min,2)}`)});
 if((a.ins||null)!==(b.ins||null))out.push({t:T('polecenie dla modelu','the model instruction')});
 // Experiments saved by older versions may have no model or language on record: no claim about them.
 if(a.model&&b.model&&a.model!==b.model)out.push({t:T(`model językowy ${aiModelName(a.model)} → ${aiModelName(b.model)}`,`language model ${aiModelName(a.model)} → ${aiModelName(b.model)}`)});
 if(a.lang&&b.lang&&a.lang!==b.lang)out.push({base:true,t:T(`język dokumentów i pytań ${a.lang.toUpperCase()} → ${b.lang.toUpperCase()}`,`language of the documents and questions ${a.lang.toUpperCase()} → ${b.lang.toUpperCase()}`)});
 return out}
function ragExpSettingsRender(){const d=$('#ragExpDiff');if(!d)return;const t=team(),L=t.lab.rag,runs=ragLabRuns(t),i=ragExpCur(),base=X.ragExpBase&&runs.find(x=>x.id===X.ragExpBase),prev=base||(i>0?runs[i-1]:null),pn=prev?runs.indexOf(prev)+1:0,cur=ragCfgNow(L),ch=prev?ragCfgDiff(prev.cfg,cur):[],ready=typeof ragReady==='function'&&ragReady(L),go=st=>{if(X.room)X.room.handle.open(st)};
 // 1. The comparison with the previous experiment: none yet, one change (good), more than one (no way to tell what helped).
 const n=ch.length,list=n?`<ul class="exp-chg">${ch.map(c=>`<li>${esc(c.t)}${c.base?` <span class="edu-chip tone-stone">${T('wymaga nowej bazy','needs a new base')}</span>`:''}</li>`).join('')}</ul>`:'';
 d.innerHTML=!prev?`<div class="callout edu-block tone-blue"><p style="margin:0">${T('Pierwszy eksperyment to punkt odniesienia: nic nie zmieniajcie, tylko uruchomcie model na obecnych ustawieniach i zapiszcie wynik.','The first experiment is your reference point: change nothing, just run the model on the current settings and save the result.')}</p></div>`
  :n===0?`<div class="callout edu-block tone-yellow"><p style="margin:0"><b>${T('Nic jeszcze nie zmieniliście.','You have not changed anything yet.')}</b> ${T('Zmieńcie jedną rzecz w porównaniu z eksperymentem','Change one thing compared with experiment')} ${pn}: ${T('suwak lub polecenie poniżej, dokumenty (stacja 2) albo fragmenty (stacja 3).','a slider or the instruction below, the documents (station 2) or the fragments (station 3).')}</p></div>`
  :n===1?`<div class="callout edu-block tone-green"><p style="margin:0"><b>${T('Zmieniacie jedną rzecz – dobrze.','You change one thing – good.')}</b> ${T('Względem eksperymentu','Compared with experiment')} ${pn}:</p>${list}</div>`
  :`<div class="callout edu-block tone-red"><p style="margin:0"><b>${T(`Zmieniliście ${n} rzeczy naraz.`,`You changed ${n} things at once.`)}</b> ${T('Nie będzie wiadomo, która z nich zmieniła wynik. Zostawcie jedną, resztę cofnijcie:','You will not know which one changed the result. Keep one and undo the rest:')}</p>${list}</div>`;
 // 2. Base settings: a summary, where to change them, and whether the base matches them.
 const b=$('#ragExpBase');if(b){b.innerHTML=`<p style="margin:0">${T(`Dokumentów w bazie: <b>${cur.docs.length}</b> · fragment ok. <b>${L.size}</b> słów · zakładka <b>${L.overlap}</b> słów`,`Documents in the base: <b>${cur.docs.length}</b> · fragments of about <b>${L.size}</b> words · overlap <b>${L.overlap}</b> words`)}</p><p class="row" style="margin:8px 0 0;gap:8px"><button type="button" class="btn-ghost btn-sm" data-exp-to="data">${ic('folder-open')}${T('Zmieńcie dokumenty (stacja 2)','Change the documents (station 2)')}</button><button type="button" class="btn-ghost btn-sm" data-exp-to="method">${ic('scissors')}${T('Zmieńcie fragmenty (stacja 3)','Change the fragments (station 3)')}</button></p><p class="hint" style="margin:6px 0 0">${ready?T('Baza jest zbudowana na tych ustawieniach.','The base is built on these settings.'):T('Po zmianie dokumentów albo fragmentów bazę trzeba zbudować ponownie (stacja 3).','After changing the documents or the fragments the base must be built again (station 3).')}</p>`;
  $$('[data-exp-to]',b).forEach(x=>x.onclick=()=>go(x.dataset.expTo));icons(b)}
 // 3. The steps, each ticked from the real state, the first open one marked.
 const m=L.mrun,ran=!!(m&&m.set==='dev'&&typeof ragSig==='function'&&m.sig===ragSig(L,'dev')),note=(($('#expNote')||{}).value||'').trim(),needNote=typeof noteRequired==='function'&&noteRequired('rag');
 const steps=[[!prev||n===1,prev?T('Zmieńcie jedną rzecz (panel obok).','Change one thing (panel beside).'):T('Pierwszy eksperyment: bez zmian.','First experiment: no changes.'),null],
  [ready,T('Baza wiedzy aktualna','Knowledge base up to date')+(ready?'':' – '+T('zbudujcie ją w stacji 3','build it in station 3')),ready?null:['method',T('Stacja 3','Station 3')]],
  [ran,T(`Uruchomcie model na ${RQ_DEV.length} pytaniach (przycisk niżej).`,`Run the model on the ${RQ_DEV.length} questions (button below).`),null],
  [false,T('Wpiszcie wniosek i zapiszcie wynik w dzienniku.','Write the conclusion and save the result to the log.')+(needNote&&!note?'':''),null]];
 const first=steps.findIndex(x=>!x[0]),st=$('#ragExpSteps');
 if(st){st.innerHTML=steps.map((x,j)=>`<li class="${x[0]?'is-done':j===first?'is-now':''}"><span class="exp-st-mark">${x[0]?'✓':j+1}</span><span>${esc(x[1])}${x[2]?` <button type="button" class="linkbtn" data-exp-to="${x[2][0]}">${esc(x[2][1])}</button>`:''}</span></li>`).join('');$$('[data-exp-to]',st).forEach(x=>x.onclick=()=>go(x.dataset.expTo))}
 const oh=$('#ragExpOutHint');if(oh)oh.textContent=ran?T('Wynik dla obecnych ustawień. Zacznijcie od błędnych odpowiedzi – podpowiedzą, co zmienić w następnym eksperymencie.','The result for the current settings. Start with the wrong answers – they suggest what to change in the next experiment.'):m&&m.set==='dev'?T('To wynik dla wcześniejszych ustawień. Po zmianie uruchomcie model ponownie.','This result is for earlier settings. After a change, run the model again.'):T('Uruchomcie model (panel „2. Uruchomcie i zapiszcie” wyżej) – tutaj pojawi się każda odpowiedź asystenta z oceną.','Run the model (panel “2. Run and save” above) – every answer of the assistant appears here with its verdict.');
 // The score beside the run button: this run (when it matches the settings) and the experiment it is compared with.
 const rb=$('#ragRun'),sc=$('#ragRunScore')||(rb?(()=>{const e=document.createElement('span');e.id='ragRunScore';e.className='rag-run-score';e.setAttribute('aria-live','polite');rb.insertAdjacentElement('afterend',e);return e})():null);
 if(sc){const r=m&&m.set==='dev'&&m.res?m.res:null;sc.innerHTML=(r?`<b class="${ran?'':'is-old'}">${r.ok}/${r.n}</b> ${T('poprawnych','correct')}${ran?'':` <span class="hint">(${T('wcześniejsze ustawienia','earlier settings')})</span>`}`:`<span class="hint">${T('jeszcze nie uruchomiono','not run yet')}</span>`)+(prev?` <span class="hint">· ${T(`eksp. ${pn}`,`exp. ${pn}`)}: ${prev.res.ok}/${prev.res.n}</span>`:'')}
 const sp=$('#ragExpSplit');if(sp)Object.assign(sp.dataset,{changes:n,ran,ready})}
// Lab step 5: the saved experiments side by side; the team picks the one that goes live. Picking copies its settings back
// to the lab (documents, fragments, k, threshold, instruction), so the go-live view builds exactly that assistant.
// The picked experiment's settings back into the lab (the go-live also uses it to undo changes made after the pick).
// Only files from folders the team still has marked in Dane come back; the ones left out are returned so the caller can say so.
function ragApplyPick(L,c){if(!isObj(c))return[];let drop=[];if(Array.isArray(c.docs)){const any=(team().dataFolders||[]).length>0;drop=any?c.docs.filter(id=>!ragDocVisible(id)):[];L.docs=c.docs.filter(id=>!drop.includes(id))}['size','overlap','k','min'].forEach(x=>{if(typeof c[x]==='number')L[x]=c[x]});L.ins=c.ins||null;const mk=Object.keys(AI_MODELS).find(k=>AI_MODELS[k].id===c.model);if(mk)S.ai.model=mk;return drop}
const RAG_PICK_DROP=drop=>T(`Pliki z folderów, których nie zaznaczyliście w części Dane, nie wróciły do bazy: ${drop.join(', ')}. Zaznaczcie te foldery w Danych albo wybierzcie inną wersję.`,`Files from folders you did not mark in Data did not come back to the base: ${drop.join(', ')}. Mark those folders in Data or pick another version.`);
function ragPickRender(){const v=$('#ragPickView');if(!v)return;const t=team(),L=t.lab.rag,runs=ragLabRuns(t),M=MIN_EXPERIMENTS,pk=ragPickedRun(t),
  // The badge goes only to a version that refused every out-of-scope question: one that makes things up is never "best".
  best=runs.filter(l=>l.res.ref===l.res.nOos).reduce((b,l)=>!b||(l.res.ok/(l.res.n||1))>(b.res.ok/(b.res.n||1))?l:b,null);
 if(runs.length<M){v.innerHTML=`<div class="callout tone-yellow edu-block"><p style="margin:0">${T(`Najpierw zapiszcie ${M} eksperymenty w kroku 4 (macie ${runs.length}).`,`First save ${M} experiments in step 4 (you have ${runs.length}).`)}</p></div>`;return}
 const rate=l=>l.res&&l.res.n?l.res.ok/l.res.n:0;
 v.innerHTML=card('git-compare',T('Krok 5 · Wybór wersji do wdrożenia','Step 5 · The version to deploy'),`<p style="margin-top:0">${T('Porównajcie eksperymenty i wybierzcie ten, który trafi do pracowników. Liczy się nie tylko liczba poprawnych odpowiedzi: ważne są też poprawne odmowy (asystent nie zmyśla) i trafne źródła. Test końcowy zrobicie dopiero na wdrożonym asystencie.','Compare the experiments and pick the one that goes to the staff. Not only correct answers count: correct refusals (the assistant does not make things up) and right sources matter too. You run the final test on the deployed assistant.')}</p>
  <div class="rag-pick" role="radiogroup" aria-label="${esc(T('Wersja do wdrożenia','Version to deploy'))}">${runs.map((l,i)=>{const r=l.res,on=pk&&pk.id===l.id;return`<button type="button" class="rag-pick-o${on?' is-on':''}" role="radio" aria-checked="${!!on}" data-pick="${l.id}"><span class="rag-pick-h"><b>${T(`Eksperyment ${i+1}`,`Experiment ${i+1}`)}</b>${l===best?`<span class="edu-chip tone-green">${T('najwięcej poprawnych przy pełnych odmowach','most correct with every refusal right')}</span>`:''}${on?`<span class="edu-chip tone-yellow">${T('wdrażana wersja','deployed version')}</span>`:''}${r.test?`<span class="edu-chip tone-stone">${T('liczone na pytaniach testu końcowego','scored on the final-test questions')}</span>`:''}</span>
   <span class="rag-pick-s"><span><b>${r.ok}/${r.n}</b> ${T('poprawnych odpowiedzi','correct answers')} (${pct(rate(l))})</span><span><b>${r.ref}/${r.nOos}</b> ${T('poprawnych odmów','correct refusals')}</span><span><b>${pct(r.prec||0)}</b> ${T('trafnych źródeł','right sources')}</span></span>
   <span class="hint rag-pick-c">${esc(cfgText(l))}</span>${l.note?`<span class="rag-pick-n">${T('Wniosek','Conclusion')}: ${esc(l.note)}</span>`:''}</button>`}).join('')}</div>
  ${pk?`<div class="callout tone-green edu-block mt"><p style="margin:0">${T('Wersja wybrana. Ustawienia laboratorium są teraz takie jak w tym eksperymencie. Następny krok: Architektura, a potem Wdrożenie, gdzie przetestujecie asystenta w czacie i zrobicie test końcowy.','Version picked. The lab settings now match this experiment. Next: Architecture, then Go-live, where you try the assistant in the chat and run the final test.')}</p></div>`:''}`,{tone:'yellow'});
 if(!best)v.querySelector('.rag-pick').insertAdjacentHTML('beforebegin',`<p class="callout tone-yellow edu-block" id="ragNoBest">${T('Żadna wersja nie odmówiła przy wszystkich pytaniach spoza dokumentów. Zanim wybierzecie, sprawdźcie, ile zmyślonych odpowiedzi dostaliby pracownicy.','No version refused every question the documents do not cover. Before you pick, check how many made-up answers the staff would get.')}</p>`);
 $$('[data-pick]',v).forEach(b=>b.onclick=()=>{const l=runs.find(x=>x.id===b.dataset.pick);if(!l)return;const c=l.cfg||{},L2=team().lab.rag;
  // The final test now runs on the deployed assistant. A test revealed in the lab by an earlier version of the app no longer
  // locks the choice (the reveal stays counted in testViews); only a final test already run at the go-live does.
  const D=team().deploy;if(D&&(D.done||(D.rows||[]).length)){toast(T('Test końcowy wdrożonej wersji jest już zrobiony – wersji nie można zmienić.','The final test of the deployed version is done – the version can no longer change.'));return}
  if(L2.revealed)L2.revealed=false;
  L2.pick=l.id;const drop=ragApplyPick(L2,c);save();if(drop.length)toast(RAG_PICK_DROP(drop));
  announce(T('Wybrano wersję do wdrożenia.','Version to deploy picked.'));ragPickRender();icons(v);if(X.room)X.room.handle.refresh();renderProg();if(typeof renderPathBar==='function')renderPathBar()});
 icons(v)}
// The station panels: a short brief with the class code, then the lab's blocks, each on its station; extras stay folded.
function ragPanes(pane){const M=trMeta().rag,div=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
 const intro=div(card(M.ic,T('Wasze zadanie','Your task'),`<p style="margin-top:0"><b>${M.inp} → ${M.proc} → ${M.out}</b></p><p style="margin-bottom:0">${M.how}</p>`,{tone:'blue'}));
 const q=div(`<div class="mt">${trackQuote('data')}</div>`),ex=$('#labExp');
 const log=ex&&ex.querySelector('#labLog')?ex:null;
 return{brief:pane(intro,div('<div class="mt"></div>'),$('#aiSlot')),
  data:pane($('#ragSecDocs'),q),
  method:pane($('#ragSecChunks'),$('#ragSecBuild'),$('#ragSecMap')),
  experiment:pane(div('<div id="ragExpView"><div id="ragExpHead"></div><div id="ragExpDone"></div></div>'),ragExpSplit(div)),
  results:pane(div('<div id="ragPickView"></div>'),$('#challengeSlot'),log)}}
// ─── Lab: walk-in rooms (rooms/*.js) ───
// Room mode moves the lab sections just drawn into the five station panels of the track's room (never cloned, so ids,
// handlers and typed text stay). #roomHost sits outside #main: re-renders keep the canvas and only swap the panels.
// ?rooms=0 forces the page view (old test suites); S.rooms is the participant's choice; no WebGL2 -> page view with a notice.
const ROOMS_OFF=new URLSearchParams(location.search).get('rooms')==='0',roomHost=$('#roomHost');
// The 3D stack (three.js, the engine and the one room script of the track) is fetched when a lab first needs it, not with the page:
// a team that stays on the pages never downloads it. Until it arrives the lab shows as a page, then render() swaps in the room.
const roomJs={},roomReady={},roomBusy={};
const roomSrc=u=>roomJs[u]||(roomJs[u]=new Promise((ok,no)=>{const e=document.createElement('script');e.src=u+assetV();e.onload=ok;e.onerror=()=>no(new Error(u));document.head.appendChild(e)}));
const roomLoad=k=>roomSrc('vendor/three/three.global.js').then(()=>roomSrc('rooms/engine.js')).then(()=>roomSrc('rooms/room-'+k+'.js'));
function roomFetch(k){if(roomBusy[k])return;roomBusy[k]=true;roomLoad(k).then(()=>{roomReady[k]=true},()=>{X.roomFail=true}).then(()=>{roomBusy[k]=false;if(S.view==='lab'&&S.sub.lab===k)render()})}
let glMemo;const glOk=()=>{if(glMemo===undefined)try{const g=document.createElement('canvas').getContext('webgl2');glMemo=!!g;const l=g&&g.getExtension('WEBGL_lose_context');if(l)l.loseContext()}catch(e){glMemo=false}return glMemo};
const roomCan=()=>!X.roomFail&&(window.Rooms?Rooms.supported():glOk()),roomWant=()=>!ROOMS_OFF&&S.rooms!==false&&roomCan(),roomOk=(k=S.sub.lab)=>roomWant()&&!!window.Rooms&&!!roomReady[k];
const ROOM_LOST=()=>T('Pokój 3D przestał działać, dlatego zadanie jest teraz w widoku 2D. Wasza praca została zachowana. Pokój wróci po odświeżeniu strony.','The 3D room stopped working, so the task is now in the 2D view. Your work is kept. The room comes back after you reload the page.');
const roomBar=()=>ROOMS_OFF?'':S.rooms===false?(roomCan()?`<p class="mt" style="margin-bottom:0"><button type="button" class="btn-ghost btn-sm" id="roomOn">${ic('box')}${T('Wejdźcie do pokoju 3D')}</button></p>`:''):roomCan()?'':`<p class="hint mt" id="roomNote" style="margin-bottom:0">${X.roomFail==='lost'?ROOM_LOST():T('Ta przeglądarka nie pokaże pokoju 3D (brak WebGL2), dlatego zadanie jest w zwykłym widoku strony.')}</p>`;
const ROOM_TITLES=()=>({brief:{pl:'Zadanie',en:'Brief'},data:{pl:'Dane',en:'Data'},method:{pl:'Budowa',en:'Build'},experiment:{pl:'Eksperyment',en:'Experiment'},results:{pl:'Wyniki',en:'Results'}});
// What the room shows of the real data: can photos (data: URLs only, safe on file://), document codes, categories,
// products and one product's monthly sales (only the months the lab shows: the last 6 stay for the final test), and a vibration window around the first sensor event.
function roomData(k){const i=langIx();if(k==='vision'){visInit();return{vision:{photos:VIS.train.filter(x=>!x.trap).slice(0,6).map(x=>x.url).filter(u=>/^data:/.test(u)),brand:'Rybex'}}}
 // The binder cabinet is labelled "current issues": only the procedures in force stand in it (never ARCH-/OLD-/PROJ- files).
 if(k==='rag')return{rag:{docs:DOCS.map(d=>d.id).filter(id=>/^PROCES-/.test(id)).sort()}};if(k==='complaints')return{complaints:{categories:CK.map(c=>CAT[c][i])}};
 if(k==='forecast')return{forecast:{products:PRODUCTS.map(p=>p[i]),monthly:DATA.sales.filter(r=>r.product===PRODUCTS[0][0]).map(r=>r.units_k).slice(0,FC_V)}};
 const R=DATA.sensors,a=Math.max(0,R.findIndex(r=>r.anomaly)-90);return{maint:{series:R.slice(a,a+120).map(r=>r.vibration_mm_s)}}}
// An element inside a closed station (jump and path links, gate focus): open that station first.
function roomShow(el){const sl=el&&X.room&&el.closest&&el.closest('#roomHost .room-slot');if(sl)X.room.handle.open(sl.dataset.station);return el}
function roomDispose(){if(X.room){X.room.handle.dispose();X.room=null}roomHost.replaceChildren();roomHost.hidden=true;roomHost.classList.remove('is-flat');delete roomHost.dataset.roomStatus;document.body.classList.remove('in-room')}
// Old panels stay in #roomHost while vLab re-renders #main; $() finds the new nodes because #main precedes #roomHost.
// The room's guide once the team has reached the experiment station: what the lab still needs, in order - MIN_EXPERIMENTS
// experiments (each one named: "Eksperyment 2 z 3"), then the final test on the team's own task, and the results.
// Before that the stations lead in their own order.
function roomGuide(k,seen){const t=team(),n=expOf(t,k),M=MIN_EXPERIMENTS,tags={experiment:`${Math.min(n,M)}/${M}`},at=(station,text)=>({station,text,tags});
 if(!seen.includes('experiment')){if(t.track===k&&t.seen.data&&!n)return at('experiment',T(`Zadanie i dane już znacie. Zbudujcie pierwszą wersję, uruchomcie ją i zapiszcie wynik (1 z ${M}).`,`You already know the brief and data. Build the first version, run it and save the result (1 of ${M}).`));return{tags}}
 if(!n)return at('experiment',T(`Eksperyment 1 z ${M}: zbudujcie pierwszą wersję, uruchomcie ją i zapiszcie wynik.`,`Experiment 1 of ${M}: build the first version, run it and save the result.`));
 if(n<M)return at('experiment',T(`Eksperyment ${n+1} z ${M}: zmieńcie jedno ustawienie, uruchomcie i zapiszcie wynik.`,`Experiment ${n+1} of ${M}: change one setting, run it and save the result.`));
 if(t.track===k&&step7(t)!=='done'){const h=PATH_STEPS(t).find(s=>s.id==='iterate').hint;return at('experiment',T('Eksperymenty gotowe. Teraz test końcowy: ')+h+'.')}
 if(!seen.includes('results'))return at('results',T(`Macie ${n} ${plural(n,['eksperyment','eksperymenty','eksperymentów'],[])}. Zobaczcie zapisane wyniki.`,`You have ${n} experiments. See the saved results.`));
 return{done:true,tags,text:T('Laboratorium gotowe: eksperymenty i wynik są zapisane. Kolejny krok pokazuje pasek u góry.')}}
// The walk is kept in the team (seen['room.<track>.<station>']), so it survives the room being mounted again (language or team switch, reload).
const ROOM_STATIONS=['brief','data','method','experiment','results'],roomSeen=k=>{const t=team(),s=ROOM_STATIONS.filter(x=>t.seen['room.'+k+'.'+x]);if(t.track===k&&t.seen.data){if(!s.includes('brief'))s.push('brief');if(!s.includes('data'))s.push('data')}return s};
// Wizard tracks (WIZ_TRACKS): their gate (stations done/todo), their panes (the lab's own section wrappers moved onto
// the stations) and what to refresh after the room mounts. Other tracks keep the free room built from the long lab page.
const WIZ_GATE={rag:()=>ragGate(),complaints:()=>cmGate()},WIZ_PANES={rag:pane=>ragPanes(pane),complaints:pane=>cmPanes(pane)},WIZ_SYNC={rag:()=>{ragExpRender();ragPickRender()},complaints:()=>{cmExpRender();cmPickRender()}};
const wizSync=k=>{if(wizTrack(k)&&WIZ_SYNC[k])WIZ_SYNC[k]()};
function roomSync(k){const wz=wizTrack(k),flat=wz&&!ROOMS_OFF&&!roomWant();
 if(flat&&!window.Rooms)roomSrc('rooms/engine.js').then(()=>{if(S.view==='lab'&&S.sub.lab===k)render()},()=>{});
 if(!flat&&roomWant()&&!roomReady[k])roomFetch(k);
 if(!(flat?!!window.Rooms:roomOk(k))){roomDispose();roomHost.dataset.roomStatus=roomBusy[k]?'loading':'2d';const b=$('#roomOn');if(b)b.onclick=()=>guardRun(()=>{S.rooms=true;save();render()});return}
 roomHost.classList.toggle('is-flat',flat);if(flat){const ro=$('#roomOn');if(ro)ro.closest('p').remove()}
 const pane=(...n)=>{const d=document.createElement('div');d.className='room-pane';d.append(...n.filter(Boolean));return d};
 // A wizard track walks one task per station, built from the lab's own blocks (moved, never cloned).
 const P=wz?WIZ_PANES[k](pane):(()=>{const hero=$('#main .group-hero').closest('.sec'),exp=pane($('#labProto')),meth=pane($('#labMethod')),brief=pane(hero,$('#labData')),res=pane($('#labExp')),data=pane();
  renderDataViewer(TRACK_FILE[k],data);return{brief,data,method:meth,experiment:exp,results:res}})();
 mainEl.replaceChildren($('.page-head',mainEl));const r=X.room,data=P.data;roomHost.hidden=false;document.body.classList.add('in-room');roomHost.style.setProperty('--room-head',Math.ceil(mainEl.getBoundingClientRect().height)+2+'px');
 if(r&&r.track===k&&r.lang===S.lang&&r.team===S.team&&!!r.flat===flat&&r.handle.status!=='disposed'){r.handle.setPanels(P);r.data=data;r.panels=P;wizSync(k);return}
 roomMount(k,P,flat);wizSync(k)}
// Mounts the room (or, with flat, the same stations as a page) around the panels P.
function roomMount(k,P,flat){const wz=wizTrack(k);
 // Seen-progress: the team's data file counts as seen when the data station opens, as on the data page.
 const h=Rooms.mount({host:roomHost,track:k,lang:S.lang,data:roomData(k),titles:ROOM_TITLES(),panels:P,seen:roomSeen(k),fullStations:wz?ROOM_STATIONS:[],guide:seen=>roomGuide(k,seen),gate:wz?WIZ_GATE[k]:null,flat,start:X.roomLast,onEnter3d:flat&&roomCan()?()=>guardRun(()=>{S.rooms=true;save();render()}):null,onSave:S.example?null:exportTeam,
  // A station opened with the room cut by the fold or by the sticky bars: scroll so the room's top sits just under them (the whole room and panel in view, the page heading fully above).
  onOpen:s=>{X.roomLast=s;const t=team(),b=roomHost.getBoundingClientRect(),top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h'))||0;if(b.bottom>innerHeight+2||b.top<top-2)window.scrollBy(0,b.top-top);
   if(ROOM_STATIONS.includes(s)&&!t.seen['room.'+k+'.'+s]){t.seen['room.'+k+'.'+s]=true;save()}
   if(s==='data'&&!t.seen.data&&trackFileOk(t.track,TRACK_FILE[k])){t.seen.data=true;save();renderPathBar()}renderLabSteps(k)},
  onExit2d:()=>guardRun(()=>{S.rooms=false;save();render();const b=$('#roomOn');if(b)b.focus()}),onFallback:()=>roomLost(h)});
 X.room={track:k,lang:S.lang,team:S.team,handle:h,data:P.data,panels:P,flat};
 // The 3D view failed after all (scripts half-loaded, a shader error): the page view with the notice.
 if(h.status==='fallback'){X.roomFail=true;roomDispose();render()}}
// The 3D view stopped in the middle of the session (WebGL context lost): 2D until the page is reloaded (X.roomFail), so no later
// render tries the room again. The same panel nodes move to the flat view, without a render: typed text and a running model stay.
function roomLost(h){const r=X.room;if(!r||r.handle!==h)return;X.roomFail='lost';const a=document.activeElement,inP=a&&a.closest&&a.closest('#roomHost .room-slot');
 if(wizTrack(r.track)){h.dispose();roomHost.classList.add('is-flat');roomMount(r.track,r.panels,true);if(inP&&a.isConnected)a.focus()}else{roomDispose();render()}
 toast(ROOM_LOST())}
// The language-model bar is shown on the two tracks built with the language model.
const aiWanted=k=>AI_TRACKS.includes(k);
function syncAiBar(){const slot=$('#aiSlot');if(!slot)return;const want=aiWanted(S.sub.lab);
 if(want&&!$('#aiBar')){slot.innerHTML=aiBar();bindAiBar();icons(slot)}else if(!want&&slot.firstChild)slot.innerHTML=''}
// The team's own success criterion beside the result: shown, never judged (free text).
const goalLine=k=>{const t=team(),g=t.goal.trim();if(t.track!==k||!g)return'';
 // Vision: say in which unit the results are counted, so the criterion can be compared with them.
 // The defect count comes from the loaded photos or, before they load, from the last saved run.
 const N=VISION_SPLIT_COUNTS.val,lr=k==='vision'?visLabRuns(t).slice(-1)[0]:null,lv=lr&&lr.res&&lr.res.val,vd=VIS.val.length?VIS.val.filter(i=>i.type!=='ok').length:lv?lv.tp+lv.fn:null,
  unit=k!=='vision'?'':' '+(vd!=null?T(`Wyniki są liczone na ${N} zdjęciach zestawu ćwiczeniowego: ${vd} wadliwych puszek i ${N-vd} dobrych.`,`The results are counted on the ${N} practice-set photos: ${vd} defective cans and ${N-vd} good ones.`):T(`Wyniki są liczone na ${N} zdjęciach zestawu ćwiczeniowego.`,`The results are counted on the ${N} practice-set photos.`))+(visGoalShift(t)?' '+VIS_GOAL_SHIFT():'');
 return`<p class="callout tone-stone edu-block mt" id="goalLine" data-track="${k}"><b>${T('Wasze kryterium sukcesu')}:</b> „${esc(g)}” – ${T('sprawdźcie, czy wynik je spełnia.')}${unit}</p>`};
// ─── Final-test gate: the test opens once one experiment on the practice set is saved ───
// '' = open. Trainer mode, an already revealed test (old files) and re-reveals after a hide are never gated.
function revealGate(k){const t=team(),L=testLabOf(t,k);if(S.trainer||!L||L.revealed||L.testViews>0)return'';return t.log.some(l=>l.track===k&&!testSaved(l))?'':'experiment'}
const GATE_MSG=()=>T('Zanim odsłonicie test końcowy, uruchomcie model na zestawie ćwiczeniowym i zapiszcie wynik w dzienniku.');
// The inline gate message next to the reveal button (#gateMsg); cleared once the gate is open.
const GATE_P='<p class="hint" id="gateMsg" aria-live="polite"></p>';
const syncRevealGate=()=>{$$('[data-reveal]').forEach(b=>{const g=revealGate(b.dataset.reveal);b.dataset.blocked=g;const m=$('#gateMsg');if(!g&&m)m.textContent=''});syncTestSave();if(X.revealHook&&$('#ragTestBox'))X.revealHook()};
// A closed gate says what is missing and moves focus to the save button; an open one reveals the test and runs `after`.
function tryReveal(k,L,after){if(revealGate(k)){const msg=GATE_MSG(),gm=$('#gateMsg'),sv=$('#sv');toast(msg,{reason:'experiment'});if(gm)gm.textContent=msg;if(sv)roomShow(sv).focus();return}
 if(!toastEl.hidden&&toastEl.dataset.reason==='experiment')hideToast();toggleReveal(L);save();after();syncRevealGate();renderLabSteps(k);renderPathBar()}
// ─── Saved experiments of the track ───
const OLD_RUN=()=>T('starszy zapis');
// Entries from before the guided labs: rules runs on the model tracks, language-model and rules runs on vision (its model is trained now) and the forecast method table. They stay readable, nothing more.
const legacyRun=l=>{const c=isObj(l)&&isObj(l.cfg)?l.cfg:{};return l.track==='vision'?c.mode!=='train'||!('hidden'in c):AI_TRACKS.includes(l.track)?c.mode!=='llm'||l.track==='rag'&&!('size'in c):l.track==='forecast'&&!('trend'in c)&&!('win'in c)};
// One line on an experiment's settings (the result is never part of it).
function cfgText(l){const c=l.cfg||{};try{switch(l.track){
  case'vision':return c.mode==='train'?visCfgTxt(c):OLD_RUN();
  case'rag':{if(legacyRun(l))return OLD_RUN();const ds=Array.isArray(c.docs)?c.docs:[];return T(`dokumenty: ${ds.length}${ds.some(x=>/^ARCH-/.test(x))?' (z wersją archiwalną)':''}, fragment do ${c.size} słów, zakładka ${c.overlap} słów, k=${c.k}, próg ${num(c.min,2)}, polecenie ${c.ins?'zmienione':'domyślne'}`,`documents: ${ds.length}${ds.some(x=>/^ARCH-/.test(x))?' (with the archived version)':''}, fragment up to ${c.size} words, overlap ${c.overlap} words, k=${c.k}, threshold ${num(c.min,2)}, ${c.ins?'changed':'default'} instruction`)+(c.lang?', '+String(c.lang).toUpperCase():'')}
  case'complaints':return c.mode!=='llm'?OLD_RUN():'k'in c?T(`przykłady w poleceniu: ${c.k} (pula ${(c.pool||[]).length}), polecenie ${c.ins?'zmienione':'domyślne'}, ${aiModelName(c.model)}`,`examples in the instruction: ${c.k} (pool ${(c.pool||[]).length}), ${c.ins?'changed':'default'} instruction, ${aiModelName(c.model)}`):`prompt ${c.ver}, ${cnt(c.shots,'example')}`;
  case'forecast':{if('win'in c&&typeof fcCfgTxt==='function')return fcCfgTxt(c);const p=PRODUCTS[c.p]?PRODUCTS[c.p][langIx()]:c.p;return legacyRun(l)?`${OLD_RUN()}: ${p}, h=${c.h}`:`${p}, ${T(`ukryte miesiące: ${c.h}`,`hidden months: ${c.h}`)}, ${T('model uczy się')}: ${[c.trend?T('trend'):'',c.season?T('sezonowość'):''].filter(Boolean).join(' + ')||T('tylko średni poziom')}`}
  case'maint':return mtCfgTxt(c)}}catch(e){}
 return T('ustawienia nieznane')}
// The track's saved experiments, newest first, each with its plain result; above them the result that goes into the report, once it exists.
function renderLabLog(k=S.sub.lab){const el=$('#labLog');if(!el||!LAB_KEYS.includes(k))return;const t=team(),es=t.log.filter(l=>l.track===k&&isObj(l.cfg)&&isObj(l.res)),b=bestRun(t,k),fin=$('#labFinal'),test=Object.hasOwn(TEST_TRACKS,k),done=!!b&&(test?b.test!=null:es.length>=MIN_EXPERIMENTS);
 el.dataset.n=es.length;
 if(fin){fin.hidden=!done;Object.assign(fin.dataset,{track:k,final:String(done)});fin.innerHTML=done?`<p style="margin:0"><b>${test?T('Test końcowy zrobiony.'):T('Eksperymenty zrobione.')}</b> ${esc(bestText(k,b))} ${T('Do raportu idzie ten wynik.')}</p>`:''}
 el.innerHTML=(es.length?`<ol class="lab-log" reversed>${[...es].reverse().map(l=>`<li data-id="${esc(l.id)}" data-final="${testSaved(l)}"><div class="ll-top"><p class="ll-h"><b>${esc(cfgText(l))}</b> <span class="hint">${esc(fmtTs(l.ts))}</span>${testSaved(l)?` <span class="edu-chip tone-yellow">${T('test końcowy')}</span>`:''}</p>${!legacyRun(l)?`<button type="button" class="btn-ghost btn-sm" data-restore="${esc(l.id)}" title="${esc(T('Wczytajcie ustawienia tego eksperymentu z powrotem do Laboratorium'))}">${ic('rotate-ccw')}${T('Przywróć','Restore')}</button>`:''}</div><p class="ll-r">${esc(resultText(l))}</p>${l.note?`<p class="hint ll-n">${T('Wniosek zespołu')}: ${esc(l.note)}</p>`:''}</li>`).join('')}</ol>`:`<p class="hint" style="margin:0">${T('Nie ma jeszcze zapisanych eksperymentów. Uruchomcie model i zapiszcie wynik w dzienniku – pojawi się tutaj.')}</p>`);
 $$('[data-restore]',el).forEach(btn=>btn.onclick=()=>{const l=team().log.find(x=>x.id===btn.dataset.restore);if(l)restoreRun(l)});icons(el)}
