// js/demo-seed.js - A finished team for presenting the workshop: every step filled with sensible answers.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// It is created only in the local copy (the page opened from disk, file://) or with ?demo=1 in the address, in the
// first empty team slot, and the page switches to it once. Other teams' work is never overwritten; ?demo=1 rebuilds the
// demo team (found by its name) from scratch. ?demo=forecast and ?demo=maint do the same with the demo team of that track
// (js/tasks-predict.js). Running the model live (chat, base, test) still needs the class code.
const DEMO_NAME='Zespół Szprot (prezentacja)';
function DEMO_TEAM(){const t=EXAMPLE_TEAM('rag'),L=t.lab.rag,pick=t.log[2],cfg=pick.cfg,li=0,qa=k=>{const q=QUIZZES('rag')[k];return{answers:Object.fromEntries(q.map(x=>[x.id,x.answer])),first:Object.fromEntries(q.map(x=>[x.id,true])),doneAt:'2026-11-05T09:50:00.000Z'}};
 t.name=DEMO_NAME;t.goal='Asystent odpowiada poprawnie na co najmniej 8 z 10 pytań pracowników, zawsze podaje źródło i odmawia przy pytaniach spoza procedur.';
 // Proces: every quiz, the six lifecycle discussions, the demos gone through, the risk cards.
 t.quizzes=Object.fromEntries(Object.keys(QUIZZES('rag')).map(k=>[k,qa(k)]));
 t.disc={life0:'Pytają operatorzy i brygadziści linii 2, głównie na zmianie. Pomaga, jeśli odpowiedź ze źródłem dostają w minutę zamiast szukać w segregatorze – sprawdzimy to czasem odpowiedzi i ankietą po dwóch tygodniach.',
  life1:'Najszybciej zmieniają się procedury kontroli szwu i sterylizacji (komunikaty o zmianach). Za aktualność bazy odpowiada właściciel każdej procedury, a dział jakości przebudowuje bazę po każdej zmianie wersji.',
  life2:'Pytania o stany magazynowe, harmonogram zmian czy obliczenia dawek – tego nie ma w dokumentach. Asystent ma wtedy odmówić i wskazać system ERP albo kierownika zmiany.',
  life3:'Musi poprawnie odpowiadać ze źródłem na pytania o szew, sterylizację i wstrzymanie partii oraz odmawiać, gdy nie zna odpowiedzi.',
  life4:'Najgroźniejsza jest pewna odpowiedź ze starą wartością (np. kontrola szwu co 60 zamiast co 30 minut). Wyłapiemy ją pytaniami o zmienione procedury w zestawie do oceny.',
  life5:'Właścicielem jest kierownik działu jakości. Zgłoszona błędna odpowiedź trafia do przeglądu w ciągu doby, a poprawka do bazy i do zestawu testowego.'};
 t.seen={data:true,testSave:true,report:false,'demo.life':true,'demo.tok':true,'demo.rag':true,'demo.ragPuzzle':true,'demo.split':true,'demo.metr':true,'split.green':true,'tok.text':true,'tok.k':true,'tok.calls':true,'room.rag.brief':true,'room.rag.data':true,'room.rag.method':true,'room.rag.experiment':true,'room.rag.results':true};
 t.dataFolders=DATA_FOLDERS.filter(g=>g.kind==='useful').map(g=>g.id);t.dataOk=true;
 t.site={newsRead:true,contactSent:false,intranetOpened:true};
 t.risks={privacy:1,hallucination:2,aiact:0,bias:1,injection:2};
 // Lab: all files read, the documents in force, three experiments, the third picked for the go-live.
 L.read=DOCS.map(d=>d.id);L.docs=cfg.docs.slice();L.size=cfg.size;L.overlap=cfg.overlap;L.k=cfg.k;L.min=cfg.min;L.ins=null;L.pick=pick.id;L.revealed=true;L.testViews=1;
 // Architecture: the components and the four go-live decisions.
 t.arch={sel:Object.fromEntries([...PRESET.rag,'hitl'].map(k=>[k,true])),infra:'hybrid',decisions:{runWhere:'hybrid',stopAuthority:'quality',monitor:'falseAlarms',reviewEvery:'quarterly'}};
 // Go-live: the final test with every answer and the team's verdict.
 const A=['Etykieta może być przesunięta najwyżej o 2 mm względem osi puszki (PROCES-03).',
  'Zabezpieczcie próbkę, zapiszcie numer partii i w ciągu 24 godzin przekażcie sprawę do działu jakości (PROCES-04).',
  'Rolki zamykające wymienia się co 500 000 puszek; licznik odczytuje się przy przeglądzie tygodniowym (PROCES-05).',
  'Karty kontrolne szwu przechowuje dział jakości przez 3 lata (PROCES-01).',
  'Bloki ryby mrożonej muszą mieć przy przyjęciu temperaturę nie wyższą niż −18°C (PROCES-08).',
  'Na reklamację odpowiadamy w ciągu 14 dni od zgłoszenia (PROCES-04).',
  'Nie znalazłem tej informacji w opisach procesów.','Nie znalazłem tej informacji w opisach procesów.',
  'Partię trzeba wstrzymać zawsze, także przy jednej puszce; sprawdza się też dwie partie sterylizowane tego samego dnia w tej samej retorcie, a dział jakości bada wstrzymaną partię w ciągu 5 dni roboczych (PROCES-06).',
  'Świeża ryba musi mieć od 0 do 2°C, bloki mrożone nie więcej niż −18°C (PROCES-08).'],
  WHY=['ok','ok','ok','ok','ok','missing','refuseOk','refuseOk','ok','missing'],SRC=['PROCES-03 §2','PROCES-04 §3','PROCES-05 §3','PROCES-01 §4','PROCES-08 §2','PROCES-04 §2','','','PROCES-06 §4','PROCES-08 §2'];
 const rows=RQ_TEST.map((r,i)=>({q:r.q[li],a:A[i],good:WHY[i]==='ok'||WHY[i]==='refuseOk',refused:!!r.oos,oos:!!r.oos,doc:rqDocs(r).join(', '),type:r.type,src:SRC[i]?DOC_NAME(SRC[i].split(' ')[0])+' '+SRC[i].split(' ')[1]:'',found:!r.oos,why:WHY[i]}));
 const n=rows.filter(r=>!r.oos).length,ok=rows.filter(r=>!r.oos&&r.good).length,nOos=rows.length-n,ref=rows.filter(r=>r.oos&&r.good).length;
 const note='Można wdrożyć. 6 z 8 poprawnych odpowiedzi i obie odmowy poprawne – spełnia nasze kryterium. Przed wdrożeniem: polecenie ma kazać odpowiadać na każdą część pytania (przy pytaniach o reklamację i o dostawę ryby asystent podał tylko część faktów).';
 t.deploy={checks:{dent:'yes',code:'yes',hold:'yes',smell:'yes'},asked:5,done:true,meets:'yes',note:note.replace(/^Można wdrożyć\. /,''),ts:'2026-11-05T11:40:00.000Z',rows,res:{ok,n,ref,nOos,hit:n}};
 t.log.push({id:'final1',ts:'2026-11-05T11:40:00.000Z',track:'rag',cfg:{...cfg},res:{hit:n,ok,ref,n,nOos,prec:.83,test:true,deploy:true,ai:{...pick.res.ai,calls:8,cost:.0021,paid:.0021},primary:{m:'poprawne odpowiedzi modelu (test końcowy)',v:ok/n,hi:true,test:true}},note,testViews:1});
 // Report: every checklist item and all six notes.
 t.checks=Object.fromEntries(SEC().flatMap(s=>s.items.map((_,i)=>[s.id+'.'+i,true])));
 Object.assign(t.notes,{4:'Prototyp działa w przeglądarce z kodem zajęć. Trzy eksperymenty: wszystkie dokumenty (17/26), bez archiwalnej wersji kontroli szwu (21/26), k=5 zamiast 3 (22/26 i wszystkie odmowy poprawne). Do wdrożenia wybraliśmy trzeci.',
  5:'Test końcowy: 6 z 8 poprawnych odpowiedzi i 2 z 2 poprawne odmowy. Błędy: dłuższe pytania (reklamacja i próbka archiwalna, dostawa świeżej i mrożonej ryby) dostały odpowiedź tylko na część. Wniosek: poprawić polecenie, dopisać takie pytania do zestawu.',
  6:'Koszt ok. 15–20 USD miesięcznie przy 80 pracownikach. Dokumenty zostają w zakładzie (hybrydowo). Co tydzień przegląd odpowiedzi bez źródła, raz na kwartał ocena na zestawie testowym; właściciel: dział jakości.'});
 return t}
function demoSeed(){const p=new URLSearchParams(location.search),dk=typeof pdTrack==='function'&&pdTrack(p.get('demo'))?p.get('demo'):'',force=p.get('demo')==='1'||!!dk,nm=dk?PD_DEMO_NAME(dk):DEMO_NAME;if(location.protocol!=='file:'&&!force)return;
 const slots=Array.from({length:TEAM_COUNT},(_,i)=>i+1),has=k=>Object.hasOwn(S.teams,k),pristine=k=>{if(!has(k))return true;const t=S.teams[k];return!t.name.trim()&&!t.log.length&&!t.onboardedAt&&!t.goal.trim()},
  // save() stores only the open team: the demo teams seeded into other slots are written here, so a later ?demo=forecast
  // (or a reload) finds those slots taken instead of empty.
  // A full browser storage (quota) shows the page's save warning instead of failing silently.
  saveAll=()=>{let ok=save();try{const cur=readStore()||{};cur.teams={...(cur.teams||{})};for(const k of slots)if(!pristine(k))cur.teams[k]=S.teams[k];localStorage.setItem(STORE_KEY,JSON.stringify(cur))}catch(e){ok=false}if(!ok){saveFailed=true;renderSaveWarn()}return ok},
  mine=slots.find(k=>has(k)&&S.teams[k].name===nm);
 // ?demo=1 (and file://): the complaints demo team (js/cm-deploy.js) goes into the next empty slot the same way; the page stays on the RAG one.
 // ?demo=forecast / ?demo=maint seed only the demo team of that track.
 const cmMine=dk?null:slots.find(k=>has(k)&&S.teams[k].name===DEMO_NAME_CM),cmSlot=dk?null:cmMine||slots.find(k=>pristine(k)&&k!==(mine||slots.find(pristine)));
 // No slot for the demo team: nothing changes, not even in memory.
 const slot=mine||slots.find(pristine);if(!slot)return;
 if(typeof DEMO_TEAM_CM==='function'&&cmSlot&&(force||!cmMine)){const c=normTeam(DEMO_TEAM_CM());c.badges=earnedBadges(c);S.teams[cmSlot]=c}
 if(mine&&!force){saveAll();return}
 const t=normTeam(dk?PD_DEMO_TEAM(dk):DEMO_TEAM());t.badges=earnedBadges(t);S.teams[slot]=t;S.team=slot;
 // The vision demo team (js/vision-pages.js) goes into the next empty slot, found by its own name on ?demo=1.
 if(!dk){const mv=slots.find(k=>has(k)&&S.teams[k].name===DEMO_NAME_VIS),sv=mv||slots.find(k=>k!==slot&&pristine(k));if(sv&&typeof DEMO_TEAM_VIS==='function'){const v=normTeam(DEMO_TEAM_VIS());v.badges=earnedBadges(v);S.teams[sv]=v}}
 saveAll();
 // ?demo=1 (and ?demo=forecast / ?demo=maint) works once: without the parameter a reload keeps what the presenter changed.
 if(force){p.delete('demo');history.replaceState(null,'',location.pathname+(p.toString()?'?'+p:'')+location.hash)}}
