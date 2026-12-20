// js/tester.js - The review button "T" right of the language switch: behind a review code it loads the finished demo team
// of every track (knowledge assistant, complaints, vision, forecast, maintenance) into this browser's team slots, so the
// whole app can be reviewed fully solved; the team switch in the team bar moves between them.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// A convenience gate, not access control: the code is checked in the browser (as a hash), and the same teams come
// from ?demo=1 / ?demo=forecast / ?demo=maint anyway.
const TESTER_HASH='254576a9';
const testerHash=s=>{let h=0x811c9dc5;for(const c of String(s).trim().toLowerCase()){h^=c.charCodeAt(0);h=Math.imul(h,0x01000193)>>>0}return h.toString(16)};
const TESTER_TEAMS=()=>[['rag',DEMO_NAME,()=>DEMO_TEAM()],['complaints',DEMO_NAME_CM,()=>DEMO_TEAM_CM()],['vision',DEMO_NAME_VIS,()=>DEMO_TEAM_VIS()],
 ['forecast',PD_DEMO_NAME('forecast'),()=>PD_DEMO_TEAM('forecast')],['maint',PD_DEMO_NAME('maint'),()=>PD_DEMO_TEAM('maint')]];
// Where each demo team goes: the slot that already holds it (by name), else an empty slot; with replace, the remaining ones
// take the highest-numbered slots that hold other work (team 1 is touched last).
function testerPlan(replace){const slots=Array.from({length:TEAM_COUNT},(_,i)=>i+1),has=k=>Object.hasOwn(S.teams,k),
  pristine=k=>{if(!has(k))return true;const t=S.teams[k];return!t.name.trim()&&!t.log.length&&!t.onboardedAt&&!t.goal.trim()},
  names=new Set(TESTER_TEAMS().map(x=>x[1])),used=new Set(),plan=[];
 for(const [k,nm,mk] of TESTER_TEAMS()){const own=slots.find(s=>has(s)&&S.teams[s].name===nm);if(own){used.add(own);plan.push({k,nm,mk,slot:own})}else plan.push({k,nm,mk,slot:0})}
 for(const p of plan)if(!p.slot){const s=slots.find(s=>!used.has(s)&&pristine(s));if(s){used.add(s);p.slot=s}}
 if(replace)for(const p of plan)if(!p.slot){const s=[...slots].reverse().find(s=>!used.has(s)&&!(has(s)&&names.has(S.teams[s].name)));if(s){used.add(s);p.slot=s;p.over=true}}
 return plan}
function testerLoad(replace){const plan=testerPlan(replace);if(plan.some(p=>!p.slot))return false;roomDispose();resetTransient();
 // The demo teams leave the report export to the presenter; here every step is done, the export included.
 // The knowledge-assistant team also has the optional refusal challenge done, so all its badges show.
 for(const p of plan){const t=normTeam(p.mk());t.seen.report=true;if(p.k==='rag'){t.challenges=isObj(t.challenges)?t.challenges:{};t.challenges.rag_oos='done'}t.badges=earnedBadges(t);S.teams[p.slot]=t}
 S.team=plan[0].slot;
 // save() stores only the open team: the other demo slots are written here too.
 let stored=save();try{const cur=readStore()||{};cur.teams={...(cur.teams||{})};for(const p of plan)cur.teams[p.slot]=S.teams[p.slot];localStorage.setItem(STORE_KEY,JSON.stringify(cur))}catch(e){stored=false}
 go('home');if(!stored){saveFailed=true;renderSaveWarn();toast(T('Zespoły są wczytane tylko do tej karty: przeglądarka nie zapisała ich (brak miejsca w pamięci przeglądarki). Po odświeżeniu strony znikną.','The teams are loaded into this tab only: the browser did not store them (its storage is full). They disappear on a reload.'));return true}toast(T(`Wczytano ${plan.length} rozwiązanych zespołów, po jednym na zadanie: ${plan.map(p=>`${p.slot} – ${p.nm}`).join(', ')}. Przełączajcie je w pasku zespołu.`,`Loaded ${plan.length} solved teams, one per task: ${plan.map(p=>`${p.slot} – ${p.nm}`).join(', ')}. Switch between them in the team bar.`));return true}
function testerDialog(){if(S.example||AIS.run)return;
 inspEl.innerHTML=`<div class="card" style="box-shadow:none;border:0"><div class="card-head"><span class="tile-h">${badge('flask-conical','blue')}<h3 id="inspTitle">${T('Tryb testowy: rozwiązana aplikacja','Test mode: the solved app')}</h3></span></div><form id="tsForm"><div class="card-body">
  <p style="margin-top:0">${T('Wczytuje do tej przeglądarki gotowy, w pełni rozwiązany zespół dla każdego z 5 zadań (asystent wiedzy, reklamacje, kontrola wizualna, prognoza, utrzymanie ruchu): odpowiedzi w quizach, eksperymenty, wybrana wersja, wdrożenie, test końcowy i raport. Zajmuje wolne miejsca zespołów; praca innych zespołów zostaje.','Loads into this browser a finished, fully solved team for each of the 5 tasks (knowledge assistant, complaints, visual inspection, forecast, maintenance): quiz answers, experiments, the picked version, go-live, the final test and the report. It takes free team slots; other teams’ work stays.')}</p>
  <p><label for="tsCode"><b>${T('Kod testowy','Test code')}</b></label><br><input id="tsCode" class="input" type="password" autocomplete="off" spellcheck="false" style="max-width:260px"></p>
  <p class="hint" id="tsErr" role="alert" style="margin:0"></p></div>
  <div class="card-foot"><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn-ghost btn-sm" id="tsCancel">${T('Anuluj','Cancel')}</button><button type="submit" class="btn btn-sm" id="tsGo">${ic('play')}${T('Otwórzcie rozwiązaną aplikację','Open the solved app')}</button><button type="button" class="btn btn-sm btn-danger" id="tsReplace" hidden>${ic('triangle-alert')}${T('Zastąpcie zespoły','Replace teams')}</button></div></div></form></div>`;
 icons(inspEl);if(!inspEl.open)inspEl.showModal();const c=$('#tsCode'),err=$('#tsErr');c.focus();
 const ok=()=>{if(testerHash(c.value)===TESTER_HASH)return true;err.textContent=T('Nieprawidłowy kod testowy.','Wrong test code.');c.select();return false};
 $('#tsCancel').onclick=()=>inspEl.close();
 $('#tsForm').onsubmit=e=>{e.preventDefault();if(!ok())return;if(testerLoad(false)){inspEl.close();return}
  // Not enough free slots: say which teams would be replaced and offer that explicitly.
  const over=testerPlan(true).filter(p=>p.over);err.textContent=T(`Brakuje wolnych miejsc. Zastąpienie usunie z tej przeglądarki pracę: ${over.map(p=>`${teamLabel(p.slot)}`).join(', ')}. Najpierw pobierzcie pliki tych zespołów, jeśli są potrzebne.`,`Not enough free slots. Replacing deletes from this browser the work of: ${over.map(p=>teamLabel(p.slot)).join(', ')}. Download those teams’ files first if you need them.`);
  const r=$('#tsReplace');r.hidden=false;r.focus()};
 $('#tsReplace').onclick=()=>{if(!ok())return;if(testerLoad(true))inspEl.close()}}
